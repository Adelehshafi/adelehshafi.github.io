async def update_all(campaigns):
    # every request at once, with no queue
    await asyncio.gather(*[
        client.post(
            f"/campaigns/{c.id}/set-cpm",
            json={"cpm": c.new_cpm},
        )
        for c in campaigns
    ])
    # 429 responses are never checked, so some
    # bids stay outdated and nobody notices
