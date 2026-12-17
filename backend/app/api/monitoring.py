import json
import sqlite3
from fastapi import APIRouter, HTTPException, Query
from app.config import ROOMS
from app.storage.database import connection

router = APIRouter(prefix='/api/v1', tags=['Monitoring'])

def rows(query, params=()):
    with connection() as db:
        db.row_factory = sqlite3.Row
        return [dict(row) for row in db.execute(query, params)]

@router.get('/monitoring')
def monitoring():
    states = rows('SELECT room_id,payload FROM alert_states ORDER BY room_id')
    return {'rooms': [{'room_id': r['room_id'], **json.loads(r['payload'])} for r in states]}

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
