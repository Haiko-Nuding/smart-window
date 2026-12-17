import tempfile
import unittest
from pathlib import Path
from datetime import datetime, timezone
from unittest.mock import patch
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.storage.database import initialize_database, connection
from app.api.monitoring import router

class SnapshotTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(); self.addCleanup(tmp.cleanup)
        self.path = Path(tmp.name)/'test.db'; initialize_database(self.path)
        app = FastAPI(); app.include_router(router); self.client = TestClient(app)
        mock = patch('app.api.monitoring.connection', side_effect=lambda: connection(self.path)); mock.start(); self.addCleanup(mock.stop)
        self.now = datetime.now(timezone.utc).isoformat()
        with connection(self.path) as db:
            db.execute("INSERT INTO alert_events(id,room_id,kind,severity,created_at) VALUES ('active','kitchen','normal','warning',?)", (self.now,))
            db.execute("INSERT INTO alert_events(id,room_id,kind,severity,created_at,resolved_at,resolution) VALUES ('old','living_room','critical','critical',?,?,'settings_changed')", (self.now,self.now))
    def test_snapshot_consistency(self):
        r = self.client.get('/api/v1/monitoring?include_alerts=true'); self.assertEqual(r.status_code,200); s=r.json()
        self.assertEqual([a['id'] for a in s['active_alerts']], ['active'])
        self.assertEqual(sum(r['active_alert_count'] for r in s['rooms']), len(s['active_alerts']))
        self.assertEqual(next(a for a in s['alert_history'] if a['id']=='old')['resolution'],'settings_changed')
    def test_original_contract(self):
        s=self.client.get('/api/v1/monitoring').json(); self.assertNotIn('active_alerts',s); self.assertNotIn('alert_history',s)
    def test_resolution_next_snapshot(self):
        with connection(self.path) as db:
            db.execute("UPDATE alert_events SET resolved_at=?,resolution='settings_changed' WHERE id='active'", (self.now,))
        s=self.client.get('/api/v1/monitoring?include_alerts=true').json()
        self.assertEqual(s['active_alerts'],[]); self.assertEqual(sum(r['active_alert_count'] for r in s['rooms']),0)
        self.assertEqual(len(s['alert_history']),2)
