"""
codex_sub2api Responses API client.

Minimal OpenAI Responses-compatible client wired to the GPT_sub2api gateway.
"""

from __future__ import annotations

from typing import Any, Optional

from .base import register_llm_client
from .env_utils import load_env, resolve_client_setting
from .model_routing import (
    GPT_SUB2API_API_KEY_ENVS,
    GPT_SUB2API_BASE_URL_ENV,
    GPT_SUB2API_DEFAULT_BASE_URL,
)
from .base import LLMResponse
from .openai_client import OpenAIClient

load_env()


@register_llm_client("codex_sub2api", aliases=("CodexSub2API",))
class CodexSub2APIClient(OpenAIClient):
    """OpenAI Responses-compatible client for GPT-5-series models."""

    DEFAULT_BASE_URL = GPT_SUB2API_DEFAULT_BASE_URL
    DEFAULT_MODEL = "gpt-5.4"

    def __init__(
        self,
        model: str = DEFAULT_MODEL,
        temperature: Optional[float] = 0.2,
        api_key: Optional[str] = None,
        base_url: Optional[str] = None,
        api_key_env: Optional[str] = None,
        base_url_env: Optional[str] = None,
        max_tokens: Optional[int] = 4096,
        reasoning_effort: Optional[str] = "high",
        async_mode: bool = True,
        **kwargs: Any,
    ) -> None:
        resolved_api_key, _ = resolve_client_setting(
            api_key,
            preferred_env=api_key_env,
            fallback_envs=GPT_SUB2API_API_KEY_ENVS,
        )
        resolved_base_url, _ = resolve_client_setting(
            base_url,
            preferred_env=base_url_env,
            fallback_envs=(GPT_SUB2API_BASE_URL_ENV, "HAOXIANG_BASE_URL"),
            default=self.DEFAULT_BASE_URL,
        )
        if not resolved_api_key:
            raise ValueError(
                "CodexSub2APIClient requires api_key, api_key_env, or one of "
                + " / ".join(GPT_SUB2API_API_KEY_ENVS)
            )

        super().__init__(
            model=model,
            temperature=temperature,
            api_key=resolved_api_key,
            base_url=resolved_base_url,
            max_tokens=max_tokens,
            reasoning_effort=reasoning_effort,
            async_mode=async_mode,
            **kwargs,
        )

    @staticmethod
    def _build_stream_tool_calls(tool_calls_by_item_id: dict[str, dict[str, Any]]) -> list[dict[str, Any]]:
        tool_calls = []
        for record in tool_calls_by_item_id.values():
            if not record.get("name"):
                continue
            tool_calls.append(
                {
                    "id": record["id"],
                    "type": "function",
                    "function": {
                        "name": record["name"],
                        "arguments": record.get("arguments", ""),
                    },
                }
            )
        return tool_calls

    async def chat(
        self,
        messages,
        tools=None,
        response_format=None,
        **kwargs,
    ) -> LLMResponse:
        """
        codex_sub2api currently emits empty non-streaming Responses payloads on the
        ie-crs route, while the streaming event channel still carries the correct
        text deltas and function-call deltas. Use the Responses stream path as the
        primary transport for this backend.
        """
        if not self.async_mode:
            return await super().chat(messages=messages, tools=tools, response_format=response_format, **kwargs)

        params = self._build_responses_request_params(
            messages=messages,
            tools=tools,
            response_format=response_format,
            **kwargs,
        )

        text_chunks: list[str] = []
        tool_calls_by_item_id: dict[str, dict[str, Any]] = {}

        async with self.client.responses.stream(**params) as stream:
            async for event in stream:
                event_type = self.get_field_value(event, "type")

                if event_type == "response.output_text.delta":
                    delta = self.get_field_value(event, "delta")
                    if delta:
                        text_chunks.append(str(delta))
                    continue

                if event_type == "response.output_item.added":
                    item = self.get_field_value(event, "item")
                    if self.get_field_value(item, "type") != "function_call":
                        continue
                    item_id = str(self.get_field_value(item, "id") or "")
                    tool_calls_by_item_id[item_id] = {
                        "id": self.get_field_value(item, "call_id") or item_id,
                        "name": self.get_field_value(item, "name") or "",
                        "arguments": str(self.get_field_value(item, "arguments") or ""),
                    }
                    continue

                if event_type == "response.function_call_arguments.delta":
                    item_id = str(self.get_field_value(event, "item_id") or "")
                    if not item_id:
                        continue
                    record = tool_calls_by_item_id.setdefault(
                        item_id,
                        {"id": item_id, "name": "", "arguments": ""},
                    )
                    record["arguments"] += str(self.get_field_value(event, "delta") or "")
                    continue

                if event_type == "response.function_call_arguments.done":
                    item_id = str(self.get_field_value(event, "item_id") or "")
                    if not item_id:
                        continue
                    record = tool_calls_by_item_id.setdefault(
                        item_id,
                        {"id": item_id, "name": "", "arguments": ""},
                    )
                    final_args = self.get_field_value(event, "arguments")
                    if final_args is not None:
                        record["arguments"] = str(final_args)
                    continue

                if event_type == "response.output_item.done":
                    item = self.get_field_value(event, "item")
                    if self.get_field_value(item, "type") != "function_call":
                        continue
                    item_id = str(self.get_field_value(item, "id") or "")
                    record = tool_calls_by_item_id.setdefault(
                        item_id,
                        {"id": item_id, "name": "", "arguments": ""},
                    )
                    record["id"] = self.get_field_value(item, "call_id") or record["id"]
                    record["name"] = self.get_field_value(item, "name") or record["name"]
                    item_args = self.get_field_value(item, "arguments")
                    if item_args is not None:
                        record["arguments"] = str(item_args)

            final_response = await stream.get_final_response()

        content = "".join(text_chunks)
        if not content:
            content = self._extract_text(final_response)

        tool_calls = self._build_stream_tool_calls(tool_calls_by_item_id)
        if not tool_calls:
            tool_calls = self._extract_tool_calls(final_response)

        return self._build_responses_llm_response(
            final_response,
            content=content,
            tool_calls=tool_calls,
        )
