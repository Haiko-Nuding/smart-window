import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import ValidationError
from app.settings_models import MonitoringSettings
from app.storage.database import initialize_database, read_settings, save_settings
from app.api.settings import router


class SettingsTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'test.db'
        initialize_database(self.path)

    def test_defaults(self):
        self.assertEqual(read_settings(self.path), MonitoringSettings())

    def test_restart_preserves_settings(self):
        value = MonitoringSettings(normal_temperature_c=23)
        save_settings(value, self.path)
        initialize_database(self.path)
        self.assertEqual(read_settings(self.path), value)

    def test_tables(self):
        with sqlite3.connect(self.path) as db:
            names = {row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        self.assertEqual(names, {'settings','window_history','alert_states','alert_events','room_overrides'})

    def test_invalid_threshold(self):
        with self.assertRaises(ValidationError):
            MonitoringSettings(critical_temperature_c=22)

    def test_invalid_delay(self):
        with self.assertRaises(ValidationError):
            MonitoringSettings(critical_delay_seconds=301)

    def test_invalid_time(self):
        with self.assertRaises(ValidationError):
            MonitoringSettings(reminder_time='25:00')

    def test_api_roundtrip_and_invalid_update(self):
        app = FastAPI()
        app.include_router(router)
        with patch('app.api.settings.read_settings', side_effect=lambda: read_settings(self.path)), patch('app.api.settings.save_settings', side_effect=lambda s: save_settings(s, self.path)), TestClient(app) as client:
            data = client.get('/api/v1/settings').json()
            data['normal_temperature_c'] = 23
            self.assertEqual(client.put('/api/v1/settings', json=data).status_code, 200)
            data['critical_temperature_c'] = 24
            self.assertEqual(client.put('/api/v1/settings', json=data).status_code, 422)
            self.assertEqual(client.get('/api/v1/settings').json()['normal_temperature_c'], 23)
