"""Layanan referensi zona HET dan pemeriksaan harga wajar beras via `riceguard_calc.het`."""
from __future__ import annotations

from riceguard_calc import HET_SUMBER, cek_harga_het, daftar_het_provinsi

from app.core.errors import AppError
from app.schemas.het import HetCheckResponse, HetListResponse, HetProvinceItem, HetSumberInfo


def ambil_daftar_het() -> HetListResponse:
    """Kembalikan daftar 38 provinsi beserta zona dan HET Kepbadan No. 299 Tahun 2025."""
    items = [HetProvinceItem(**row) for row in daftar_het_provinsi()]
    return HetListResponse(
        sumber=HetSumberInfo(**HET_SUMBER),
        satuan="Rp/kg",
        items=items,
        total=len(items),
    )


def periksa_harga_het(kode_bps: str, jenis: str, harga: int) -> HetCheckResponse:
    """Bandingkan harga yang dibayar warga terhadap HET zonanya melalui `riceguard_calc`."""
    try:
        hasil = cek_harga_het(kode_bps=kode_bps, jenis_beras=jenis, harga_rp_kg=harga)
    except LookupError as exc:
        raise AppError(
            "NOT_FOUND",
            404,
            "Kode provinsi tidak ditemukan pada referensi HET",
            {"kode_bps": kode_bps},
        ) from exc
    except ValueError as exc:
        raise AppError(
            "INVALID_PARAMS",
            400,
            str(exc),
            {"kode_bps": kode_bps, "jenis": jenis, "harga": harga},
        ) from exc

    return HetCheckResponse(**hasil)
