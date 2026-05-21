"""Unified LLM client exports and registry helpers."""

from .base import (
    BaseLLMClient,
    LLMResponse,
    get_llm_client_class,
    instantiate_llm_client,
    resolve_llm_client_name,
)


def __getattr__(name: str):
    if name == "CodexSub2APIClient":
        from .codex_sub2api_client import CodexSub2APIClient

        return CodexSub2APIClient
    if name == "OpenRouterNewAPIClient":
        from .openrouter_newapi_client import OpenRouterNewAPIClient

        return OpenRouterNewAPIClient
    if name == "OpenAIClient":
        from .openai_client import OpenAIClient

        return OpenAIClient
    if name == "OpenRouterTestClient":
        from .openrouter_test_client import OpenRouterTestClient

        return OpenRouterTestClient
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")

__all__ = [
    "BaseLLMClient",
    "LLMResponse",
    "get_llm_client_class",
    "instantiate_llm_client",
    "resolve_llm_client_name",
    "CodexSub2APIClient",
    "OpenRouterNewAPIClient",
    "OpenAIClient",
    "OpenRouterTestClient",
]
