"""AI Studio: POST /api/generate-wallpaper + GET /api/ai-image/{name}.
Images are kept in memory and served same-origin, so the existing CSP and tools work unchanged."""
import asyncio, base64, os, time, uuid
from collections import deque
from typing import Literal

import httpx
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field

MODEL = "@cf/black-forest-labs/flux-2-klein-4b"
SIZES = {"portrait": (768, 1344), "landscape": (1344, 768)}
STYLE = ("nature wallpaper, serene, highly detailed, rich depth, cohesive colors, "
         "calm uncluttered composition, no people, no text, no watermark")
DAY, KEEP = 86400, 100


class Ask(BaseModel):
    prompt: str = Field(min_length=3, max_length=200)
    orientation: Literal["portrait", "landscape"] = "portrait"


def build_router(client_key) -> APIRouter:
    """client_key(request) -> rate-limit bucket (reuses main.py's trusted-proxy logic)."""
    router = APIRouter()
    per_ip = int(os.getenv("AI_PER_IP_DAILY", "5"))
    total = int(os.getenv("AI_GLOBAL_DAILY", "80"))
    hits: dict = {}          # key -> deque of timestamps (rolling 24 h)
    everyone: deque = deque()
    images: dict = {}        # name -> (bytes, mime)
    slots = asyncio.Semaphore(4)
    # Own client: app.state.http carries the Unsplash key and must not be reused.
    http = httpx.AsyncClient(timeout=httpx.Timeout(60, connect=10))

    def reserve(key):        # no await inside: atomic within one worker
        old = time.monotonic() - DAY
        while everyone and everyone[0][0] < old:
            _, k = everyone.popleft()
            hits[k].popleft()
            if not hits[k]:
                del hits[k]
        if len(hits.get(key, ())) >= per_ip:
            raise HTTPException(429, "ip_limit")
        if len(everyone) >= total:
            raise HTTPException(429, "global_limit")
        stamp = time.monotonic()
        hits.setdefault(key, deque()).append(stamp)
        everyone.append((stamp, key))
        return stamp

    def refund(key, stamp):
        if (stamp, key) in everyone:
            everyone.remove((stamp, key))
            hits[key].remove(stamp)

    @router.post("/api/generate-wallpaper")
    async def generate(body: Ask, request: Request):
        account, token = os.getenv("CF_ACCOUNT_ID"), os.getenv("CF_API_TOKEN")
        if not (account and token):
            raise HTTPException(503, "not_configured")
        prompt = " ".join(body.prompt.split())
        if len(prompt) < 3:
            raise HTTPException(422, "bad_prompt")
        key = client_key(request)
        stamp = reserve(key)
        width, height = SIZES[body.orientation]
        fields = {"prompt": f"{prompt}, {STYLE}", "width": width, "height": height}
        ok = False
        try:
            async with slots:
                r = await http.post(
                    f"https://api.cloudflare.com/client/v4/accounts/{account}/ai/run/{MODEL}",
                    headers={"Authorization": f"Bearer {token}"},
                    files={k: (None, str(v)) for k, v in fields.items()})
            r.raise_for_status()
            data = base64.b64decode(r.json()["result"]["image"], validate=True)
            ok = True
        except (httpx.HTTPError, KeyError, TypeError, ValueError):
            raise HTTPException(502, "upstream")
        finally:
            if not ok:
                refund(key, stamp)
        png = data.startswith(b"\x89PNG")
        name = uuid.uuid4().hex + (".png" if png else ".jpg")
        images[name] = (data, "image/png" if png else "image/jpeg")
        while len(images) > KEEP:
            images.pop(next(iter(images)))
        return {"url": f"/api/ai-image/{name}", "width": width, "height": height,
                "remaining": per_ip - len(hits.get(key, ()))}

    @router.get("/api/ai-image/{name}")
    async def image(name: str):
        if name not in images:
            raise HTTPException(404, "Not found")
        data, mime = images[name]
        return Response(data, media_type=mime, headers={"Cache-Control": "private, max-age=3600"})

    return router
