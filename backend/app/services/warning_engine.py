"""Pure, room-scoped warning state machine. No I/O or real clock access."""
from dataclasses import dataclass, replace
from datetime import datetime, timedelta, timezone
from math import isfinite
from typing import Literal
from zoneinfo import ZoneInfo
from app.settings_models import MonitoringSettings

UTC = timezone.utc
LOCAL = ZoneInfo('Europe/Zurich')
MAX_SAMPLE_GAP = 15  # seconds; monitoring service must supply each poll
Window = Literal['open', 'closed', 'unknown']

@dataclass(frozen=True)
class Sample:
    window: Window
    temperature_c: float | None
    humidity_percent: float | None

@dataclass(frozen=True)
class RoomState:
    last_sample: datetime | None = None
    last_window: Window = 'unknown'
    opened_at: datetime | None = None
    last_opened_at: datetime | None = None
    last_closed_at: datetime | None = None
    last_open_duration: float | None = None
    timing_uncertain: bool = False
    normal_since: datetime | None = None
    critical_since: datetime | None = None
    outage_since: datetime | None = None
    level: Literal['none', 'normal', 'critical'] = 'none'
    outage_active: bool = False
    reminder_active: bool = False
    reminder_date: str | None = None
    rule_signature: tuple | None = None
    suppressed: bool = False

@dataclass(frozen=True)
class Event:
    action: Literal['raise', 'resolve']
    kind: Literal['normal', 'critical', 'outage', 'evening']
    at: datetime
    reason: str

@dataclass(frozen=True)
class Result:
    state: RoomState
    events: tuple[Event, ...]


def utc(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise ValueError('Timezone-aware timestamp required')
    return value.astimezone(UTC)


def valid(value: float | None) -> bool:
    return value is not None and isfinite(value)


def evaluate(previous: RoomState, sample: Sample, settings: MonitoringSettings,
             now: datetime, suppressed_until: datetime | None = None) -> Result:
    now = utc(now)
    if sample.window not in ('open', 'closed', 'unknown'):
        raise ValueError('Invalid window state')
    if previous.last_sample is not None and now < previous.last_sample:
        raise ValueError('Samples must be chronological')
    gap = previous.last_sample is not None and (now - previous.last_sample).total_seconds() > MAX_SAMPLE_GAP
    s = replace(previous, last_sample=now)
    events: list[Event] = []
    def emit(action, kind, reason):
        events.append(Event(action, kind, now, reason))
    def clear_temperature(reason):
        nonlocal s
        if s.level != 'none':
            emit('resolve', s.level, reason)
        s = replace(s, level='none', normal_since=None, critical_since=None)
    def clear_reminder(reason):
        nonlocal s
        if s.reminder_active:
            emit('resolve', 'evening', reason)
            s = replace(s, reminder_active=False)
    # History records observed transitions, never assumes an initial open time.
    if gap or sample.window == 'unknown':
        s = replace(s, timing_uncertain=True)
    if sample.window == 'open' and s.last_window != 'open':
        known = s.last_window == 'closed' and not gap
        s = replace(s, opened_at=now if known else None,
                    last_opened_at=now if known else s.last_opened_at,
                    timing_uncertain=not known)
    elif sample.window == 'closed' and s.last_window != 'closed':
        duration = ((now - s.opened_at).total_seconds() if s.opened_at is not None
                    and not s.timing_uncertain and not gap else None)
        s = replace(s, last_closed_at=now if s.last_window == 'open' and not gap else s.last_closed_at,
                    last_open_duration=duration, opened_at=None, timing_uncertain=False)
    s = replace(s, last_window=sample.window)
    signature = (settings.enabled, settings.normal_temperature_c, settings.critical_temperature_c,
                 settings.normal_delay_seconds, settings.critical_delay_seconds, settings.hysteresis_c)
    if s.rule_signature is not None and signature != s.rule_signature:
        clear_temperature('settings_changed')
    s = replace(s, rule_signature=signature)
    if gap:
        s = replace(s, normal_since=None, critical_since=None, outage_since=None)
    unavailable = sample.window == 'unknown' or not valid(sample.temperature_c) or not valid(sample.humidity_percent)
    if settings.enabled and unavailable:
        s = replace(s, outage_since=s.outage_since or now)
        if not s.outage_active and (now-s.outage_since).total_seconds() >= settings.outage_delay_seconds:
            emit('raise', 'outage', 'sensor_unavailable')
            s = replace(s, outage_active=True)
    else:
        if s.outage_active:
            emit('resolve', 'outage', 'sensor_recovered' if settings.enabled else 'disabled')
        s = replace(s, outage_active=False, outage_since=None)
    suppressed = suppressed_until is not None and now < utc(suppressed_until)
    if s.suppressed and not suppressed:
        s = replace(s, normal_since=None, critical_since=None)
    s = replace(s, suppressed=suppressed)
    if not settings.enabled or suppressed or sample.window == 'closed':
        reason = 'disabled' if not settings.enabled else 'window_closed' if sample.window == 'closed' else 'night_override'
        clear_temperature(reason)
        clear_reminder(reason)
    elif sample.window != 'open' or not valid(sample.temperature_c):
        # Active warning remains unresolved until a valid recovery or explicit override.
        s = replace(s, normal_since=None, critical_since=None)
    else:
        t = sample.temperature_c
        if t >= settings.normal_temperature_c + settings.hysteresis_c:
            clear_temperature('temperature_recovered')
        else:
            s = replace(s, normal_since=(s.normal_since or now) if t < settings.normal_temperature_c else None,
                        critical_since=(s.critical_since or now) if t < settings.critical_temperature_c else None)
            critical_due = s.critical_since is not None and (now-s.critical_since).total_seconds() >= settings.critical_delay_seconds
            normal_due = s.normal_since is not None and (now-s.normal_since).total_seconds() >= settings.normal_delay_seconds
            if critical_due and s.level != 'critical':
                if s.level == 'normal': emit('resolve', 'normal', 'escalated')
                emit('raise', 'critical', 'threshold_elapsed')
                s = replace(s, level='critical')
            elif normal_due and s.level == 'none':
                emit('raise', 'normal', 'threshold_elapsed')
                s = replace(s, level='normal')
    local = now.astimezone(LOCAL)
    day = local.date().isoformat()
    # One check during the configured local minute. No replay of missed reminders.
    if not settings.evening_enabled:
        clear_reminder('reminder_disabled')
    if s.reminder_active and s.reminder_date != day:
        clear_reminder('day_changed')
    if (settings.enabled and settings.evening_enabled and not suppressed and
        sample.window == 'open' and local.hour == settings.reminder_time.hour and
        local.minute == settings.reminder_time.minute and s.reminder_date != day):
        emit('raise', 'evening', 'scheduled_reminder')
        s = replace(s, reminder_active=True, reminder_date=day)
    return Result(s, tuple(events))


def next_override_end(now: datetime, settings: MonitoringSettings) -> datetime:
    """Next local occurrence of the configured end time; UTC for persistence."""
    local = utc(now).astimezone(LOCAL)
    day = local.date()
    candidate = datetime.combine(day, settings.override_end_time, LOCAL)
    if candidate.astimezone(UTC) <= utc(now):
        candidate = datetime.combine(day + timedelta(days=1), settings.override_end_time, LOCAL)
    return candidate.astimezone(UTC)
