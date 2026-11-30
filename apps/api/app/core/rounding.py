"""Pembulatan angka konsisten di seluruh API (tiket T4.3)."""
from __future__ import annotations

from decimal import Decimal


def bulatkan_ton(nilai: float | int | Decimal) -> float:
    """Semua nilai ton (produksi, kebutuhan, balance, alokasi) dibulatkan 2 desimal."""
    return round(float(nilai), 2)


def format_angka_id(nilai: float | int | Decimal, desimal: int = 2) -> str:
    """Format angka gaya Indonesia (pemisah ribuan titik, desimal koma)."""
    num = float(nilai)
    if desimal <= 0:
        return f"{num:,.0f}".replace(",", ".")
    return f"{num:,.{desimal}f}".replace(",", "_").replace(".", ",").replace("_", ".")
