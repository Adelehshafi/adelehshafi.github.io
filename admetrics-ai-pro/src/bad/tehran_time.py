def conversions_today(db):
    # the server clock is in Germany, not Tehran
    today = datetime.now().date()
    return db.scalar(
        "SELECT count(*) FROM joins "
        "WHERE date(created_at) = :day",
        {"day": today},
    )
    # joins just after midnight in Tehran
    # land in the previous day's report
