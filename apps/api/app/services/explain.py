"""Kalimat penjelasan rekomendasi berbasis template deterministik (PRD bagian 12)."""
from __future__ import annotations

from app.core.rounding import format_angka_id


def _format_persen(persen: float) -> str:
    bulat = round(persen, 1)
    if bulat.is_integer():
        return format_angka_id(bulat, 0)
    return format_angka_id(bulat, 1)


def kalimat_rekomendasi(
    *,
    dari: str,
    ke: str,
    ton: float,
    jarak_km: float,
    persen_kebutuhan: float | None = None,
    n: int | None = None,
    sisa_sebelum: float | None = None,
    defisit_penerima: float | None = None,
) -> str:
    """Susun kalimat penjelasan distribusi dari angka data tanpa LLM."""
    if n is not None and sisa_sebelum is not None:
        if defisit_penerima and defisit_penerima > 0:
            persen = ton / defisit_penerima * 100
        elif persen_kebutuhan is not None:
            persen = persen_kebutuhan
        else:
            persen = 0.0
        return (
            f"{dari} dipilih untuk {ke} karena merupakan provinsi surplus ke-{n} terdekat "
            f"({format_angka_id(jarak_km, 1)} km) dengan sisa surplus {format_angka_id(sisa_sebelum, 2)} ton saat giliran {ke}. "
            f"Alokasi {format_angka_id(ton, 2)} ton menutup {_format_persen(persen)}% defisit {ke}."
        )

    bagian = f"{dari} memasok {format_angka_id(ton, 2)} ton ke {ke}, {format_angka_id(jarak_km, 1)} km garis lurus"
    if persen_kebutuhan is None:
        return f"{bagian}."
    return f"{bagian} — {_format_persen(persen_kebutuhan)}% kebutuhan {ke}."
