"""Explicit, fail-closed authentication configuration."""
import os
import re
from dataclasses import dataclass
from urllib.parse import urlsplit

@dataclass(frozen=True)
class AuthConfig:
    mode: str
    origins: frozenset[str]
    issuer: str = ''
    audience: str = ''

    @classmethod
    def from_env(cls):
        mode = os.getenv('SMART_WINDOW_AUTH_MODE', 'cloudflare')
        if mode not in {'cloudflare', 'development'}:
            raise ValueError('Invalid SMART_WINDOW_AUTH_MODE')
        origins = frozenset(v.strip() for v in os.getenv('SMART_WINDOW_ALLOWED_ORIGINS', '').split(',') if v.strip())
        if not origins:
            raise ValueError('SMART_WINDOW_ALLOWED_ORIGINS is required')
        for origin in origins:
            parsed = urlsplit(origin)
            if (not parsed.hostname or parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment
                or parsed.scheme not in {'http', 'https'} or origin != f'{parsed.scheme}://{parsed.netloc}'):
                raise ValueError('Invalid allowed origin')
            if mode == 'cloudflare' and parsed.scheme != 'https':
                raise ValueError('Production origins must use HTTPS')
            if mode == 'development' and parsed.hostname not in {'localhost', '127.0.0.1', '::1'}:
                raise ValueError('Development origins must be loopback')
        issuer = os.getenv('CF_ACCESS_ISSUER', '').strip()
        audience = os.getenv('CF_ACCESS_AUDIENCE', '').strip()
        if mode == 'cloudflare':
            if not re.fullmatch(r'https://[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.cloudflareaccess\.com', issuer):
                raise ValueError('CF_ACCESS_ISSUER must be the HTTPS Cloudflare team domain')
            if not audience or len(audience) > 256:
                raise ValueError('CF_ACCESS_AUDIENCE is required')
        return cls(mode, origins, issuer, audience)
