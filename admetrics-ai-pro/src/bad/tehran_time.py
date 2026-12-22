def conversions_today(db):
    # ساعت سرور آلمان است، نه تهران
    today = datetime.now().date()
    return db.scalar(
        "SELECT count(*) FROM joins "
        "WHERE date(created_at) = :day",
        {"day": today},
    )
    # عضویت‌های اول بامداد تهران
    # در گزارش روز قبل می‌نشینند
