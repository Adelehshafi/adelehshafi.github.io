def conversions_today(db):
    # the server clock is on UTC, not on the ad account's time
    today = datetime.now().date()
    return db.scalar(
        "SELECT count(*) FROM signups "
        "WHERE date(created_at) = :day",
        {"day": today},
    )
    # evening sign-ups in New York
    # land in the next day's report
