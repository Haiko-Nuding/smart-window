import os
import time
import unittest
from unittest.mock import patch
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi import FastAPI, Depends
from fastapi.testclient import TestClient
import jwt
from app.auth.config import AuthConfig
from app.auth.cloudflare import CloudflareProvider
from app.auth.dependencies import install_auth, current_identity
from app.auth.provider import AuthenticationError, AuthenticationUnavailable

ISSUER = 'https://smart-window-test.cloudflareaccess.com'
AUD = 'test-app-audience'
ORIGIN = 'https://smartwindow.tofubox.ch'

class AuthTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.private = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        cls.other = rsa.generate_private_key(public_exponent=65537, key_size=2048)

    def setUp(self):
        self.provider = CloudflareProvider(ISSUER, AUD)
        self.provider._fetch_keys = lambda: {'key1': self.private.public_key()}
        app = FastAPI()
        install_auth(app, AuthConfig('cloudflare', frozenset({ORIGIN}), ISSUER, AUD), self.provider)
        @app.get('/api/v1/health')
        def health(): return {'status':'ok'}
        @app.get('/api/v1/private')
        def private(identity=Depends(current_identity)): return {'subject':identity.subject, 'email':identity.email}
        @app.put('/api/v1/private')
        def write(): return {'saved':True}
        self.client = TestClient(app)

    def token(self, changes=None, remove=(), key=None, kid='key1', algorithm='RS256'):
        now = int(time.time())
        claims = {'iss':ISSUER,'aud':[AUD],'iat':now-10,'exp':now+300,'sub':'user-id','type':'app','email':'user@example.test'}
        claims.update(changes or {})
        for name in remove: claims.pop(name)
        return jwt.encode(claims, key or self.private, algorithm=algorithm, headers={'kid':kid})

    def headers(self, token=None, origin=None):
        headers = {'Cf-Access-Jwt-Assertion': token or self.token()}
        if origin is not None: headers['Origin'] = origin
        return headers

    def test_missing_and_untrusted_email_header(self):
        for headers in ({}, {'Cf-Access-Authenticated-User-Email':'fake@example.test'}):
            r = self.client.get('/api/v1/private', headers=headers)
            self.assertEqual(r.status_code,401)
            self.assertEqual(r.headers['cache-control'],'no-store')

    def test_valid_signed_identity(self):
        r = self.client.get('/api/v1/private',headers=self.headers())
        self.assertEqual(r.status_code,200)
        self.assertEqual(r.json(),{'subject':'user-id','email':'user@example.test'})
        self.assertEqual(r.headers['cache-control'],'no-store')

    def test_signature_and_algorithm(self):
        for token in (self.token(key=self.other), self.token(key='a'*32,algorithm='HS256')):
            self.assertEqual(self.client.get('/api/v1/private',headers=self.headers(token)).status_code,401)

    def test_issuer_audience_expiry_and_future_iat(self):
        for claims in ({'iss':'https://attacker.example'}, {'aud':['wrong']}, {'exp':int(time.time())-1}, {'iat':int(time.time())+300}, {'nbf':int(time.time())+300}):
            with self.subTest(claims=claims):
                self.assertEqual(self.client.get('/api/v1/private', headers=self.headers(self.token(claims))).status_code,401)

    def test_required_claims_and_human_identity(self):
        for name in ('iss','aud','exp','iat','sub','type','email'):
            self.assertEqual(self.client.get('/api/v1/private',headers=self.headers(self.token(remove=(name,)))).status_code,401)
        for claims in ({'type':'org'},{'email':''},{'sub':''}):
            self.assertEqual(self.client.get('/api/v1/private',headers=self.headers(self.token(claims))).status_code,401)

    def test_csrf_origin(self):
        for origin in (None,'null','https://evil.example',ORIGIN+'.evil.example'):
            r=self.client.put('/api/v1/private',headers=self.headers(origin=origin))
            self.assertEqual(r.status_code,403)
        self.assertEqual(self.client.put('/api/v1/private',headers=self.headers(origin=ORIGIN)).status_code,200)

    def test_jwks_fetch_parsing_and_fixed_url(self):
        import json
        import httpx
        jwk = json.loads(jwt.algorithms.RSAAlgorithm.to_jwk(self.private.public_key()))
        jwk.update({'kid':'key1','alg':'RS256','use':'sig'})
        provider = CloudflareProvider(ISSUER, AUD)
        with patch('app.auth.cloudflare.httpx.Client') as factory:
            client = factory.return_value.__enter__.return_value
            client.get.return_value = httpx.Response(200, json={'keys':[jwk]}, request=httpx.Request('GET',ISSUER+'/cdn-cgi/access/certs'))
            self.assertEqual(provider.authenticate(self.token()).subject,'user-id')
            client.get.assert_called_once_with(ISSUER+'/cdn-cgi/access/certs')
            self.assertFalse(factory.call_args.kwargs['follow_redirects'])

    def test_duplicate_headers_and_malformed_token(self):
        token=self.token()
        self.assertEqual(self.client.get('/api/v1/private',headers=[('Cf-Access-Jwt-Assertion',token),('Cf-Access-Jwt-Assertion',token)]).status_code,401)
        self.assertEqual(self.client.get('/api/v1/private',headers=self.headers('not-a-jwt')).status_code,401)

    def test_health_public(self):
        self.assertEqual(self.client.get('/api/v1/health').status_code,200)
        self.assertEqual(self.client.post('/api/v1/health').status_code,401)

    def test_unknown_key_and_rotation(self):
        self.provider.authenticate(self.token())
        with self.assertRaises(AuthenticationError): self.provider.authenticate(self.token(kid='key2',key=self.other))
        self.provider._last_attempt -= 16
        self.provider._fetch_keys = lambda: {'key2':self.other.public_key()}
        self.assertEqual(self.provider.authenticate(self.token(kid='key2',key=self.other)).subject,'user-id')
        with self.assertRaises(AuthenticationError): self.provider.authenticate(self.token())

    def test_key_outage_fails_closed(self):
        self.provider.authenticate(self.token())
        self.provider._expires = 0
        self.provider._last_attempt -= 16
        def unavailable(): raise OSError('network error')
        self.provider._fetch_keys = unavailable
        for _ in range(2):
            self.assertEqual(self.client.get('/api/v1/private',headers=self.headers()).status_code,503)

    def test_config_defaults_and_invalid_config(self):
        with patch.dict(os.environ,{},clear=True):
            with self.assertRaises(ValueError): AuthConfig.from_env()
        env={'SMART_WINDOW_ALLOWED_ORIGINS':ORIGIN,'CF_ACCESS_ISSUER':ISSUER,'CF_ACCESS_AUDIENCE':AUD}
        with patch.dict(os.environ,env,clear=True):
            self.assertEqual(AuthConfig.from_env().mode,'cloudflare')
        for change in ({'CF_ACCESS_ISSUER':'https://evil.example'},{'SMART_WINDOW_ALLOWED_ORIGINS':'http://example.com'},{'SMART_WINDOW_AUTH_MODE':'off'}):
            with patch.dict(os.environ,{**env,**change},clear=True):
                with self.assertRaises(ValueError): AuthConfig.from_env()

    def test_dev_requires_explicit_loopback_config(self):
        env={'SMART_WINDOW_AUTH_MODE':'development','SMART_WINDOW_ALLOWED_ORIGINS':'http://localhost:18080'}
        with patch.dict(os.environ,env,clear=True): config=AuthConfig.from_env()
        app=FastAPI(); install_auth(app,config)
        @app.get('/private')
        def read(identity=Depends(current_identity)): return {'provider':identity.provider}
        @app.post('/private')
        def write(): return {'ok':True}
        client=TestClient(app)
        self.assertEqual(client.get('/private').json(),{'provider':'development'})
        self.assertEqual(client.post('/private').status_code,403)
        self.assertEqual(client.post('/private',headers={'Origin':'http://localhost:18080'}).status_code,200)
        with patch.dict(os.environ,{**env,'SMART_WINDOW_ALLOWED_ORIGINS':'http://172.20.10.11:18080'},clear=True):
            with self.assertRaises(ValueError): AuthConfig.from_env()

    def test_actual_app_routes_protected(self):
        import importlib
        import sys
        env={'SMART_WINDOW_AUTH_MODE':'cloudflare','SMART_WINDOW_ALLOWED_ORIGINS':ORIGIN,'CF_ACCESS_ISSUER':ISSUER,'CF_ACCESS_AUDIENCE':AUD}
        with patch.dict(os.environ,env,clear=True):
            module=importlib.import_module('app.main')
            client=TestClient(module.app)
            for route in module.app.routes:
                for method in getattr(route,'methods',set()):
                    if route.path == '/api/v1/health' and method=='GET': continue
                    path=route.path.replace('{room_id}','kitchen').replace('{event_id}','example')
                    with self.subTest(path=path,method=method):
                        self.assertEqual(client.request(method,path).status_code,401)
            # Explicit routes also cover FastAPI versions using lazy router entries.
            for method, path in [('GET','/api/v1/status'), ('GET','/api/v1/floorplan'),
                                 ('GET','/api/v1/settings'), ('PUT','/api/v1/settings'),
                                 ('GET','/api/v1/monitoring'), ('GET','/api/v1/alerts'),
                                 ('GET','/api/v1/alerts/active'), ('GET','/api/v1/rooms/kitchen/history'),
                                 ('POST','/api/v1/alerts/example/acknowledge'),
                                 ('GET','/api/v1/rooms/kitchen/override'),
                                 ('PUT','/api/v1/rooms/kitchen/override'),
                                 ('DELETE','/api/v1/rooms/kitchen/override'), ('GET','/api/v1/auth/me')]:
                self.assertEqual(client.request(method,path).status_code,401, (method,path))
            self.assertIsNone(module.app.openapi_url)
            self.assertEqual(client.get('/api/v1/health').status_code,200)
        sys.modules.pop('app.main',None)

if __name__=='__main__': unittest.main()
