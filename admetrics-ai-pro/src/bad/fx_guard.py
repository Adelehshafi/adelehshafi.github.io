EURO = 295_000  # when was this last updated?


def cost_in_toman(cost_eur):
    return cost_eur * EURO


def should_pause(campaign):
    cpa = cost_in_toman(campaign.spend) / campaign.joins
    # at an old rate, an expensive campaign still looks cheap
    return cpa > campaign.target_cpa
