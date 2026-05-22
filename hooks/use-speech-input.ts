"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type BrowserSpeechRecognitionEvent = Event & {
  results: SpeechRecognitionResultList;
};

type BrowserSpeechRecognitionErrorEvent = Event & {
  error?: string;
};

type BrowserSpeechRecognition = EventTarget & {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
};

type BrowserSpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type SpeechRecognitionWindow = Window &
  typeof globalThis & {
    SpeechRecognition?: BrowserSpeechRecognitionConstructor;
    webkitSpeechRecognition?: BrowserSpeechRecognitionConstructor;
  };

export type SpeechInputState = "idle" | "listening" | "unsupported" | "error";

// Browser speech recognition is the current lightest way to make the MVP voice-usable
// when the configured Doubao/APIHY gateway does not expose a server-side STT endpoint.
export function useSpeechInput() {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const transcriptRef = useRef("");
  const resolverRef = useRef<((value: string | null) => void) | null>(null);
  const [state, setState] = useState<SpeechInputState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState("");

  const isSupported = useCallback(() => {
    if (typeof window === "undefined") {
      return false;
    }

    const speechWindow = window as SpeechRecognitionWindow;
    return Boolean(speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition);
  }, []);

  const start = useCallback(async () => {
    if (typeof window === "undefined") {
      return false;
    }

    const speechWindow = window as SpeechRecognitionWindow;
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setState("unsupported");
      setError("当前浏览器没有语音转文字能力，可以直接打字。");
      return false;
    }

    transcriptRef.current = "";
    setLiveTranscript("");
    const recognition = new SpeechRecognition();
    recognition.lang = "zh-CN";
    recognition.continuous = true;
    recognition.interimResults = true;
    recognitionRef.current = recognition;

    recognition.onresult = (event) => {
      const parts: string[] = [];

      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results.item(index);
        parts.push(result.item(0).transcript);
      }

      transcriptRef.current = parts.join("").trim();
      setLiveTranscript(transcriptRef.current);
    };

    recognition.onerror = (event) => {
      setState("error");
      setError(event.error === "not-allowed" ? "没有拿到语音识别权限，可以直接打字。" : "刚刚没听清，可以直接打字。");
      resolverRef.current?.(null);
      resolverRef.current = null;
    };

    recognition.onend = () => {
      setState((current) => (current === "listening" ? "idle" : current));
      resolverRef.current?.(transcriptRef.current || null);
      resolverRef.current = null;
    };

    try {
      recognition.start();
      setError(null);
      setState("listening");
      return true;
    } catch {
      setState("error");
      setError("语音识别没有启动成功，可以直接打字。");
      return false;
    }
  }, []);

  const stop = useCallback(async () => {
    const recognition = recognitionRef.current;

    if (!recognition) {
      setState("idle");
      return null;
    }

    const transcript = await new Promise<string | null>((resolve) => {
      resolverRef.current = resolve;
      recognition.stop();
      window.setTimeout(() => {
        if (resolverRef.current) {
          resolverRef.current(transcriptRef.current || null);
          resolverRef.current = null;
        }
      }, 800);
    });

    recognitionRef.current = null;
    setState("idle");
    setLiveTranscript(transcript ?? "");
    return transcript;
  }, []);

  const reset = useCallback(() => {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    resolverRef.current = null;
    transcriptRef.current = "";
    setLiveTranscript("");
    setState("idle");
    setError(null);
  }, []);

  useEffect(() => reset, [reset]);

  return {
    state,
    error,
    liveTranscript,
    available: isSupported(),
    isSupported,
    isListening: state === "listening",
    start,
    stop,
    reset,
  };
}
