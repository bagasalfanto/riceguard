"""Referensi statis HET beras (Kepbadan No. 299 Tahun 2025) dan fungsi cek harga wajar.

Disimpan langsung di paket `riceguard_calc` agar selalu terbawa di instalasi API/Vercel
dan konsisten 1:1 dengan `dataset/het_provinsi_2025.csv` serta `apps/web/public/data/het-2025.json`.
"""
from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal
from types import MappingProxyType
from typing import Final

MIN_HARGA_RP_KG: Final[int] = 1_000
MAX_HARGA_RP_KG: Final[int] = 100_000
JENIS_BERAS_VALID: Final[tuple[str, ...]] = ("medium", "premium")

HET_SUMBER: Final[dict[str, str]] = {
    "dokumen": (
        "Keputusan Kepala Badan Pangan Nasional RI Nomor 299 Tahun 2025 "
        "tentang Penetapan Harga Eceran Tertinggi Beras"
    ),
    "ditetapkan": "2025-08-22",
    "url": (
        "https://badanpangan.go.id/storage/app/media/2025/NOV/"
        "20250822_%20Kepbadan%20HET%20Beras%20Medium%20dan%20Premium_HET.pdf"
    ),
    "catatan": (
        "Lampiran membagi 8 wilayah; label zona I/II/III adalah sebutan yang dipakai "
        "Bapanas dalam rilis harga, bukan istilah di lampiran. HET ini bukan HET beras SPHP."
    ),
}

HET_ZONA_TARIF: Final[dict[str, dict[str, int]]] = {
    "I": {"medium": 13_500, "premium": 14_900},
    "II": {"medium": 14_000, "premium": 15_400},
    "III": {"medium": 15_500, "premium": 15_800},
}

_WILAYAH_LAMPIRAN: Final[dict[int, str]] = {
    1: "Jawa, Lampung dan Sumatera Selatan",
    2: (
        "Aceh, Sumatera Utara, Sumatera Barat, Bengkulu, Riau, Kepulauan Riau, "
        "Jambi, dan Kepulauan Bangka Belitung"
    ),
    3: "Bali dan Nusa Tenggara Barat",
    4: "Nusa Tenggara Timur",
    5: "Sulawesi",
    6: "Kalimantan",
    7: "Maluku",
    8: "Papua",
}

# (kode_bps, kode_kemendagri, provinsi, pulau, wilayah_no, zona_het)
_PROVINSI_BARIS: Final[tuple[tuple[str, str, str, str, int, str], ...]] = (
    ("11", "11", "Aceh", "Sumatera", 2, "II"),
    ("12", "12", "Sumatera Utara", "Sumatera", 2, "II"),
    ("13", "13", "Sumatera Barat", "Sumatera", 2, "II"),
    ("14", "14", "Riau", "Sumatera", 2, "II"),
    ("15", "15", "Jambi", "Sumatera", 2, "II"),
    ("16", "16", "Sumatera Selatan", "Sumatera", 1, "I"),
    ("17", "17", "Bengkulu", "Sumatera", 2, "II"),
    ("18", "18", "Lampung", "Sumatera", 1, "I"),
    ("19", "19", "Kepulauan Bangka Belitung", "Sumatera", 2, "II"),
    ("21", "21", "Kepulauan Riau", "Sumatera", 2, "II"),
    ("31", "31", "DKI Jakarta", "Jawa", 1, "I"),
    ("32", "32", "Jawa Barat", "Jawa", 1, "I"),
    ("33", "33", "Jawa Tengah", "Jawa", 1, "I"),
    ("34", "34", "Daerah Istimewa Yogyakarta", "Jawa", 1, "I"),
    ("35", "35", "Jawa Timur", "Jawa", 1, "I"),
    ("36", "36", "Banten", "Jawa", 1, "I"),
    ("51", "51", "Bali", "Bali & Nusa Tenggara", 3, "I"),
    ("52", "52", "Nusa Tenggara Barat", "Bali & Nusa Tenggara", 3, "I"),
    ("53", "53", "Nusa Tenggara Timur", "Bali & Nusa Tenggara", 4, "II"),
    ("61", "61", "Kalimantan Barat", "Kalimantan", 6, "II"),
    ("62", "62", "Kalimantan Tengah", "Kalimantan", 6, "II"),
    ("63", "63", "Kalimantan Selatan", "Kalimantan", 6, "II"),
    ("64", "64", "Kalimantan Timur", "Kalimantan", 6, "II"),
    ("65", "65", "Kalimantan Utara", "Kalimantan", 6, "II"),
    ("71", "71", "Sulawesi Utara", "Sulawesi", 5, "I"),
    ("72", "72", "Sulawesi Tengah", "Sulawesi", 5, "I"),
    ("73", "73", "Sulawesi Selatan", "Sulawesi", 5, "I"),
    ("74", "74", "Sulawesi Tenggara", "Sulawesi", 5, "I"),
    ("75", "75", "Gorontalo", "Sulawesi", 5, "I"),
    ("76", "76", "Sulawesi Barat", "Sulawesi", 5, "I"),
    ("81", "81", "Maluku", "Maluku", 7, "III"),
    ("82", "82", "Maluku Utara", "Maluku", 7, "III"),
    ("91", "92", "Papua Barat", "Papua", 8, "III"),
    ("92", "96", "Papua Barat Daya", "Papua", 8, "III"),
    ("94", "91", "Papua", "Papua", 8, "III"),
    ("95", "93", "Papua Selatan", "Papua", 8, "III"),
    ("96", "94", "Papua Tengah", "Papua", 8, "III"),
    ("97", "95", "Papua Pegunungan", "Papua", 8, "III"),
)


def _bangun_peta_het() -> MappingProxyType[str, dict[str, object]]:
    hasil: dict[str, dict[str, object]] = {}
    for kode_bps, kode_kemendagri, nama, pulau, wilayah_no, zona in _PROVINSI_BARIS:
        tarif = HET_ZONA_TARIF[zona]
        hasil[kode_bps] = {
            "kode_bps": kode_bps,
            "kode_kemendagri": kode_kemendagri,
            "provinsi": nama,
            "pulau": pulau,
            "wilayah_no": wilayah_no,
            "wilayah_lampiran": _WILAYAH_LAMPIRAN[wilayah_no],
            "zona_het": zona,
            "het_medium_rp_kg": tarif["medium"],
            "het_premium_rp_kg": tarif["premium"],
        }
    return MappingProxyType(hasil)


HET_PROVINSI: Final[MappingProxyType[str, dict[str, object]]] = _bangun_peta_het()


def daftar_het_provinsi() -> list[dict[str, object]]:
    """Kembalikan daftar lengkap 38 provinsi beserta zona dan HET beras."""
    return [dict(item) for item in HET_PROVINSI.values()]


def ambil_het_provinsi(kode_bps: str) -> dict[str, object] | None:
    """Ambil data HET satu provinsi berdasarkan `kode_bps`."""
    item = HET_PROVINSI.get(kode_bps.strip())
    return dict(item) if item is not None else None


def cek_harga_het(kode_bps: str, jenis_beras: str, harga_rp_kg: int) -> dict[str, object]:
    """Bandingkan harga eceran yang dibayar warga terhadap HET Kepbadan No. 299/2025.

    Mengembalikan status netral (`di_bawah_het`, `sesuai_het`, `di_atas_het`),
    selisih nominal (`Rp/kg`), dan selisih persen dibulatkan 1 desimal `ROUND_HALF_UP`.
    """
    kode = kode_bps.strip()
    prov = HET_PROVINSI.get(kode)
    if prov is None:
        raise LookupError(f"Kode provinsi {kode_bps!r} tidak ditemukan pada referensi HET")

    jenis = jenis_beras.strip().lower()
    if jenis not in JENIS_BERAS_VALID:
        raise ValueError(f"Jenis beras harus salah satu dari {JENIS_BERAS_VALID}, diterima {jenis_beras!r}")

    if isinstance(harga_rp_kg, bool) or not isinstance(harga_rp_kg, int):
        raise ValueError("Harga harus berupa bilangan bulat dalam Rp/kg")
    if harga_rp_kg < MIN_HARGA_RP_KG or harga_rp_kg > MAX_HARGA_RP_KG:
        raise ValueError(
            f"Harga harus berada di antara Rp{MIN_HARGA_RP_KG:,} hingga Rp{MAX_HARGA_RP_KG:,} per kg"
        )

    kolom_het = "het_medium_rp_kg" if jenis == "medium" else "het_premium_rp_kg"
    het_rp = int(prov[kolom_het])
    selisih_rp = harga_rp_kg - het_rp
    persen_exact = (Decimal(selisih_rp) / Decimal(het_rp)) * Decimal(100)
    selisih_persen = float(persen_exact.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))

    if selisih_rp < 0:
        status_harga = "di_bawah_het"
    elif selisih_rp > 0:
        status_harga = "di_atas_het"
    else:
        status_harga = "sesuai_het"

    return {
        "kode_bps": kode,
        "provinsi": prov["provinsi"],
        "pulau": prov["pulau"],
        "wilayah_no": prov["wilayah_no"],
        "wilayah_lampiran": prov["wilayah_lampiran"],
        "zona_het": prov["zona_het"],
        "jenis_beras": jenis,
        "het_rp_kg": het_rp,
        "harga_dibayar_rp_kg": harga_rp_kg,
        "selisih_rp": selisih_rp,
        "selisih_persen": selisih_persen,
        "status_harga": status_harga,
        "satuan": "Rp/kg",
        "sumber": dict(HET_SUMBER),
    }
