import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from datetime import datetime, timezone
from app.settings_models import MonitoringSettings

DB_PATH = Path(os.getenv('SMART_WINDOW_DB', '/app/data/smart-window.db'))

SCHEMA = '''
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS window_history (
    id INTEGER PRIMARY KEY,
    room_id TEXT NOT NULL,
    opened_at TEXT,
    closed_at TEXT,
    observed_at TEXT NOT NULL,
    duration_seconds REAL CHECK (duration_seconds >= 0),
    timing_uncertain INTEGER NOT NULL DEFAULT 0 CHECK (timing_uncertain IN (0,1))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_period_per_room
    ON window_history(room_id) WHERE closed_at IS NULL;
CREATE TABLE IF NOT EXISTS alert_states (
    room_id TEXT PRIMARY KEY,
    payload TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS alert_events (
    id TEXT PRIMARY KEY,
    room_id TEXT,
    kind TEXT NOT NULL,
    severity TEXT NOT NULL,
    created_at TEXT NOT NULL,
    acknowledged_at TEXT,
    resolved_at TEXT,
    resolution TEXT,
    payload TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS room_overrides (
    room_id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    suppressed_until TEXT NOT NULL
);
'''


@contextmanager
def connection(path: Path = DB_PATH):
    db = sqlite3.connect(path, timeout=5)
    try:
        db.execute('PRAGMA foreign_keys = ON')
        with db:
            yield db
    finally:
        db.close()


def initialize_database(path: Path = DB_PATH):
    path.parent.mkdir(parents=True, exist_ok=True)
    with connection(path) as db:
        version = db.execute('PRAGMA user_version').fetchone()[0]
        if version not in (0, 1):
            raise RuntimeError(f'Unsupported database schema: {version}')
        db.execute('PRAGMA journal_mode = WAL')
        db.executescript(SCHEMA)
        db.execute('INSERT OR IGNORE INTO settings VALUES (1, ?, ?)',
                   (MonitoringSettings().model_dump_json(), datetime.now(timezone.utc).isoformat()))
        db.execute('PRAGMA user_version = 1')


def read_settings(path: Path = DB_PATH) -> MonitoringSettings:
    with connection(path) as db:
        row = db.execute('SELECT payload FROM settings WHERE id = 1').fetchone()
    if row is None:
        raise RuntimeError('Settings missing; database not initialized')
    return MonitoringSettings.model_validate_json(row[0])


def save_settings(settings: MonitoringSettings, path: Path = DB_PATH) -> MonitoringSettings:
    with connection(path) as db:
        db.execute('UPDATE settings SET payload = ?, updated_at = ? WHERE id = 1',
                   (settings.model_dump_json(), datetime.now(timezone.utc).isoformat()))
    return settings
