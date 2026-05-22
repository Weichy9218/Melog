"use client";

import { useCallback, useRef, useState } from "react";

export type RecorderState = "idle" | "permission_needed" | "listening" | "error";

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setState("permission_needed");
      setError("当前浏览器不支持录音，可以直接打字。");
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.addEventListener("dataavailable", (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      });

      recorder.start();
      setError(null);
      setState("listening");
      return true;
    } catch {
      setState("permission_needed");
      setError("没有拿到麦克风权限，可以直接打字。");
      stopStream();
      return false;
    }
  }, [stopStream]);

  const stop = useCallback(async () => {
    const recorder = mediaRecorderRef.current;

    if (!recorder || recorder.state === "inactive") {
      setState("idle");
      stopStream();
      return null;
    }

    const blob = await new Promise<Blob>((resolve) => {
      recorder.addEventListener(
        "stop",
        () => {
          const mimeType = recorder.mimeType || "audio/webm";
          resolve(new Blob(chunksRef.current, { type: mimeType }));
        },
        { once: true },
      );
      recorder.stop();
    });

    mediaRecorderRef.current = null;
    chunksRef.current = [];
    setState("idle");
    stopStream();
    return blob;
  }, [stopStream]);

  const reset = useCallback(() => {
    mediaRecorderRef.current = null;
    chunksRef.current = [];
    stopStream();
    setState("idle");
    setError(null);
  }, [stopStream]);

  return {
    state,
    error,
    isListening: state === "listening",
    start,
    stop,
    reset,
  };
}
