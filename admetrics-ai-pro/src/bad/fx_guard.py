EURO = 295_000  # آخرین بار کی عوض شد؟


def cost_in_toman(cost_eur):
    return cost_eur * EURO


def should_pause(campaign):
    cpa = cost_in_toman(campaign.spend) / campaign.joins
    # با نرخ قدیمی، کمپین گران هنوز ارزان دیده می‌شود
    return cpa > campaign.target_cpa
