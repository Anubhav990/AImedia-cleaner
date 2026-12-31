from collections import defaultdict
from datetime import date

# Simple in-memory counter. Replace with Supabase/Redis in production.
_daily_count = defaultdict(int)

# Daily usage limit for free users.
DAILY_LIMIT = 100


def check_and_increment(user_id: str) -> bool:
    today = date.today().isoformat()
    key = f"{user_id}:{today}"

    if _daily_count[key] >= DAILY_LIMIT:
        return False

    _daily_count[key] += 1
    return True