from datetime import time
from pydantic import BaseModel, ConfigDict, Field, model_validator


class MonitoringSettings(BaseModel):
    model_config = ConfigDict(extra='forbid', allow_inf_nan=False)
    enabled: bool = True
    evening_enabled: bool = True
    reminder_time: time = time(21, 0)
    normal_temperature_c: float = Field(22.0, ge=5, le=35)
    critical_temperature_c: float = Field(19.0, ge=0, le=34)
    normal_delay_seconds: int = Field(300, ge=5, le=3600)
    critical_delay_seconds: int = Field(60, ge=5, le=3600)
    outage_delay_seconds: int = Field(120, ge=5, le=3600)
    hysteresis_c: float = Field(0.5, gt=0, le=5)
    override_end_time: time = time(7, 0)

    @model_validator(mode='after')
    def validate_rules(self):
        if self.critical_temperature_c >= self.normal_temperature_c:
            raise ValueError('Critical threshold must be below normal threshold')
        if self.critical_delay_seconds > self.normal_delay_seconds:
            raise ValueError('Critical delay must not exceed normal delay')
        for value in (self.reminder_time, self.override_end_time):
            if value.tzinfo is not None or value.second or value.microsecond:
                raise ValueError('Use local time HH:MM without timezone or seconds')
        return self
