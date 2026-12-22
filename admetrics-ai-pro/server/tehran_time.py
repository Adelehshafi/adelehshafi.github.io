"""Group conversions by the Tehran calendar day, wherever the server runs."""
from collections import Counter

# region show
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

TEHRAN = ZoneInfo("Asia/Tehran")


def tehran_day(moment: datetime) -> date:
    if moment.tzinfo is None:
        raise ValueError("store event times with a timezone")
    return moment.astimezone(TEHRAN).date()


def day_bounds_utc(day: date) -> tuple[datetime, datetime]:
    """Start and end of a Tehran day in UTC, for the database query."""
    start = datetime.combine(day, time.min, TEHRAN)
    end = datetime.combine(day + timedelta(days=1), time.min, TEHRAN)
    return start.astimezone(timezone.utc), end.astimezone(timezone.utc)


def conversions_per_day(moments: list[datetime]) -> Counter:
    return Counter(tehran_day(m) for m in moments)
# endregion
