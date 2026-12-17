import tempfile
import unittest
from pathlib import Path
from datetime import datetime, timedelta, timezone
from app.storage.database import initialize_database, connection
from app.services.monitoring import persist_samples, decode_state
from app.services.warning_engine import Sample

class MonitoringTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / 'test.db'
        initialize_database(self.path)
        self.start = datetime(2026, 12, 17, 12, tzinfo=timezone.utc)
    def tick(self, seconds, window='open', temp=18, restart=False):
        persist_samples({'kitchen': Sample(window,temp,42)}, self.start+timedelta(seconds=seconds), self.path, restart)
    def query(self, sql):
        with connection(self.path) as db:
            return db.execute(sql).fetchall()
    def test_critical_and_dedup(self):
        for t in range(0, 100, 5): self.tick(t)
        self.assertEqual(self.query('SELECT kind FROM alert_events'), [('critical',)])
        self.tick(100,'closed')
        self.assertEqual(self.query('SELECT resolution FROM alert_events'), [('window_closed',)])
    def test_history(self):
        self.tick(0,'closed'); self.tick(5); self.tick(10); self.tick(15,'closed')
        self.assertEqual(self.query('SELECT duration_seconds,timing_uncertain FROM window_history'), [(10,0)])
        state=decode_state(self.query('SELECT payload FROM alert_states')[0][0])
        self.assertEqual(state.last_opened_at,self.start+timedelta(seconds=5))
    def test_initial_open_unknown(self):
        self.tick(0); self.tick(5,'closed')
        self.assertEqual(self.query('SELECT opened_at,duration_seconds,timing_uncertain FROM window_history'),[(None,None,1)])
    def test_restart_preserves_warning(self):
        for t in range(0,65,5): self.tick(t)
        self.tick(65,restart=True)
        self.assertEqual(self.query('SELECT kind FROM alert_events'),[('critical',)])
        self.assertEqual(self.query('SELECT timing_uncertain FROM window_history'),[(1,)])
    def test_outage(self):
        for t in range(0,125,5): self.tick(t,'unknown',None)
        self.assertEqual(self.query('SELECT kind FROM alert_events'),[('outage',)])
        self.tick(125,'closed',23)
        self.assertEqual(self.query('SELECT resolution FROM alert_events'),[('sensor_recovered',)])
    def test_override(self):
        with connection(self.path) as db:
            db.execute('INSERT INTO room_overrides VALUES (?,?,?)',('kitchen',self.start.isoformat(),(self.start+timedelta(seconds=100)).isoformat()))
        for t in range(0,100,5): self.tick(t)
        self.assertEqual(self.query('SELECT kind FROM alert_events'),[])
        for t in range(100,165,5): self.tick(t)
        self.assertEqual(self.query('SELECT kind FROM alert_events'),[('critical',)])
    def test_atomic_rollback(self):
        with self.assertRaises(ValueError):
            persist_samples({'kitchen': Sample('open',18,42),'living_room': Sample('bad',18,42)},self.start,self.path)
        self.assertEqual(self.query('SELECT * FROM alert_states'),[])
        self.assertEqual(self.query('SELECT * FROM window_history'),[])
