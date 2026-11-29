"""Tes endpoint publik GET /het, GET /het/check, dan unit helper layer zona HET."""
from __future__ import annotations

from types import SimpleNamespace

import pytest
from app.core.cache import cache
from app.main import app
from app.services.map_layers import _layer_zona_het
from fastapi.testclient import TestClient


@pytest.fixture
def het_client():
    cache.clear_all()
    with TestClient(app) as c:
        yield c
    cache.clear_all()


def test_list_het_mengembalikan_38_provinsi(het_client):
    r = het_client.get("/api/v1/het")
    assert r.status_code == 200
    body = r.json()
    assert body["total"] == 38
    assert body["satuan"] == "Rp/kg"
    assert "299 Tahun 2025" in body["sumber"]["dokumen"]

    by_kode = {item["kode_bps"]: item for item in body["items"]}
    assert by_kode["73"]["zona_het"] == "I"
    assert by_kode["73"]["het_medium_rp_kg"] == 13500
    assert by_kode["73"]["het_premium_rp_kg"] == 14900
    assert by_kode["53"]["zona_het"] == "II"
    assert by_kode["94"]["zona_het"] == "III"


def test_check_het_tiga_status_dan_error(het_client):
    bawah = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "73", "jenis": "medium", "harga": 13000},
    )
    assert bawah.status_code == 200
    assert bawah.json()["status_harga"] == "di_bawah_het"
    assert bawah.json()["selisih_rp"] == -500
    assert bawah.json()["selisih_persen"] == -3.7

    pas = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "53", "jenis": "premium", "harga": 15400},
    )
    assert pas.status_code == 200
    assert pas.json()["status_harga"] == "sesuai_het"
    assert pas.json()["selisih_rp"] == 0

    atas = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "94", "jenis": "premium", "harga": 16600},
    )
    assert atas.status_code == 200
    assert atas.json()["status_harga"] == "di_atas_het"
    assert atas.json()["selisih_rp"] == 800
    assert atas.json()["selisih_persen"] == 5.1

    not_found = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "99", "jenis": "medium", "harga": 14000},
    )
    assert not_found.status_code == 404
    assert not_found.json()["error"]["code"] == "NOT_FOUND"

    bad_harga = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "31", "jenis": "medium", "harga": 500},
    )
    assert bad_harga.status_code == 400
    assert bad_harga.json()["error"]["code"] == "INVALID_PARAMS"

    bad_jenis = het_client.get(
        "/api/v1/het/check",
        params={"kode_bps": "31", "jenis": "sphp", "harga": 12500},
    )
    assert bad_jenis.status_code == 400
    assert bad_jenis.json()["error"]["code"] == "INVALID_PARAMS"


def test_helper_layer_zona_het_tanpa_db():
    baris = [
        (SimpleNamespace(kode_bps="32"), None),
        (SimpleNamespace(kode_bps="73"), None),
        (SimpleNamespace(kode_bps="61"), None),
        (SimpleNamespace(kode_bps="94"), None),
    ]
    hasil = _layer_zona_het(baris)
    assert hasil["satuan"] == "zona"
    assert hasil["values"] == {"32": "I", "73": "I", "61": "II", "94": "III"}
    assert [c["key"] for c in hasil["classes"]] == ["I", "II", "III"]
    assert [c["color_token"] for c in hasil["classes"]] == ["--zona-1", "--zona-2", "--zona-3"]
