"""GET /het dan GET /het/check — referensi zona HET & cek harga wajar Kepbadan 299/2025."""
from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Query

from app.core.cache import cache
from app.schemas.het import HetCheckResponse, HetListResponse
from app.services.het import ambil_daftar_het, periksa_harga_het

router = APIRouter(tags=["het"])


@router.get("/het", response_model=HetListResponse)
def list_het() -> HetListResponse:
    kunci = ("het-list", None, "")
    tersimpan = cache.get(kunci)
    if tersimpan is not None:
        return tersimpan

    hasil = ambil_daftar_het()
    cache.set(kunci, hasil)
    return hasil


@router.get("/het/check", response_model=HetCheckResponse)
def check_het(
    kode_bps: Annotated[str, Query(min_length=1, max_length=10)],
    jenis: Annotated[str, Query(min_length=1, max_length=20)],
    harga: Annotated[int, Query()],
) -> HetCheckResponse:
    kunci = ("het-check", None, f"{kode_bps.strip()}|{jenis.strip().lower()}|{harga}")
    tersimpan = cache.get(kunci)
    if tersimpan is not None:
        return tersimpan

    hasil = periksa_harga_het(kode_bps=kode_bps, jenis=jenis, harga=harga)
    cache.set(kunci, hasil)
    return hasil
