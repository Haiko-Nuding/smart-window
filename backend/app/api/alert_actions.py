"""Read-only sensor monitoring with explicit, transactional user actions."""
from dataclasses import asdict, replace
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException
from app.config import ROOMS
from app.storage.database import connection, DB_PATH
from app.settings_models import MonitoringSettings
from app.services.monitoring import decode_state, encode
from app.services.warning_engine import next_override_end

router = APIRouter(prefix='/api/v1', tags=['Alert actions'])


def acknowledge_event(event_id, now, path=DB_PATH):
    with connection(path) as db:
        db.execute('BEGIN IMMEDIATE')
        row = db.execute('SELECT acknowledged_at,resolved_at FROM alert_events WHERE id=?', (event_id,)).fetchone()
        if row is None:
            raise HTTPException(404, 'Unknown alert')
        if row[0]:
            return {'id': event_id, 'acknowledged_at': row[0]}
        if row[1]:
            raise HTTPException(409, 'Alert already resolved')
        stamp = now.isoformat()
        db.execute('UPDATE alert_events SET acknowledged_at=? WHERE id=?', (stamp,event_id))
        return {'id': event_id, 'acknowledged_at': stamp}


def override_status(room_id, now, path=DB_PATH):
    with connection(path) as db:
        row = db.execute('SELECT created_at,suppressed_until FROM room_overrides WHERE room_id=?', (room_id,)).fetchone()
    active = bool(row and datetime.fromisoformat(row[1]) > now)
    return {'room_id': room_id, 'active': active, 'created_at': row[0] if active else None, 'suppressed_until': row[1] if active else None}


def change_override(room_id, activate, now, path=DB_PATH):
    stamp = now.isoformat()
    with connection(path) as db:
        db.execute('BEGIN IMMEDIATE')
        existing = db.execute('SELECT created_at,suppressed_until FROM room_overrides WHERE room_id=?', (room_id,)).fetchone()
        active = bool(existing and datetime.fromisoformat(existing[1]) > now)
        if activate and active:
            return {'room_id':room_id,'active':True,'created_at':existing[0],'suppressed_until':existing[1]}
        if not activate and not existing:
            return {'room_id':room_id,'active':False,'created_at':None,'suppressed_until':None}
        until = None
        if activate:
            settings = MonitoringSettings.model_validate_json(db.execute('SELECT payload FROM settings WHERE id=1').fetchone()[0])
            until = next_override_end(now, settings).isoformat()
            db.execute('INSERT INTO room_overrides VALUES (?,?,?) ON CONFLICT(room_id) DO UPDATE SET created_at=excluded.created_at,suppressed_until=excluded.suppressed_until',(room_id,stamp,until))
            db.execute("UPDATE alert_events SET resolved_at=?,resolution='night_override' WHERE room_id=? AND kind IN ('normal','critical','evening') AND resolved_at IS NULL",(stamp,room_id))
        else:
            db.execute('DELETE FROM room_overrides WHERE room_id=?',(room_id,))
        row = db.execute('SELECT payload FROM alert_states WHERE room_id=?',(room_id,)).fetchone()
        if row:
            state = decode_state(row[0])
            state = replace(state, normal_since=None, critical_since=None, suppressed=activate)
            if activate:
                state = replace(state,level='none',reminder_active=False)
            db.execute('UPDATE alert_states SET payload=? WHERE room_id=?',(encode(asdict(state)),room_id))
    return {'room_id':room_id,'active':activate,'created_at':stamp if activate else None,'suppressed_until':until}


def check_room(room_id):
    if room_id not in ROOMS:
        raise HTTPException(404, 'Unknown room')

@router.post('/alerts/{event_id}/acknowledge')
def acknowledge(event_id: str):
    return acknowledge_event(event_id, datetime.now(timezone.utc))

@router.get('/rooms/{room_id}/override')
def get_override(room_id: str):
    check_room(room_id)
    return override_status(room_id, datetime.now(timezone.utc))

@router.put('/rooms/{room_id}/override')
def put_override(room_id: str):
    check_room(room_id)
    return change_override(room_id, True, datetime.now(timezone.utc))

@router.delete('/rooms/{room_id}/override')
def delete_override(room_id: str):
    check_room(room_id)
    return change_override(room_id, False, datetime.now(timezone.utc))
