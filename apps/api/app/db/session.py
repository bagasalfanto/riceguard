"""Sesi database. Engine dibuat malas supaya /health tetap jalan tanpa DATABASE_URL."""
from __future__ import annotations

from collections.abc import Iterator
from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings


@lru_cache
def get_engine():
    url = get_settings().database_url
    if not url:
        raise RuntimeError("DATABASE_URL belum diisi (apps/api/.env)")
    # Pooler Supabase mode sesi hanya mengizinkan 15 klien total; tiap instance serverless
    # harus kecil agar tidak memicu EMAXCONNSESSION (500). Request lebih banyak mengantre.
    kwargs: dict = {
        "pool_pre_ping": True,
        "pool_size": 2,
        "max_overflow": 1,
        "pool_timeout": 20,
        "pool_recycle": 240,
    }
    # Pooler mode transaksi (port 6543) tidak mendukung prepared statement server-side.
    if ":6543/" in url:
        kwargs["connect_args"] = {"prepare_threshold": None}
    return create_engine(url, future=True, **kwargs)


@lru_cache
def get_sessionmaker() -> sessionmaker[Session]:
    return sessionmaker(bind=get_engine(), expire_on_commit=False, future=True)


def get_db() -> Iterator[Session]:
    with get_sessionmaker()() as db:
        yield db
