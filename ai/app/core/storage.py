
import json
import sqlite3
from contextlib import contextmanager

from app.core.config import settings


@contextmanager
def get_connection():
    connection = sqlite3.connect(settings.SQLITE_PATH, timeout=30)
    connection.row_factory = sqlite3.Row

    try:
        connection.execute("PRAGMA journal_mode=WAL")
        connection.execute("PRAGMA foreign_keys=ON")
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def initialize_storage():
    with get_connection() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS assets (
                asset_id TEXT PRIMARY KEY,
                asset_type TEXT NOT NULL,
                title TEXT,
                total_units INTEGER NOT NULL DEFAULT 0,
                unit_label TEXT NOT NULL,
                summary TEXT,
                metadata TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS asset_units (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                asset_id TEXT NOT NULL,
                unit_index INTEGER NOT NULL,
                start_value REAL NOT NULL,
                end_value REAL NOT NULL,
                content TEXT NOT NULL,
                notes TEXT,
                FOREIGN KEY(asset_id)
                    REFERENCES assets(asset_id)
                    ON DELETE CASCADE,
                UNIQUE(asset_id, unit_index)
            );

            CREATE INDEX IF NOT EXISTS idx_asset_units
            ON asset_units(asset_id, unit_index);
        """)


def save_asset(
    asset_id: str,
    asset_type: str,
    title: str,
    total_units: int,
    unit_label: str,
    summary: str,
    metadata: dict,
):
    with get_connection() as db:
        db.execute("""
            INSERT INTO assets (
                asset_id, asset_type, title, total_units,
                unit_label, summary, metadata
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(asset_id) DO UPDATE SET
                asset_type=excluded.asset_type,
                title=excluded.title,
                total_units=excluded.total_units,
                unit_label=excluded.unit_label,
                summary=excluded.summary,
                metadata=excluded.metadata
        """, (
            asset_id,
            asset_type,
            title,
            total_units,
            unit_label,
            summary,
            json.dumps(metadata),
        ))


def save_units(asset_id: str, units: list[dict]):
    with get_connection() as db:
        db.executemany("""
            INSERT INTO asset_units (
                asset_id, unit_index, start_value,
                end_value, content, notes
            )
            VALUES (?, ?, ?, ?, ?, ?)
            ON CONFLICT(asset_id, unit_index) DO UPDATE SET
                start_value=excluded.start_value,
                end_value=excluded.end_value,
                content=excluded.content,
                notes=excluded.notes
        """, [
            (
                asset_id,
                unit["unit_index"],
                unit["start_value"],
                unit["end_value"],
                unit["content"],
                unit.get("notes"),
            )
            for unit in units
        ])


def get_asset(asset_id: str):
    with get_connection() as db:
        row = db.execute(
            "SELECT * FROM assets WHERE asset_id = ?",
            (asset_id,),
        ).fetchone()

    if not row:
        return None

    result = dict(row)
    result["metadata"] = json.loads(result["metadata"] or "{}")

    return result


def get_units(
    asset_id: str,
    start_index: int,
    limit: int,
):
    with get_connection() as db:
        rows = db.execute("""
            SELECT *
            FROM asset_units
            WHERE asset_id = ?
              AND unit_index >= ?
            ORDER BY unit_index ASC
            LIMIT ?
        """, (asset_id, start_index, limit)).fetchall()

    return [dict(row) for row in rows]


def save_unit_notes(asset_id: str, unit_index: int, notes: str):
    with get_connection() as db:
        result = db.execute("""
            UPDATE asset_units
            SET notes = ?
            WHERE asset_id = ?
              AND unit_index = ?
        """, (notes, asset_id, unit_index))

        if result.rowcount == 0:
            raise ValueError("Requested content unit does not exist.")


def delete_asset(asset_id: str):
    with get_connection() as db:
        db.execute(
            "DELETE FROM assets WHERE asset_id = ?",
            (asset_id,),
        )
