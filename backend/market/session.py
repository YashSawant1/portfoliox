from datetime import (
    datetime,
    time,
)

from django.conf import settings
from django.utils import timezone


MARKET_OPEN = time(
    9,
    15,
)

MARKET_CLOSE = time(
    15,
    30,
)


def get_market_holidays():

    return set(
        getattr(
            settings,
            "MARKET_HOLIDAYS",
            set(),
        )
    )


def is_market_day(
    target_date=None,
):

    if target_date is None:
        target_date = (
            timezone.localdate()
        )


    # Saturday / Sunday
    if target_date.weekday() >= 5:
        return False


    if (
        target_date.isoformat()
        in get_market_holidays()
    ):
        return False


    return True


def is_market_open():

    now = timezone.localtime()


    if not is_market_day(
        now.date()
    ):
        return False


    current_time = (
        now.time()
        .replace(
            tzinfo=None
        )
    )


    return (
        MARKET_OPEN
        <= current_time
        < MARKET_CLOSE
    )


def get_today_market_close():

    now = timezone.localtime()


    close_naive = (
        datetime.combine(
            now.date(),
            MARKET_CLOSE,
        )
    )


    return timezone.make_aware(
        close_naive,
        timezone.get_current_timezone(),
    )


def get_market_status():

    if is_market_open():
        return "OPEN"

    return "CLOSED"