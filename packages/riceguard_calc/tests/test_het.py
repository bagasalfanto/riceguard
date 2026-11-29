"""Uji unit modul HET Kepbadan No. 299 Tahun 2025 & konsistensi lintas berkas dataset."""
from __future__ import annotations

import csv
import json
from pathlib import Path

import pytest
from riceguard_calc import (
    MAX_HARGA_RP_KG,
    MIN_HARGA_RP_KG,
    ambil_het_provinsi,
    cek_harga_het,
    daftar_het_provinsi,
)

REPO_ROOT = Path(__file__).resolve().parents[3]


def test_daftar_het_berisi_38_provinsi_dan_sulawesi_zona_1() -> None:
    daftar = daftar_het_provinsi()
    assert len(daftar) == 38
    sulsel = ambil_het_provinsi("73")
    assert sulsel is not None
    assert sulsel["provinsi"] == "Sulawesi Selatan"
    assert sulsel["zona_het"] == "I"
    assert sulsel["het_medium_rp_kg"] == 13500
    assert sulsel["het_premium_rp_kg"] == 14900

    ntt = ambil_het_provinsi("53")
    assert ntt is not None
    assert ntt["zona_het"] == "II"
    assert ntt["het_medium_rp_kg"] == 14000

    papua = ambil_het_provinsi("94")
    assert papua is not None
    assert papua["zona_het"] == "III"
    assert papua["het_medium_rp_kg"] == 15500
    assert papua["het_premium_rp_kg"] == 15800


def test_cek_harga_het_status_dan_pembulatan() -> None:
    bawah = cek_harga_het("32", "medium", 13000)
    assert bawah["het_rp_kg"] == 13500
    assert bawah["selisih_rp"] == -500
    assert bawah["selisih_persen"] == -3.7
    assert bawah["status_harga"] == "di_bawah_het"

    pas = cek_harga_het("61", "premium", 15400)
    assert pas["het_rp_kg"] == 15400
    assert pas["selisih_rp"] == 0
    assert pas["selisih_persen"] == 0.0
    assert pas["status_harga"] == "sesuai_het"

    atas = cek_harga_het("94", "medium", 16200)
    assert atas["het_rp_kg"] == 15500
    assert atas["selisih_rp"] == 700
    assert atas["selisih_persen"] == 4.5
    assert atas["status_harga"] == "di_atas_het"


def test_cek_harga_het_menolak_input_tidak_valid() -> None:
    with pytest.raises(LookupError):
        cek_harga_het("99", "medium", 14000)

    with pytest.raises(ValueError):
        cek_harga_het("31", "khusus", 14000)

    with pytest.raises(ValueError):
        cek_harga_het("31", "medium", MIN_HARGA_RP_KG - 1)

    with pytest.raises(ValueError):
        cek_harga_het("31", "medium", MAX_HARGA_RP_KG + 1)


def test_konsistensi_dengan_csv_dan_json_publik() -> None:
    csv_path = REPO_ROOT / "dataset" / "het_provinsi_2025.csv"
    json_path = REPO_ROOT / "apps" / "web" / "public" / "data" / "het-2025.json"

    with csv_path.open(encoding="utf-8", newline="") as f:
        csv_rows = list(csv.DictReader(f))
    json_payload = json.loads(json_path.read_text(encoding="utf-8"))
    json_rows = json_payload["provinsi"]

    assert len(csv_rows) == 38
    assert len(json_rows) == 38

    by_kode = {item["kode_bps"]: item for item in daftar_het_provinsi()}
    for row_csv, row_json in zip(csv_rows, json_rows, strict=True):
        kode = row_csv["kode_bps"]
        assert row_json["kode_bps"] == kode
        mod = by_kode[kode]
        assert mod["kode_kemendagri"] == row_csv["kode_kemendagri"] == row_json["kode_kemendagri"]
        assert mod["provinsi"] == row_csv["provinsi"] == row_json["provinsi"]
        assert mod["pulau"] == row_csv["pulau"] == row_json["pulau"]
        assert mod["wilayah_no"] == int(row_csv["wilayah_no"]) == row_json["wilayah_no"]
        assert mod["wilayah_lampiran"] == row_csv["wilayah_lampiran"] == row_json["wilayah_lampiran"]
        assert mod["zona_het"] == row_csv["zona_het"] == row_json["zona_het"]
        assert mod["het_medium_rp_kg"] == int(row_csv["het_medium_rp_kg"]) == row_json["het_medium_rp_kg"]
        assert mod["het_premium_rp_kg"] == int(row_csv["het_premium_rp_kg"]) == row_json["het_premium_rp_kg"]
