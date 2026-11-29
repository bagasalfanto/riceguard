"""Skema respons referensi HET Kepbadan No. 299 Tahun 2025 dan kalkulasi cek harga wajar."""
from __future__ import annotations

from typing import Literal

from pydantic import BaseModel


class HetSumberInfo(BaseModel):
    dokumen: str
    ditetapkan: str
    url: str
    catatan: str


class HetProvinceItem(BaseModel):
    kode_bps: str
    kode_kemendagri: str
    provinsi: str
    pulau: str
    wilayah_no: int
    wilayah_lampiran: str
    zona_het: Literal["I", "II", "III"]
    het_medium_rp_kg: int
    het_premium_rp_kg: int


class HetListResponse(BaseModel):
    sumber: HetSumberInfo
    satuan: str
    items: list[HetProvinceItem]
    total: int


class HetCheckResponse(BaseModel):
    kode_bps: str
    provinsi: str
    pulau: str
    wilayah_no: int
    wilayah_lampiran: str
    zona_het: Literal["I", "II", "III"]
    jenis_beras: Literal["medium", "premium"]
    het_rp_kg: int
    harga_dibayar_rp_kg: int
    selisih_rp: int
    selisih_persen: float
    status_harga: Literal["di_bawah_het", "sesuai_het", "di_atas_het"]
    satuan: str
    sumber: HetSumberInfo
