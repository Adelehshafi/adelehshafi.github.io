async def update_all(campaigns):
    # همهٔ درخواست‌ها هم‌زمان و بدون صف
    await asyncio.gather(*[
        client.post(
            f"/campaigns/{c.id}/set-cpm",
            json={"cpm": c.new_cpm},
        )
        for c in campaigns
    ])
    # پاسخ ۴۲۹ اصلاً بررسی نمی‌شود؛ بخشی از
    # قیمت‌ها قدیمی می‌ماند و کسی خبردار نمی‌شود
