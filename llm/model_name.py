from __future__ import annotations

import argparse
import json
import os

from .env_utils import load_env
from .model_routing import (
    APIHY_BASE_URL_ENV,
    APIHY_DEFAULT_API_KEY_ENVS,
    APIHY_FAMILY_API_KEY_ENVS,
    GPT_SUB2API_API_KEY_ENVS,
    GPT_SUB2API_BASE_URL_ENV,
    is_gpt5_model,
    resolve_model_credentials,
)

DEFAULT_API_KEY_ENVS = (
    *APIHY_DEFAULT_API_KEY_ENVS,
    *APIHY_FAMILY_API_KEY_ENVS["qwen"],
    *APIHY_FAMILY_API_KEY_ENVS["glm"],
    *APIHY_FAMILY_API_KEY_ENVS["kimi"],
    *APIHY_FAMILY_API_KEY_ENVS["deepseek"],
    "BOYUE_API_KEY",
    "OPENROUTER_API_KEY",
)
DEFAULT_BASE_URL_ENVS = (
    APIHY_BASE_URL_ENV,
    "BOYUE_BASE_URL",
    "OPENROUTER_BASE_URL",
)
SELECTOR_API_KEY_ENV = "MODEL_NAME_API_KEY_ENV"
SELECTOR_BASE_URL_ENV = "MODEL_NAME_BASE_URL_ENV"


load_env()


def _read_env(env_name: str) -> str:
    return os.getenv(env_name, "").strip()


def _pick_env_name(
    *,
    explicit_env: str | None,
    selector_env: str,
    fallback_envs: tuple[str, ...],
) -> str:
    candidate = str(explicit_env or "").strip()
    if candidate:
        return candidate

    selector_value = _read_env(selector_env)
    if selector_value:
        return selector_value

    for env_name in fallback_envs:
        if _read_env(env_name):
            return env_name
    return fallback_envs[0]


def resolve_credentials(
    *,
    model: str | None = None,
    api_key_env: str | None = None,
    base_url_env: str | None = None,
) -> tuple[str, str, str, str]:
    if model:
        route = resolve_model_credentials(
            model=model,
            api_key_env=api_key_env,
            base_url_env=base_url_env,
        )
        return (
            route.api_key or "",
            route.base_url,
            route.api_key_env or "explicit",
            route.base_url_env,
        )

    resolved_api_key_env = _pick_env_name(
        explicit_env=api_key_env,
        selector_env=SELECTOR_API_KEY_ENV,
        fallback_envs=DEFAULT_API_KEY_ENVS,
    )
    resolved_base_url_env = _pick_env_name(
        explicit_env=base_url_env,
        selector_env=SELECTOR_BASE_URL_ENV,
        fallback_envs=DEFAULT_BASE_URL_ENVS,
    )

    api_key = _read_env(resolved_api_key_env)
    base_url = _read_env(resolved_base_url_env)
    if not api_key or not base_url:
        raise ValueError(
            "Missing credentials. "
            f"Tried api key env `{resolved_api_key_env}` and base url env `{resolved_base_url_env}`."
        )
    return api_key, base_url, resolved_api_key_env, resolved_base_url_env


def list_model_names(
    *,
    model: str | None = None,
    api_key_env: str | None = None,
    base_url_env: str | None = None,
) -> list[str]:
    api_key, base_url, _, _ = resolve_credentials(
        model=model,
        api_key_env=api_key_env,
        base_url_env=base_url_env,
    )
    from openai import OpenAI

    client = OpenAI(api_key=api_key, base_url=base_url, timeout=60)
    response = client.models.list()
    return [
        model_id
        for item in getattr(response, "data", [])
        if (model_id := getattr(item, "id", None))
    ]


def main() -> None:
    parser = argparse.ArgumentParser(description="List models from one OpenAI-compatible base URL.")
    parser.add_argument(
        "--model",
        help=(
            "Optional model hint. GPT-5 family uses "
            f"{GPT_SUB2API_BASE_URL_ENV}; other models use {APIHY_BASE_URL_ENV}."
        ),
    )
    parser.add_argument(
        "--api-key-env",
        help=(
            "Env var name for the API key, e.g. "
            f"{GPT_SUB2API_API_KEY_ENVS[0]} or {APIHY_DEFAULT_API_KEY_ENVS[0]}"
        ),
    )
    parser.add_argument(
        "--base-url-env",
        help=f"Env var name for the base URL, e.g. {GPT_SUB2API_BASE_URL_ENV} or {APIHY_BASE_URL_ENV}",
    )
    args = parser.parse_args()

    _, _, resolved_api_key_env, resolved_base_url_env = resolve_credentials(
        model=args.model,
        api_key_env=args.api_key_env,
        base_url_env=args.base_url_env,
    )
    model_names = list_model_names(
        model=args.model,
        api_key_env=resolved_api_key_env,
        base_url_env=resolved_base_url_env,
    )
    print(
        json.dumps(
            {
                "api_key_env": resolved_api_key_env,
                "base_url_env": resolved_base_url_env,
                "route": "gpt_sub2api" if args.model and is_gpt5_model(args.model) else "apihy_or_selected",
                "models": model_names,
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
