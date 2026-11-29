"""Purge cache CDN Vercel berbasis tag. Best-effort: tidak pernah melempar."""
from __future__ import annotations

import logging

import httpx

from app.core.config import get_settings

log = logging.getLogger(__name__)

TAG_DATA = "riceguard-data"
_URL = "https://api.vercel.com/v1/edge-cache/invalidate-by-tag"


def purge_data_cache() -> None:
    s = get_settings()
    if not s.vercel_api_token or not s.vercel_project_id:
        return
    params = {"projectId": s.vercel_project_id}
    if s.vercel_team_id:
        params["teamId"] = s.vercel_team_id
    try:
        r = httpx.post(
            _URL,
            params=params,
            json={"tags": [TAG_DATA]},
            headers={"Authorization": f"Bearer {s.vercel_api_token}"},
            timeout=3.0,
        )
        r.raise_for_status()
    except Exception as exc:  # noqa: BLE001 - best-effort, jangan ganggu publish
        log.warning("Purge cache CDN gagal: %s", exc)
