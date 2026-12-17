import unittest
from datetime import datetime, timedelta, timezone
from app.services.warning_engine import RoomState, Sample, evaluate, next_override_end
from app.settings_models import MonitoringSettings

START = datetime(2026, 12, 17, 12, tzinfo=timezone.utc)

class EngineTests(unittest.TestCase):
    def setUp(self):
        self.settings = MonitoringSettings()
        self.state = RoomState()
        self.events = []
    def tick(self, sec, temp=21, window='open', humidity=42, until=None):
        result = evaluate(self.state, Sample(window, temp, humidity), self.settings,
                          START + timedelta(seconds=sec), until)
        self.state = result.state
        self.events.extend((e.action, e.kind, e.reason) for e in result.events)
        return result
    def run_for(self, start, end, **kw):
        for sec in range(start, end+1, 5): self.tick(sec, **kw)
    def test_normal_boundary_dedup(self):
        self.run_for(0, 295)
        self.assertEqual(self.events, [])
        self.run_for(300, 600)
        self.assertEqual(self.events, [('raise','normal','threshold_elapsed')])
    def test_critical_direct(self):
        self.run_for(0, 600, temp=18)
        self.assertEqual(self.events, [('raise','critical','threshold_elapsed')])
    def test_escalation(self):
        self.run_for(0, 300)
        self.run_for(305, 365, temp=18)
        self.assertEqual(self.events[-2:], [('resolve','normal','escalated'), ('raise','critical','threshold_elapsed')])
        self.run_for(370, 700)
        self.assertEqual(self.state.level, 'critical')
        self.assertEqual(len(self.events), 3)
    def test_hysteresis(self):
        self.run_for(0, 300)
        self.tick(305, temp=22.4)
        self.assertEqual(self.state.level, 'normal')
        self.tick(310, temp=22.5)
        self.assertEqual(self.events[-1], ('resolve','normal','temperature_recovered'))
    def test_timer_interruption(self):
        self.run_for(0, 290)
        self.tick(295, temp=22)
        self.run_for(300, 595)
        self.assertEqual(self.events, [])
        self.tick(600)
        self.assertEqual(self.state.level, 'normal')
    def test_close_and_history(self):
        self.tick(0, window='closed')
        self.run_for(5, 305)
        self.tick(310, window='closed')
        self.assertEqual(self.state.last_opened_at, START+timedelta(seconds=5))
        self.assertEqual(self.state.last_open_duration, 305)
        self.assertEqual(self.state.level, 'none')
        self.tick(315)
        self.assertEqual(self.state.normal_since, START+timedelta(seconds=315))
    def test_initial_open_unknown(self):
        self.tick(0)
        self.assertIsNone(self.state.opened_at)
        self.assertTrue(self.state.timing_uncertain)
    def test_gap(self):
        self.tick(0, window='closed')
        self.run_for(5, 100)
        self.tick(400)
        self.assertEqual(self.events, [])
        self.assertTrue(self.state.timing_uncertain)
    def test_unknown_resets_pending(self):
        self.run_for(0, 290)
        self.tick(295, window='unknown')
        self.tick(300)
        self.assertEqual(self.events, [])
    def test_outage_under_override(self):
        until = START+timedelta(hours=1)
        self.run_for(0, 120, temp=None, until=until)
        self.assertEqual(self.events, [('raise','outage','sensor_unavailable')])
        self.tick(125, until=until)
        self.assertEqual(self.events[-1], ('resolve','outage','sensor_recovered'))
    def test_override_expiry_and_reset(self):
        self.run_for(0, 300)
        until = START+timedelta(seconds=400)
        self.run_for(305, 395, until=until)
        self.assertEqual(self.events[-1], ('resolve','normal','night_override'))
        self.run_for(400, 695, until=until)
        self.assertEqual(self.state.level, 'none')
        self.tick(700, until=until)
        self.assertEqual(self.state.level, 'normal')
    def test_evening_once(self):
        self.run_for(28800, 28855, temp=24)
        self.assertEqual(self.events, [('raise','evening','scheduled_reminder')])
        self.tick(28855, window='closed')
        self.tick(28855, temp=24)
        self.assertEqual(len(self.events), 2)
    def test_settings_change(self):
        self.run_for(0, 300)
        self.settings = MonitoringSettings(normal_temperature_c=23)
        self.tick(305)
        self.assertEqual(self.events[-1], ('resolve','normal','settings_changed'))
    def test_room_independence(self):
        self.run_for(0, 300)
        other = evaluate(RoomState(), Sample('closed', 18, 42), self.settings, START)
        self.assertEqual(other.state.level, 'none')
        self.assertEqual(self.state.level, 'normal')
    def test_override_end(self):
        now = datetime(2026,12,17,21,tzinfo=timezone.utc)
        self.assertEqual(next_override_end(now,self.settings), datetime(2026,12,18,6,tzinfo=timezone.utc))
    def test_disabled(self):
        self.run_for(0,300)
        self.settings = MonitoringSettings(enabled=False)
        self.tick(305)
        self.assertEqual(self.state.level,'none')
        self.assertEqual(self.events[-1][0],'resolve')

if __name__ == '__main__': unittest.main()
