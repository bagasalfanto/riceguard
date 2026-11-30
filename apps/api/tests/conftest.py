"""Fixture tes API. Fixture DB/client melewati tes bila DATABASE_URL belum diisi."""
from __future__ import annotations

import os
import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from sqlalchemy import text


@pytest.fixture(scope="session")
def engine():
    from app.core.config import get_settings
    from app.db.session import get_engine

    if not (os.getenv("DATABASE_URL", "") or get_settings().database_url):
        pytest.skip("DATABASE_URL belum diisi")
    return get_engine()


@pytest.fixture(scope="session")
def _skema_ada(engine):
    """Tes DB hanya jalan kalau migrasi sudah diterapkan."""
    from sqlalchemy import inspect

    tabel = set(inspect(engine).get_table_names())
    wajib = {"provinces", "dataset_versions", "province_stats", "distribution_recommendations"}
    if not wajib <= tabel:
        pytest.skip("skema belum dimigrasi (jalankan supabase/migrations/0001_init.sql)")


@pytest.fixture(scope="session")
def _ada_versi_published(engine, _skema_ada):
    """Pastikan ada versi 2025 published supaya endpoint publik bisa diuji."""
    from app.db.models import DatasetVersion
    from app.services.seed import seed
    from sqlalchemy import select
    from sqlalchemy.orm import Session

    with Session(engine) as db:
        ada = db.scalars(
            select(DatasetVersion).where(DatasetVersion.status == "published")
        ).first()
        if ada is None:
            seed(db)


@pytest.fixture
def db(engine, _ada_versi_published):
    """Sesi yang selalu di-rollback: commit di dalam tes tidak mengotori database."""
    from sqlalchemy.orm import Session

    with engine.connect() as koneksi:
        trans = koneksi.begin()
        sesi = Session(bind=koneksi, join_transaction_mode="create_savepoint", expire_on_commit=False)
        try:
            yield sesi
        finally:
            sesi.close()
            trans.rollback()


@pytest.fixture
def client(db):
    from app.core.cache import cache
    from app.db.session import get_db
    from app.main import app
    from fastapi.testclient import TestClient

    # Cache respons bersifat proses-wide: tanpa dibersihkan, tes yang mengubah DB
    # akan membaca hasil tes sebelumnya.
    cache.clear_all()
    app.dependency_overrides[get_db] = lambda: db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    cache.clear_all()


@pytest.fixture
def admin_auth(db, monkeypatch):
    """Buat admin uji di transaksi rollback beserta header Bearer JWT ter-mock."""
    from app.core.config import Settings
    from app.db.models import Admin

    def _buat(
        *,
        nama: str = "Admin Uji",
        email: str | None = None,
        secret: str = "rahasia-jwt-admin-uji-minimal-32chr",
    ) -> tuple[dict[str, str], uuid.UUID]:
        uid = uuid.uuid4()
        db.execute(text("INSERT INTO auth.users (id) VALUES (:uid) ON CONFLICT DO NOTHING"), {"uid": uid})
        db.add(Admin(user_id=uid, nama=nama))
        db.flush()

        monkeypatch.setattr(
            "app.core.security.get_settings",
            lambda: Settings(
                database_url="postgresql://x",
                supabase_url="https://contoh.supabase.co",
                supabase_jwt_secret=secret,
            ),
        )
        payload: dict[str, object] = {
            "sub": str(uid),
            "aud": "authenticated",
            "iss": "https://contoh.supabase.co/auth/v1",
            "exp": int((datetime.now(UTC) + timedelta(hours=1)).timestamp()),
        }
        if email is not None:
            payload["email"] = email
        tok = jwt.encode(payload, secret, algorithm="HS256")
        return {"Authorization": f"Bearer {tok}"}, uid

    return _buat
