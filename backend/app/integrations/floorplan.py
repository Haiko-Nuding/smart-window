"""Read-only client for the installed Floorplan 3D v0.13.0 integration."""
import asyncio
import json
from urllib.parse import urlsplit, urlunsplit

from websockets.asyncio.client import connect
from websockets.exceptions import WebSocketException

from app.config import HA_BASE_URL, HA_TOKEN, ROOMS
from app.integrations.homeassistant import HomeAssistantError

PLAN_KEYS = ('settings', 'floors', 'rooms', 'openings', 'items', 'furniture')


def normalize_plan(result: dict) -> dict:
    """The get command returns a flat exchange object, not the storage wrapper."""
    if not isinstance(result, dict) or result.get('version') != 1:
        raise HomeAssistantError('Unsupported Floorplan 3D schema.')
    if not isinstance(result.get('revision'), int) or not isinstance(result.get('settings'), dict):
        raise HomeAssistantError('Invalid Floorplan 3D response.')
    if any(not isinstance(result.get(key), list) for key in PLAN_KEYS[1:]):
        raise HomeAssistantError('Invalid Floorplan 3D collections.')
    # v0.5 has one implicit level. Fail visibly instead of overlapping future floors.
    if result['floors']:
        raise HomeAssistantError('Multiple/explicit floors are not supported by this prototype.')
    plan = {key: result[key] for key in PLAN_KEYS}
    # This viewer is read-only and only supports the project's six sensor entities.
    bindings = {room: {k: cfg[k] for k in ('window', 'temperature', 'humidity')}
                for room, cfg in ROOMS.items()}
    return {'version': 1, 'revision': result['revision'], 'plan': plan, 'bindings': bindings}


async def get_floorplan() -> dict:
    if not HA_TOKEN:
        raise HomeAssistantError('Home Assistant token is not configured.')
    base = urlsplit(HA_BASE_URL)
    if base.scheme not in ('http', 'https') or not base.hostname:
        raise HomeAssistantError('Invalid Home Assistant base URL.')
    uri = urlunsplit(('wss' if base.scheme == 'https' else 'ws', base.netloc,
                      base.path.rstrip('/') + '/api/websocket', '', ''))
    try:
        async with asyncio.timeout(12):
            async with connect(uri, open_timeout=5, close_timeout=2,
                               max_size=4 * 1024 * 1024, proxy=None) as ws:
                hello = json.loads(await ws.recv())
                if hello.get('type') != 'auth_required':
                    raise HomeAssistantError('Unexpected Home Assistant handshake.')
                await ws.send(json.dumps({'type': 'auth', 'access_token': HA_TOKEN}))
                auth = json.loads(await ws.recv())
                if auth.get('type') != 'auth_ok':
                    raise HomeAssistantError('Home Assistant WebSocket authentication failed.')
                await ws.send(json.dumps({'id': 1, 'type': 'floorplan_3d/get'}))
                reply = json.loads(await ws.recv())
                if reply.get('type') != 'result' or reply.get('id') != 1 or not reply.get('success'):
                    raise HomeAssistantError('Floorplan 3D get command failed.')
                return normalize_plan(reply.get('result'))
    except (OSError, TimeoutError, WebSocketException, ValueError, AttributeError, TypeError) as exc:
        raise HomeAssistantError('Floorplan 3D could not be retrieved from Home Assistant.') from exc
