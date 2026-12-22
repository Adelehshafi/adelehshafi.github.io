"""Send bid changes to an ad network without hitting HTTP 429."""
import asyncio
import random

# region show
TOKEN_BUCKET = """
local rate, capacity = tonumber(ARGV[1]), tonumber(ARGV[2])
local t = redis.call('TIME')
local now = tonumber(t[1]) + tonumber(t[2]) / 1000000
local saved = redis.call('HMGET', KEYS[1], 'tokens', 'at')
local tokens = tonumber(saved[1]) or capacity
local at = tonumber(saved[2]) or now
tokens = math.min(capacity, tokens + math.max(0, now - at) * rate)
local wait = 0
if tokens >= 1 then tokens = tokens - 1 else wait = (1 - tokens) / rate end
redis.call('HSET', KEYS[1], 'tokens', tostring(tokens), 'at', tostring(now))
redis.call('EXPIRE', KEYS[1], 3600)
return tostring(wait)
"""


class BidQueue:
    def __init__(self, redis, api, rate=5, capacity=10, max_retries=5, sleep=asyncio.sleep):
        self.redis, self.api, self.sleep = redis, api, sleep
        self.rate, self.capacity, self.max_retries = rate, capacity, max_retries
        self.jobs = asyncio.PriorityQueue()
        self.order = 0

    def add(self, job, priority):  # 0 = pause, 1 = lower bid, 2 = raise bid
        self.order += 1
        self.jobs.put_nowait((priority, self.order, job))

    async def take_token(self):
        while True:
            args = (self.rate, self.capacity)
            wait = float(await self.redis.eval(TOKEN_BUCKET, 1, "ads:bucket", *args))
            if wait <= 0:
                return
            await self.sleep(wait)

    async def send(self, job):
        for attempt in range(self.max_retries):
            await self.take_token()
            response = await self.api(job)
            if response.status_code != 429:
                response.raise_for_status()
                return response
            backoff = random.uniform(0, min(60, 2 ** attempt))
            await self.sleep(float(response.headers.get("Retry-After", 0)) + backoff)
        raise RuntimeError(f"gave up on {job} after {self.max_retries} tries")

    async def drain(self):
        while not self.jobs.empty():
            _, _, job = self.jobs.get_nowait()
            await self.send(job)
# endregion
