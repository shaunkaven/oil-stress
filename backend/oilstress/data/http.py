"""Small HTTP helper for scheduled fetchers."""

from __future__ import annotations

from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


@dataclass(frozen=True)
class HttpResponse:
    url: str
    status: int
    content: bytes
    content_type: str | None
    etag: str | None
    last_modified: str | None


def fetch_bytes(url: str, *, timeout_seconds: int = 45) -> HttpResponse:
    request = Request(url, headers={"User-Agent": "oil-stress-monitor/0.1"})
    try:
        with urlopen(request, timeout=timeout_seconds) as response:
            return HttpResponse(
                url=url,
                status=response.status,
                content=response.read(),
                content_type=response.headers.get("Content-Type"),
                etag=response.headers.get("ETag"),
                last_modified=response.headers.get("Last-Modified"),
            )
    except HTTPError as exc:
        raise RuntimeError(f"HTTP {exc.code} fetching {url}") from exc
    except URLError as exc:
        raise RuntimeError(f"Network error fetching {url}: {exc.reason}") from exc

