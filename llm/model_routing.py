"""Resolve model credentials for the repo's two OpenAI-compatible gateways."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Optional

from .env_utils import load_env, resolve_client_setting


GPT_SUB2API_BASE_URL_ENV = "GPT_sub2api_URL"
GPT_SUB2API_DEFAULT_BASE_URL = "https://ie-crs.haoxiang.ai/v1"
GPT_SUB2API_API_KEY_ENVS = (
    "GPT_sub2api_apikey",
    "GPT_sub2api_apikey_2",
    "HAOXIANG_OPENAI_API_KEY",
    "HAOXIANG_API_KEY",
)

APIHY_BASE_URL_ENV = "apihy_BASE_URL"
APIHY_DEFAULT_BASE_URL = "https://zgc.apihy.com/v1"
APIHY_DEFAULT_API_KEY_ENVS = (
    "apihy_API_KEY",
    "APIHY_API_KEY",
)
APIHY_FAMILY_API_KEY_ENVS = {
    "qwen": ("apihy_API_KEY_qwen",),
    "glm": ("apihy_API_KEY_glm",),
    "kimi": ("apihy_API_KEY_kimi",),
    "deepseek": ("apihy_API_KEY_deepseek",),
}

_GPT5_PATTERN = re.compile(r"^gpt[-_]?5(?:\b|[-_.:/])")


@dataclass(frozen=True)
class ModelCredentialRoute:
    """Concrete credential route selected for one model name."""

    provider: str
    model: str
    api_key: Optional[str]
    base_url: str
    api_key_env: Optional[str]
    base_url_env: str

    @property
    def is_gpt5(self) -> bool:
        return self.provider == "gpt_sub2api"


load_env()


def is_gpt5_model(model: str) -> bool:
    """Return whether a model name belongs to the GPT-5 family."""
    model_name = str(model or "").strip().lower()
    if not model_name:
        return False
    leaf_name = model_name.rsplit("/", 1)[-1]
    return bool(_GPT5_PATTERN.match(leaf_name))


def _dedupe(env_names: tuple[str, ...]) -> tuple[str, ...]:
    seen: set[str] = set()
    result: list[str] = []
    for env_name in env_names:
        candidate = str(env_name or "").strip()
        if not candidate or candidate in seen:
            continue
        seen.add(candidate)
        result.append(candidate)
    return tuple(result)


def _apihy_api_key_envs_for_model(model: str) -> tuple[str, ...]:
    model_name = str(model or "").strip().lower()
    family_envs: list[str] = []
    if "qwen" in model_name:
        family_envs.extend(APIHY_FAMILY_API_KEY_ENVS["qwen"])
    if "glm" in model_name or "zhipu" in model_name:
        family_envs.extend(APIHY_FAMILY_API_KEY_ENVS["glm"])
    if "kimi" in model_name or "moonshot" in model_name:
        family_envs.extend(APIHY_FAMILY_API_KEY_ENVS["kimi"])
    if "deepseek" in model_name:
        family_envs.extend(APIHY_FAMILY_API_KEY_ENVS["deepseek"])

    all_family_envs: list[str] = []
    for envs in APIHY_FAMILY_API_KEY_ENVS.values():
        all_family_envs.extend(envs)
    return _dedupe(tuple(family_envs) + APIHY_DEFAULT_API_KEY_ENVS + tuple(all_family_envs))


def resolve_model_credentials(
    *,
    model: str,
    api_key: Optional[str] = None,
    base_url: Optional[str] = None,
    api_key_env: Optional[str] = None,
    base_url_env: Optional[str] = None,
    require_api_key: bool = True,
) -> ModelCredentialRoute:
    """
    Resolve credentials from the model family.

    Invariant: GPT-5-family models use GPT_sub2api, and all other model names
    use apihy unless explicit values are passed by the caller.
    """
    model_name = str(model or "").strip()
    if not model_name:
        raise ValueError("model must be a non-empty string")

    if is_gpt5_model(model_name):
        resolved_api_key, resolved_api_key_env = resolve_client_setting(
            api_key,
            preferred_env=api_key_env,
            fallback_envs=GPT_SUB2API_API_KEY_ENVS,
        )
        resolved_base_url, resolved_base_url_env = resolve_client_setting(
            base_url,
            preferred_env=base_url_env,
            fallback_envs=(GPT_SUB2API_BASE_URL_ENV,),
            default=GPT_SUB2API_DEFAULT_BASE_URL,
        )
        route = ModelCredentialRoute(
            provider="gpt_sub2api",
            model=model_name,
            api_key=resolved_api_key,
            base_url=resolved_base_url or GPT_SUB2API_DEFAULT_BASE_URL,
            api_key_env=None if resolved_api_key_env in {"explicit", "missing", "default"} else resolved_api_key_env,
            base_url_env=GPT_SUB2API_BASE_URL_ENV
            if resolved_base_url_env in {"default", "missing"}
            else resolved_base_url_env,
        )
    else:
        resolved_api_key, resolved_api_key_env = resolve_client_setting(
            api_key,
            preferred_env=api_key_env,
            fallback_envs=_apihy_api_key_envs_for_model(model_name),
        )
        resolved_base_url, resolved_base_url_env = resolve_client_setting(
            base_url,
            preferred_env=base_url_env,
            fallback_envs=(APIHY_BASE_URL_ENV,),
            default=APIHY_DEFAULT_BASE_URL,
        )
        route = ModelCredentialRoute(
            provider="apihy",
            model=model_name,
            api_key=resolved_api_key,
            base_url=resolved_base_url or APIHY_DEFAULT_BASE_URL,
            api_key_env=None if resolved_api_key_env in {"explicit", "missing", "default"} else resolved_api_key_env,
            base_url_env=APIHY_BASE_URL_ENV
            if resolved_base_url_env in {"default", "missing"}
            else resolved_base_url_env,
        )

    if require_api_key and not route.api_key:
        if route.is_gpt5:
            expected = " / ".join(GPT_SUB2API_API_KEY_ENVS)
        else:
            expected = " / ".join(_apihy_api_key_envs_for_model(model_name))
        raise ValueError(f"Missing API key for model `{model_name}`. Expected one of: {expected}")
    return route


__all__ = [
    "APIHY_BASE_URL_ENV",
    "APIHY_DEFAULT_BASE_URL",
    "APIHY_DEFAULT_API_KEY_ENVS",
    "APIHY_FAMILY_API_KEY_ENVS",
    "GPT_SUB2API_API_KEY_ENVS",
    "GPT_SUB2API_BASE_URL_ENV",
    "GPT_SUB2API_DEFAULT_BASE_URL",
    "ModelCredentialRoute",
    "is_gpt5_model",
    "resolve_model_credentials",
]
