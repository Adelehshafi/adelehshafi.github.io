"""Convert euro ad cost to toman with a cached rate and a lock on sudden jumps."""
from decimal import Decimal

# region show
MAX_JUMP = Decimal("0.05")
CACHE_SECONDS = 300


class RateLocked(Exception):
    """The new rate moved too far. A person has to confirm it."""


class EuroRate:
    def __init__(self, redis, fetch, alert):
        self.redis, self.fetch, self.alert = redis, fetch, alert

    async def current(self) -> Decimal:
        cached = await self.redis.get("fx:eur:fresh")
        if cached:
            return Decimal(cached.decode())

        incoming = Decimal(str(await self.fetch()))
        if incoming <= 0:
            raise ValueError("exchange returned an empty rate")

        last = await self.redis.get("fx:eur:last_safe")
        if last:
            safe = Decimal(last.decode())
            change = abs(incoming - safe) / safe
            if change > MAX_JUMP:
                await self.alert(f"EUR moved {change:.1%}, automation is on hold")
                raise RateLocked(f"{safe} -> {incoming}")

        await self.confirm(incoming)
        return incoming

    async def confirm(self, rate: Decimal) -> None:
        await self.redis.set("fx:eur:last_safe", str(rate))
        await self.redis.set("fx:eur:fresh", str(rate), ex=CACHE_SECONDS)
# endregion
