"""Global HTTP gate, including future API routes by default."""
from fastapi import Request, HTTPException
from starlette.concurrency import run_in_threadpool
from starlette.responses import JSONResponse
from app.auth.config import AuthConfig
from app.auth.cloudflare import CloudflareProvider
from app.auth.provider import AuthenticationError, AuthenticationUnavailable, DevelopmentProvider

SAFE_METHODS = {'GET', 'HEAD', 'OPTIONS'}

def install_auth(app, config: AuthConfig, provider=None):
    if provider is None:
        provider = (DevelopmentProvider() if config.mode == 'development'
                    else CloudflareProvider(config.issuer, config.audience))

    @app.middleware('http')
    async def auth_gate(request: Request, call_next):
        # Only the minimal GET health check is intentionally public.
        if request.method == 'GET' and request.url.path == '/api/v1/health':
            response = await call_next(request)
        else:
            try:
                assertions = request.headers.getlist('cf-access-jwt-assertion')
                if len(assertions) > 1:
                    raise AuthenticationError('Duplicate assertion')
                request.state.identity = await run_in_threadpool(provider.authenticate, assertions[0] if assertions else None)
            except AuthenticationError:
                return JSONResponse({'detail': 'Authentication required'}, 401, headers={'Cache-Control': 'no-store'})
            except AuthenticationUnavailable:
                return JSONResponse({'detail': 'Authentication temporarily unavailable'}, 503, headers={'Cache-Control': 'no-store'})
            if request.method not in SAFE_METHODS:
                origins = request.headers.getlist('origin')
                if len(origins) != 1 or origins[0] not in config.origins:
                    return JSONResponse({'detail': 'Origin not allowed'}, 403, headers={'Cache-Control': 'no-store'})
            response = await call_next(request)
        response.headers['Cache-Control'] = 'no-store'
        return response


def current_identity(request: Request):
    identity = getattr(request.state, 'identity', None)
    if identity is None:
        raise HTTPException(401, 'Authentication required')
    return identity
