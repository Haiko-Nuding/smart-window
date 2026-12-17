from typing import Protocol
from app.auth.models import Identity

class AuthenticationError(Exception):
    pass

class AuthenticationUnavailable(Exception):
    pass

class AuthProvider(Protocol):
    def authenticate(self, assertion: str | None) -> Identity: ...

class DevelopmentProvider:
    def authenticate(self, assertion: str | None) -> Identity:
        return Identity('local-development', None, 'development')
