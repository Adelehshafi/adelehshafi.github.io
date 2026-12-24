from datetime import date, datetime, timezone
from decimal import Decimal

import fakeredis
import pytest

from fx_guard import EuroRate, RateLocked
from rate_limiter import BidQueue
import report_day
from tehran_time import conversions_per_day, day_bounds_utc, tehran_day


@pytest.fixture
def redis():
    return fakeredis.FakeAsyncRedis()


class Response:
    def __init__(self, status_code, headers=None):
        self.status_code, self.headers = status_code, headers or {}

    def raise_for_status(self):
        assert self.status_code < 400


def recorder():
    waits = []

    async def sleep(seconds):
        waits.append(seconds)

    return waits, sleep


async def test_burst_is_limited_to_capacity(redis):
    class Stop(Exception):
        pass

    async def sleep(seconds):
        assert 0 < seconds <= 1
        raise Stop

    sent = []

    async def api(job):
        sent.append(job)
        return Response(200)

    queue = BidQueue(redis, api, rate=1, capacity=3, sleep=sleep)
    for n in range(10):
        queue.add(n, 1)
    with pytest.raises(Stop):
        await queue.drain()
    assert sent == [0, 1, 2]


async def test_pause_goes_before_bid_changes(redis):
    sent = []

    async def api(job):
        sent.append(job)
        return Response(200)

    queue = BidQueue(redis, api)
    queue.add("raise", 2)
    queue.add("lower", 1)
    queue.add("pause", 0)
    await queue.drain()
    assert sent == ["pause", "lower", "raise"]


async def test_429_waits_at_least_retry_after_then_succeeds(redis):
    waits, sleep = recorder()
    answers = [Response(429, {"Retry-After": "2"}), Response(429), Response(200)]

    async def api(job):
        return answers.pop(0)

    queue = BidQueue(redis, api, sleep=sleep)
    assert (await queue.send("job")).status_code == 200
    assert 2 <= waits[0] <= 3
    assert 0 <= waits[1] <= 2


async def test_gives_up_loudly(redis):
    _, sleep = recorder()

    async def api(job):
        return Response(429)

    with pytest.raises(RuntimeError):
        await BidQueue(redis, api, max_retries=3, sleep=sleep).send("job")


def rate_with(redis, values):
    alerts = []

    async def fetch():
        return values.pop(0)

    async def alert(message):
        alerts.append(message)

    return EuroRate(redis, fetch, alert), alerts


async def test_rate_is_cached(redis):
    rate, _ = rate_with(redis, [311830])
    assert await rate.current() == Decimal("311830")
    assert await rate.current() == Decimal("311830")


async def test_small_move_passes_and_big_move_locks(redis):
    rate, alerts = rate_with(redis, [300000, 312000, 360000])
    await rate.current()
    await redis.delete("fx:eur:fresh")
    assert await rate.current() == Decimal("312000")
    await redis.delete("fx:eur:fresh")
    with pytest.raises(RateLocked):
        await rate.current()
    assert len(alerts) == 1
    assert await redis.get("fx:eur:last_safe") == b"312000"


def test_late_utc_evening_is_next_day_in_tehran():
    moment = datetime(2026, 12, 21, 21, 10, tzinfo=timezone.utc)
    assert tehran_day(moment) == date(2026, 12, 22)


def test_day_bounds():
    start, end = day_bounds_utc(date(2026, 12, 22))
    assert start == datetime(2026, 12, 21, 20, 30, tzinfo=timezone.utc)
    assert end == datetime(2026, 12, 22, 20, 30, tzinfo=timezone.utc)


def test_naive_time_is_rejected():
    with pytest.raises(ValueError):
        tehran_day(datetime(2026, 12, 22))


def test_count_per_day():
    times = [datetime(2026, 12, 21, h, 0, tzinfo=timezone.utc) for h in (19, 20, 21, 22)]
    assert conversions_per_day(times) == {date(2026, 12, 21): 2, date(2026, 12, 22): 2}


def test_evening_sign_up_belongs_to_the_same_day_in_new_york():
    # 9 PM in New York is already the next day in UTC
    moment = datetime(2026, 12, 23, 2, 0, tzinfo=timezone.utc)
    assert report_day.report_day(moment) == date(2026, 12, 22)


def test_account_day_has_23_hours_when_the_clock_moves_forward():
    start, end = report_day.day_bounds_utc(date(2026, 3, 8))
    assert (end - start).total_seconds() == 23 * 3600


def test_account_day_rejects_naive_time():
    with pytest.raises(ValueError):
        report_day.report_day(datetime(2026, 12, 22))
