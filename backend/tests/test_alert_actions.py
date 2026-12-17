import tempfile
import unittest
from pathlib import Path
from datetime import datetime, timedelta, timezone
from app.storage.database import initialize_database, connection
from app.services.monitoring import persist_samples
from app.services.warning_engine import Sample
from app.api.alert_actions import acknowledge_event, change_override, override_status
from fastapi import HTTPException

class AlertActionsTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory(); self.addCleanup(self.tmp.cleanup)
        self.path=Path(self.tmp.name)/'test.db'; initialize_database(self.path)
        self.now=datetime(2026,12,17,20,tzinfo=timezone.utc)
        for t in range(0,65,5):
            persist_samples({'kitchen':Sample('open',18,42),'living_room':Sample('open',18,42)},self.now+timedelta(seconds=t),self.path)
        self.now+=timedelta(seconds=65)
    def query(self, sql):
        with connection(self.path) as db: return db.execute(sql).fetchall()
    def test_acknowledge_idempotent(self):
        id=self.query("SELECT id FROM alert_events WHERE room_id='kitchen'")[0][0]
        first=acknowledge_event(id,self.now,self.path)
        self.assertEqual(first,acknowledge_event(id,self.now+timedelta(seconds=1),self.path))
        self.assertEqual(self.query('SELECT COUNT(*) FROM alert_events WHERE resolved_at IS NULL'),[(4,)])
    def test_override_room_scope(self):
        result=change_override('kitchen',True,self.now,self.path)
        self.assertEqual(result['suppressed_until'],'2026-12-18T06:00:00+00:00')
        self.assertEqual(self.query("SELECT DISTINCT room_id FROM alert_events WHERE resolved_at IS NULL"),[('living_room',)])
        self.assertEqual(result,change_override('kitchen',True,self.now+timedelta(seconds=1),self.path))
        self.assertTrue(override_status('kitchen',self.now,self.path)['active'])
    def test_outage_preserved(self):
        with connection(self.path) as db:
            db.execute("INSERT INTO alert_events(id,room_id,kind,severity,created_at) VALUES ('out','kitchen','outage','warning',?)",(self.now.isoformat(),))
        change_override('kitchen',True,self.now,self.path)
        self.assertEqual(self.query("SELECT resolved_at FROM alert_events WHERE id='out'"),[(None,)])
    def test_cancel_starts_new_timer(self):
        change_override('kitchen',True,self.now,self.path)
        change_override('kitchen',False,self.now,self.path)
        for t in range(0,60,5): persist_samples({'kitchen':Sample('open',18,42)},self.now+timedelta(seconds=t),self.path)
        self.assertEqual(self.query("SELECT COUNT(*) FROM alert_events WHERE room_id='kitchen' AND resolved_at IS NULL"),[(0,)])
        persist_samples({'kitchen':Sample('open',18,42)},self.now+timedelta(seconds=60),self.path)
        self.assertEqual(self.query("SELECT COUNT(*) FROM alert_events WHERE room_id='kitchen' AND resolved_at IS NULL"),[(1,)])
    def test_expiry(self):
        result=change_override('kitchen',True,self.now,self.path)
        self.assertFalse(override_status('kitchen',datetime.fromisoformat(result['suppressed_until']),self.path)['active'])
    def test_unknown_event(self):
        with self.assertRaises(HTTPException) as ctx: acknowledge_event('missing',self.now,self.path)
        self.assertEqual(ctx.exception.status_code,404)
