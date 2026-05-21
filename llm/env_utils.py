import os
from pathlib import Path
from typing import Optional


def load_env(override: bool = False) -> None:
    try:
        from dotenv import find_dotenv, load_dotenv
    except ModuleNotFoundError:
        _load_env_file(_find_env_file(), override=override)
    else:
        load_dotenv(find_dotenv(usecwd=True), override=override)
    _sync_proxy_env()


def _find_env_file() -> Optional[Path]:
    for directory in (Path.cwd(), *Path.cwd().parents):
        env_path = directory / ".env"
        if env_path.exists():
            return env_path
    return None


def _load_env_file(env_path: Optional[Path], *, override: bool) -> None:
    if env_path is None:
        return

    for raw_line in env_path.read_text().splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        if not key or (not override and key in os.environ):
            continue

        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {"'", '"'}:
            value = value[1:-1]
        os.environ[key] = value


def resolve_env_value(env_name: Optional[str]) -> Optional[str]:
    candidate = str(env_name or "").strip()
    if not candidate:
        return None
    value = os.getenv(candidate)
    if value is None:
        return None
    value = value.strip()
    return value or None


def resolve_client_setting(
    explicit_value: Optional[str],
    *,
    preferred_env: Optional[str] = None,
    fallback_envs: tuple[str, ...] = (),
    default: Optional[str] = None,
) -> tuple[Optional[str], str]:
    if explicit_value is not None:
        candidate = str(explicit_value).strip()
        if candidate:
            return candidate, "explicit"
        return default, "default" if default is not None else "missing"

    env_candidates = ((preferred_env,) if preferred_env else tuple()) + tuple(fallback_envs)
    for env_name in env_candidates:
        value = resolve_env_value(env_name)
        if value:
            return value, env_name

    if default is not None:
        return default, "default"
    return None, "missing"


def _sync_proxy_env() -> None:
    mappings = [
        ("http_proxy", "HTTP_PROXY"),
        ("https_proxy", "HTTPS_PROXY"),
        ("all_proxy", "ALL_PROXY"),
        ("no_proxy", "NO_PROXY"),
    ]
    for lower, upper in mappings:
        if os.getenv(upper) is None:
            value = os.getenv(lower)
            if value:
                os.environ[upper] = value
