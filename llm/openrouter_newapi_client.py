"""OpenAI-compatible Chat Completions client for non-GPT-5 model gateways."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from .base import LLMResponse, OpenAISDKClient, register_llm_client
from .env_utils import load_env
from .model_routing import is_gpt5_model, resolve_model_credentials


class ContextLimitError(RuntimeError):
    """Raised when a gateway reports that the request exceeded context limits."""


load_env()


@register_llm_client("openrouter_newapi", aliases=("OpenRouterNewAPI", "apihy", "APIHY"))
class OpenRouterNewAPIClient(OpenAISDKClient):
    """
    Thin OpenAI-compatible Chat Completions client.

    The legacy registry name is kept for compatibility, but credential routing is
    now model-driven: GPT-5 models use GPT_sub2api, and all other models use apihy.
    """

    DEFAULT_MODEL = "openai/gpt-4.1-mini"
    DEFAULT_MAX_TOKENS = 4096

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        temperature: Optional[float] = 0.7,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        api_key_env: Optional[str] = None,
        base_url_env: Optional[str] = None,
        max_tokens: Optional[int] = DEFAULT_MAX_TOKENS,
        extra_headers: Optional[Dict[str, str]] = None,
        reasoning_effort: Optional[str] = None,
        async_mode: bool = True,
        timeout_seconds: int = 180,
        **kwargs: Any,
    ) -> None:
        route = resolve_model_credentials(
            model=model,
            api_key=api_key,
            base_url=base_url,
            api_key_env=api_key_env,
            base_url_env=base_url_env,
        )
        super().__init__(
            model=model,
            temperature=temperature,
            api_key=route.api_key,
            base_url=route.base_url,
            async_mode=async_mode,
            extra_headers=extra_headers,
            timeout_seconds=timeout_seconds,
            **kwargs,
        )
        self.max_tokens = max_tokens
        self.reasoning_effort = self._normalize_reasoning_effort(reasoning_effort)
        self.provider = route.provider

    def _supports_temperature(self) -> bool:
        return not is_gpt5_model(self.model)

    @staticmethod
    def _is_context_limit_error(exc: Exception) -> bool:
        message = str(exc).lower()
        markers = (
            "context length",
            "context window",
            "maximum context",
            "too many tokens",
            "token limit",
        )
        return any(marker in message for marker in markers)

    def _build_chat_completion_params(
        self,
        *,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        response_format: Optional[Dict[str, Any]] = None,
        **kwargs: Any,
    ) -> Dict[str, Any]:
        max_completion_tokens = kwargs.pop("max_completion_tokens", None)
        if max_completion_tokens is not None:
            max_tokens = max_completion_tokens
        else:
            max_tokens = kwargs.pop("max_tokens", self.max_tokens)

        reasoning_effort = self._normalize_reasoning_effort(kwargs.pop("reasoning_effort", None))
        params: Dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            **self.extra_params,
            **kwargs,
        }

        if max_tokens is not None:
            if is_gpt5_model(self.model):
                params["max_completion_tokens"] = max_tokens
            else:
                params["max_tokens"] = max_tokens
        if self.temperature is not None and self._supports_temperature():
            params["temperature"] = self.temperature
        if tools:
            params["tools"] = tools
            params["tool_choice"] = params.get("tool_choice") or "auto"
        if response_format is not None:
            params["response_format"] = response_format

        effort = reasoning_effort or self.reasoning_effort
        if effort and is_gpt5_model(self.model):
            params["reasoning_effort"] = effort
        return params

    async def _create_chat_completion(self, params: Dict[str, Any]) -> Any:
        response = None
        last_exc: Optional[Exception] = None
        for _ in range(3):
            try:
                if self.async_mode:
                    response = await self.client.chat.completions.create(**params)
                else:
                    response = self.client.chat.completions.create(**params)
                break
            except Exception as exc:
                if self._is_context_limit_error(exc):
                    raise ContextLimitError(str(exc)) from exc

                message = str(exc)
                if "response_format" in message and "response_format" in params:
                    params = dict(params)
                    params.pop("response_format", None)
                    last_exc = exc
                    continue
                if "reasoning_effort" in message and "reasoning_effort" in params:
                    params = dict(params)
                    params.pop("reasoning_effort", None)
                    last_exc = exc
                    continue
                raise

        if response is None:
            raise last_exc or ValueError("LLM returned empty response")
        return response

    def supports_response_format(self) -> bool:
        return True

    async def chat(
        self,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        response_format: Optional[Dict[str, Any]] = None,
        **kwargs: Any,
    ) -> LLMResponse:
        params = self._build_chat_completion_params(
            messages=messages,
            tools=tools,
            response_format=response_format,
            **kwargs,
        )
        response = await self._create_chat_completion(params)
        parsed = self._parse_chat_completion_response(
            response,
            context_limit_error_cls=ContextLimitError,
        )
        self._update_usage_stats(parsed.usage)
        return parsed

    async def call_json(
        self,
        messages: List[Dict[str, Any]],
        schema: Optional[Dict[str, Any]] = None,
        strict_json: bool = True,
        **kwargs: Any,
    ) -> LLMResponse:
        if strict_json and schema:
            kwargs["response_format"] = {
                "type": "json_schema",
                "json_schema": {
                    "name": "structured_output",
                    "schema": schema,
                    "strict": True,
                },
            }
        return await self.chat(messages=messages, **kwargs)

    async def stream_chat(
        self,
        messages: List[Dict[str, Any]],
        tools: Optional[List[Dict[str, Any]]] = None,
        **kwargs: Any,
    ):
        params = self._build_chat_completion_params(messages=messages, tools=tools, stream=True, **kwargs)
        async for chunk in self._iter_chat_completion_chunks(params):
            yield chunk
