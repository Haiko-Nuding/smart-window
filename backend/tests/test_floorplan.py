import asyncio
import json
import unittest
from unittest.mock import patch
from websockets.asyncio.server import serve
from app.integrations import floorplan
from app.integrations.homeassistant import HomeAssistantError

PLAN = {'version': 1, 'revision': 2, 'settings': {}, 'floors': [], 'rooms': [], 'openings': [], 'items': [], 'furniture': []}

class FloorplanTests(unittest.IsolatedAsyncioTestCase):
    def test_exchange_schema(self):
        result = floorplan.normalize_plan(PLAN)
        self.assertEqual(result['revision'], 2)
        self.assertEqual(set(result['plan']), set(floorplan.PLAN_KEYS))
        self.assertEqual(set(result['bindings']), {'kitchen', 'living_room'})

    def test_reject_wrong_schema(self):
        with self.assertRaises(HomeAssistantError):
            floorplan.normalize_plan({**PLAN, 'version': 999})

    def test_reject_explicit_floors(self):
        with self.assertRaises(HomeAssistantError):
            floorplan.normalize_plan({**PLAN, 'floors': [{'id': 'f1'}]})

    async def test_missing_token(self):
        with patch.object(floorplan, 'HA_TOKEN', ''):
            with self.assertRaises(HomeAssistantError):
                await floorplan.get_floorplan()

    async def test_websocket_success(self):
        async def handler(ws):
            await ws.send(json.dumps({'type': 'auth_required'}))
            auth = json.loads(await ws.recv())
            self.assertEqual(auth, {'type': 'auth', 'access_token': 'test-token'})
            await ws.send(json.dumps({'type': 'auth_ok'}))
            self.assertEqual(json.loads(await ws.recv()), {'id': 1, 'type': 'floorplan_3d/get'})
            await ws.send(json.dumps({'id': 1, 'type': 'result', 'success': True, 'result': PLAN}))
        async with serve(handler, '127.0.0.1', 0) as server:
            port = server.sockets[0].getsockname()[1]
            with patch.object(floorplan, 'HA_BASE_URL', f'http://127.0.0.1:{port}'), patch.object(floorplan, 'HA_TOKEN', 'test-token'):
                result = await floorplan.get_floorplan()
                self.assertEqual(result['revision'], 2)

    async def test_websocket_auth_failure(self):
        async def handler(ws):
            await ws.send(json.dumps({'type': 'auth_required'}))
            await ws.recv()
            await ws.send(json.dumps({'type': 'auth_invalid'}))
        async with serve(handler, '127.0.0.1', 0) as server:
            port = server.sockets[0].getsockname()[1]
            with patch.object(floorplan, 'HA_BASE_URL', f'http://127.0.0.1:{port}'), patch.object(floorplan, 'HA_TOKEN', 'test-token'):
                with self.assertRaisesRegex(HomeAssistantError, 'authentication failed'):
                    await floorplan.get_floorplan()
