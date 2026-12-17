"""Cloudflare Access application assertions, verified with trusted JWKS."""
import threading
import time
import httpx
import jwt
from jwt.algorithms import RSAAlgorithm
from app.auth.models import Identity
from app.auth.provider import AuthenticationError, AuthenticationUnavailable

class CloudflareProvider:
    def __init__(self, issuer: str, audience: str):
        self.issuer = issuer
        self.audience = audience
        self._keys = {}
        self._expires = 0.0
        self._last_attempt = float('-inf')
        self._lock = threading.Lock()

    def _fetch_keys(self):
        # The URL is configuration-derived, never derived from an untrusted JWT.
        with httpx.Client(timeout=5, follow_redirects=False, trust_env=False) as client:
            response = client.get(self.issuer + '/cdn-cgi/access/certs')
            response.raise_for_status()
            document = response.json()
        keys = {}
        for item in document['keys']:
            if (item.get('kty') == 'RSA' and item.get('alg', 'RS256') == 'RS256'
                and item.get('use', 'sig') == 'sig' and isinstance(item.get('kid'), str)):
                key = RSAAlgorithm.from_jwk(item)
                if key.key_size >= 2048:
                    keys[item['kid']] = key
        if not keys:
            raise ValueError('No valid verification keys')
        return keys

    def _key(self, kid):
        with self._lock:
            now = time.monotonic()
            if now < self._expires and kid in self._keys:
                return self._keys[kid]
            # Rate-limit refreshes, including unknown-kid and failed fetches.
            if now - self._last_attempt >= 15:
                self._last_attempt = now
                try:
                    keys = self._fetch_keys()
                except Exception as exc:
                    raise AuthenticationUnavailable('Verification keys unavailable') from exc
                self._keys = keys
                self._expires = time.monotonic() + 300
            if time.monotonic() >= self._expires:
                raise AuthenticationUnavailable('Verification keys unavailable')
            if kid not in self._keys:
                raise AuthenticationError('Unknown signing key')
            return self._keys[kid]

    def authenticate(self, assertion):
        if not assertion or len(assertion) > 16384:
            raise AuthenticationError('Missing or invalid assertion')
        try:
            header = jwt.get_unverified_header(assertion)
            kid = header.get('kid')
            if header.get('alg') != 'RS256' or not isinstance(kid, str) or not kid or len(kid) > 256:
                raise AuthenticationError('Invalid signing header')
            key = self._key(kid)
            claims = jwt.decode(assertion, key, algorithms=['RS256'], issuer=self.issuer,
                                audience=self.audience,
                                options={'require': ['iss', 'aud', 'exp', 'iat', 'sub', 'type', 'email']})
            if claims['type'] != 'app' or not isinstance(claims['sub'], str) or not claims['sub'].strip():
                raise AuthenticationError('Not a user application assertion')
            email = claims['email']
            if not isinstance(email, str) or not email.strip():
                raise AuthenticationError('Missing user identity')
            return Identity(claims['sub'], email, 'cloudflare')
        except (jwt.PyJWTError, ValueError, TypeError, OverflowError) as exc:
            raise AuthenticationError('Invalid assertion') from exc
