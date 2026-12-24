"""Group conversions by the calendar day of the ad account, wherever the server runs."""
from collections import Counter

# region show
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

ACCOUNT = ZoneInfo("America/New_York")


def report_day(moment: datetime) -> date:
    if moment.tzinfo is None:
        raise ValueError("store event times with a timezone")
    return moment.astimezone(ACCOUNT).date()


def day_bounds_utc(day: date) -> tuple[datetime, datetime]:
    """Start and end of an account day in UTC, for the database query."""
    # the day lasts 23 or 25 hours when daylight saving time changes
    start = datetime.combine(day, time.min, ACCOUNT)
    end = datetime.combine(day + timedelta(days=1), time.min, ACCOUNT)
    return start.astimezone(timezone.utc), end.astimezone(timezone.utc)


def conversions_per_day(moments: list[datetime]) -> Counter:
    return Counter(report_day(m) for m in moments)
# endregion
