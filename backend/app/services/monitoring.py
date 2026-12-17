"""Single-worker monitoring loop and atomic persistence of engine results."""
import asyncio
import json
import logging
from dataclasses import asdict, replace
from datetime import datetime, timezone
from uuid import uuid4
from app.settings_models import MonitoringSettings
from app.storage.database import connection, DB_PATH
from app.services.warning_engine import RoomState, Sample, evaluate

log = logging.getLogger(__name__)
INTERVAL = 5
DATES = {'last_sample', 'opened_at', 'last_opened_at', 'last_closed_at', 'normal_since', 'critical_since', 'outage_since'}

def encode(value):
    return json.dumps(value, default=lambda v: v.isoformat() if isinstance(v, datetime) else str(v))

def decode_state(payload):
    data = json.loads(payload)
    for key in DATES:
        if data.get(key):
            data[key] = datetime.fromisoformat(data[key])
    if data.get('rule_signature') is not None:
        data['rule_signature'] = tuple(data['rule_signature'])
    return RoomState(**data)

def persist_samples(samples, now, path=DB_PATH, restart=False):
    """One transaction for all rooms, history and events; no network I/O here."""
    stamp = now.isoformat()
    with connection(path) as db:
        db.execute('BEGIN IMMEDIATE')
        settings = MonitoringSettings.model_validate_json(db.execute('SELECT payload FROM settings WHERE id=1').fetchone()[0])
        for room_id, sample in samples.items():
            row = db.execute('SELECT payload FROM alert_states WHERE room_id=?', (room_id,)).fetchone()
            previous = decode_state(row[0]) if row else RoomState()
            if restart or (previous.last_sample and now < previous.last_sample):
                previous = replace(previous, last_sample=None, last_window='unknown', opened_at=None, timing_uncertain=True, normal_since=None, critical_since=None, outage_since=None)
            override = db.execute('SELECT suppressed_until FROM room_overrides WHERE room_id=?', (room_id,)).fetchone()
            until = datetime.fromisoformat(override[0]) if override else None
            result = evaluate(previous, sample, settings, now, until)
            state = result.state
            history = db.execute('SELECT id, opened_at, timing_uncertain FROM window_history WHERE room_id=? AND closed_at IS NULL', (room_id,)).fetchone()
            if history and (state.timing_uncertain or restart or previous.last_window == 'unknown'):
                db.execute('UPDATE window_history SET timing_uncertain=1 WHERE id=?', (history[0],))
            if sample.window == 'open' and not history:
                db.execute('INSERT INTO window_history(room_id, opened_at, observed_at, timing_uncertain) VALUES (?,?,?,?)', (room_id, state.opened_at.isoformat() if state.opened_at else None, stamp, int(state.timing_uncertain)))
            elif sample.window == 'closed' and history:
                uncertain = bool(history[2] or restart or previous.last_window != 'open' or state.last_open_duration is None)
                db.execute('UPDATE window_history SET closed_at=?, duration_seconds=?, timing_uncertain=? WHERE id=?', (stamp, None if uncertain else state.last_open_duration, int(uncertain), history[0]))
            for event in result.events:
                if event.action == 'raise':
                    severity = {'normal':'warning','critical':'critical','outage':'warning','evening':'info'}[event.kind]
                    db.execute('INSERT INTO alert_events(id,room_id,kind,severity,created_at,payload) VALUES (?,?,?,?,?,?)', (str(uuid4()),room_id,event.kind,severity,event.at.isoformat(),encode({'reason':event.reason, **asdict(sample)})))
                else:
                    db.execute('UPDATE alert_events SET resolved_at=?, resolution=? WHERE room_id=? AND kind=? AND resolved_at IS NULL', (event.at.isoformat(),event.reason,room_id,event.kind))
            db.execute('INSERT INTO alert_states(room_id,payload) VALUES (?,?) ON CONFLICT(room_id) DO UPDATE SET payload=excluded.payload', (room_id,encode(asdict(state))))

async def run_monitoring():
    from app.config import ROOMS
    from app.integrations.homeassistant import get_system_status, HomeAssistantError
    first = True
    while True:
        started = asyncio.get_running_loop().time()
        try:
            samples = {room_id: Sample('unknown', None, None) for room_id in ROOMS}
            try:
                status = await get_system_status()
                for room in status.rooms:
                    if room.id in samples:
                        samples[room.id] = Sample(room.window, room.temperature_c, room.humidity_percent)
            except HomeAssistantError:
                log.warning('Home Assistant unavailable during monitoring')
            persist_samples(samples, datetime.now(timezone.utc), restart=first)
            first = False
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception('Monitoring cycle failed')
        await asyncio.sleep(max(0, INTERVAL - (asyncio.get_running_loop().time()-started)))
