from dataclasses import dataclass

@dataclass(frozen=True)
class Identity:
    subject: str
    email: str | None
    provider: str
