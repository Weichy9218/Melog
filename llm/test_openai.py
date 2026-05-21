import asyncio
import os
import socket
from urllib.parse import urlparse

import httpx

from .env_utils import load_env

PROXY_KEYS = [
    "HTTP_PROXY",
    "HTTPS_PROXY",
    "ALL_PROXY",
    "NO_PROXY",
    "http_proxy",
    "https_proxy",
    "all_proxy",
    "no_proxy",
]


def _proxy_flags() -> dict[str, bool]:
    return {key: bool(os.getenv(key)) for key in PROXY_KEYS}


def _dns_probe(host: str) -> tuple[bool, str]:
    try:
        socket.getaddrinfo(host, 443)
        return True, "dns_ok"
    except Exception as exc:
        return False, f"dns_error: {type(exc).__name__}: {exc}"


async def _call_once(label: str, trust_env: bool) -> None:
    api_key = os.getenv("OPENAI_API_KEY")
    base_url = os.getenv("OPENAI_BASE_URL") or "https://api.openai.com/v1"
    if not api_key:
        print(f"[{label}] missing OPENAI_API_KEY")
        return

    base_url = base_url.strip()
    url = base_url.rstrip("/") + "/responses"
    host = urlparse(url).hostname or ""
    dns_ok, dns_msg = _dns_probe(host) if host else (False, "dns_error: empty_host")
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "model": "gpt-5.2",
        "input": [
            {
                "role": "user",
                "content": [{"type": "input_text", "text": "Reply with exactly: ok"}],
            }
        ],
        "max_output_tokens": 16,
    }

    print(f"[{label}] base_url:", base_url)
    print(f"[{label}] host:", host)
    print(f"[{label}] dns:", dns_msg)
    print(f"[{label}] proxy_flags:", _proxy_flags())
    try:
        async with httpx.AsyncClient(timeout=30, trust_env=trust_env) as client:
            resp = await client.post(url, headers=headers, json=payload)
        print(f"[{label}] status:", resp.status_code)
        body = resp.text.replace("\n", " ")
        print(f"[{label}] body:", body[:300])
    except Exception as exc:
        print(f"[{label}] error:", type(exc).__name__, str(exc)[:200])


async def main() -> None:
    load_env(override=True)
    await _call_once("with_proxy", trust_env=True)
    for key in PROXY_KEYS:
        os.environ.pop(key, None)
    await _call_once("no_proxy", trust_env=False)


if __name__ == "__main__":
    asyncio.run(main())
