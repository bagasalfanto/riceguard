"""Seed versi 2025 v1 (published) dari dataset/ yang sudah ada.

Idempoten: kalau tahun itu sudah punya versi published, tidak menulis apa pun.
`paksa=True` menghapus versi published tahun itu lebih dulu lalu menulis ulang.
"""
from __future__ import annotations

from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path

from riceguard_calc import (
    build,
    match,
    parse_konsumsi,
    parse_penduduk,
    parse_produksi,
    parse_referensi,
    total_indonesia,
)
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.models import (
    DatasetVersion,
    DistributionRecommendation,
    ProvinceStat,
)
from app.services.compute import summary_nasional, upsert_provinces_from_ref
from app.services.validation import validasi

TAHUN_SEED = 2025


def repo_root() -> Path:
    """Cari folder repo dari lokasi file ini (dataset/dataset_v1.csv sebagai penanda)."""
    for parent in Path(__file__).resolve().parents:
        if (parent / "dataset" / "dataset_v1.csv").is_file():
            return parent
    raise RuntimeError("folder repo (berisi dataset/dataset_v1.csv) tidak ditemukan")


def seed(db: Session, tahun: int = TAHUN_SEED, *, paksa: bool = False) -> dict:
    sudah = db.scalars(
        select(DatasetVersion).where(DatasetVersion.tahun == tahun, DatasetVersion.status == "published")
    ).first()
    if sudah is not None:
        if not paksa:
            return {
                "status": "dilewati",
                "alasan": f"tahun {tahun} sudah punya versi published",
                "version_id": str(sudah.id),
            }
        # Seed ulang: statistik & rekomendasi lama ikut terhapus lewat ON DELETE CASCADE.
        db.delete(sudah)
        db.commit()

    root = repo_root()
    raw = root / "dataset" / "raw"
    referensi = parse_referensi(raw / "provinces-reference-serlin.csv")
    produksi = parse_produksi(raw / f"produksi_{tahun}.txt")
    penduduk = parse_penduduk(raw / "penduduk_supas2025.txt")
    konsumsi = parse_konsumsi(raw / f"konsumsi_bapanas_{tahun}.csv")

    df = build(referensi, produksi, penduduk, konsumsi, tahun)
    rekomendasi = match(
        [
            {"kode": r.kode_bps, "nama": r.provinsi, "lat": float(r.lat), "lng": float(r.lng),
             "balance": float(r.rice_balance_ton), "status": r.status}
            for r in df.itertuples()
        ]
    )

    upsert_provinces_from_ref(db, referensi)

    version_no = (db.scalar(select(func.max(DatasetVersion.version_no)).where(DatasetVersion.tahun == tahun)) or 0) + 1
    versi = DatasetVersion(
        tahun=tahun,
        version_no=version_no,
        status="published",
        notes="Seed awal dari dataset_v1.csv",
        summary=summary_nasional(df, rekomendasi),
        validation=validasi(df, total_indonesia(produksi, penduduk)),
        source_files={
            "produksi": f"produksi_{tahun}.txt",
            "penduduk": "penduduk_supas2025.txt",
            "konsumsi": f"konsumsi_bapanas_{tahun}.csv",
            "referensi": "provinces-reference-serlin.csv",
        },
        published_at=datetime.now(UTC),
    )
    db.add(versi)
    db.flush()

    db.add_all(
        [
            ProvinceStat(
                version_id=versi.id,
                kode_bps=r.kode_bps,
                penduduk_jiwa=int(r.penduduk_jiwa),
                konsumsi_kg_kapita_tahun=Decimal(str(r.konsumsi_kg_kapita_tahun)),
                produksi_padi_ton_gkg=Decimal(str(r.produksi_padi_ton_gkg)),
                produksi_beras_ton=Decimal(str(r.produksi_beras_ton)),
                kebutuhan_beras_ton=Decimal(str(r.kebutuhan_beras_ton)),
                rice_balance_ton=Decimal(str(r.rice_balance_ton)),
                rasio_swasembada=Decimal(str(r.rasio_swasembada)),
                status=r.status,
            )
            for r in df.itertuples()
        ]
    )
    db.add_all(
        [
            DistributionRecommendation(
                version_id=versi.id,
                urutan=r["urutan"],
                dari_kode=r["dari_kode"],
                ke_kode=r["ke_kode"],
                ton=Decimal(str(r["ton"])),
                jarak_km=Decimal(str(r["jarak_km"])),
            )
            for r in rekomendasi
        ]
    )
    db.commit()

    return {
        "status": "ok",
        "version_id": str(versi.id),
        "tahun": tahun,
        "version_no": version_no,
        "provinsi": len(df),
        "rekomendasi": len(rekomendasi),
        "summary": versi.summary,
    }
