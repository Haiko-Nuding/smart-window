import json
import sqlite3
from datetime import datetime, timezone
from fastapi import APIRouter, HTTPException, Query
from app.config import ROOMS
from app.storage.database import connection

router = APIRouter(prefix='/api/v1', tags=['Monitoring'])

def rows(query, params=()):
    with connection() as db:
        db.row_factory = sqlite3.Row
        return [dict(row) for row in db.execute(query, params)]

@router.get('/monitoring')
def monitoring(include_alerts: bool = False):
    # Read all UI data from one SQLite snapshot, not three independent requests.
    with connection() as db:
        db.row_factory = sqlite3.Row
        db.execute('BEGIN')
        now = datetime.now(timezone.utc)
        states = {r['room_id']: json.loads(r['payload']) for r in db.execute('SELECT room_id,payload FROM alert_states')}
        overrides = {r['room_id']: dict(r) for r in db.execute('SELECT * FROM room_overrides')}
        settings = json.loads(db.execute('SELECT payload FROM settings WHERE id=1').fetchone()[0])
        result = []
        for room_id, config in ROOMS.items():
            state = states.get(room_id, {})
            override = overrides.get(room_id)
            until = override['suppressed_until'] if override else None
            active = bool(until and datetime.fromisoformat(until) > now)
            last = state.get('last_sample')
            fresh = bool(last and 0 <= (now-datetime.fromisoformat(last)).total_seconds() <= 15)
            count = db.execute('SELECT COUNT(*) FROM alert_events WHERE room_id=? AND resolved_at IS NULL',(room_id,)).fetchone()[0]
            result.append({'room_id':room_id, 'name':config['name'], **state, 'fresh':fresh, 'override_active':active, 'suppressed_until':until if active else None, 'active_alert_count':count})
        response = {'rooms':result,'enabled':settings['enabled'],'checked_at':now.isoformat()}
        if include_alerts:
            response['active_alerts'] = [dict(r, payload=json.loads(r['payload'])) for r in db.execute('SELECT * FROM alert_events WHERE resolved_at IS NULL ORDER BY created_at DESC')]
            response['alert_history'] = [dict(r, payload=json.loads(r['payload'])) for r in db.execute('SELECT * FROM alert_events ORDER BY created_at DESC, rowid DESC LIMIT 100')]
    return response

@router.get('/alerts')
def alerts(limit: int = Query(100, ge=1, le=500)):
    return [dict(r, payload=json.loads(r['payload'])) for r in rows('SELECT * FROM alert_events ORDER BY created_at DESC, rowid DESC LIMIT ?', (limit,))]

@router.get('/alerts/active')
def active_alerts():
    return [dict(r, payload=json.loads(r['payload'])) for r in rows('SELECT * FROM alert_events WHERE resolved_at IS NULL ORDER BY created_at DESC')]

@router.get('/rooms/{room_id}/history')
def history(room_id: str, limit: int = Query(100, ge=1, le=500)):
    if room_id not in ROOMS:
        raise HTTPException(404, 'Unknown room')
    return rows('SELECT * FROM window_history WHERE room_id=? ORDER BY id DESC LIMIT ?', (room_id,limit))
