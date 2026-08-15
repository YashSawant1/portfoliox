from decimal import Decimal

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from investments.models import (
    Order,
    Portfolio,
)

from investments.services.holdings import (
    get_available_quantity,
)

from market.session import (
    is_market_open,
)


ZERO = Decimal("0.00")


def get_pending_sell_quantity(
    portfolio,
    stock,
):
    result = (
        Order.objects
        .filter(
            portfolio=portfolio,
            stock=stock,
            side=Order.SELL,
            status=Order.PENDING,
        )
        .aggregate(
            total=Sum("quantity")
        )
    )

    return (
        result["total"]
        or 0
    )


def get_available_sell_quantity(
    portfolio,
    stock,
):
    owned = get_available_quantity(
        portfolio,
        stock,
    )

    reserved = (
        get_pending_sell_quantity(
            portfolio,
            stock,
        )
    )

    return max(
        owned - reserved,
        0,
    )


def release_buy_reservation(
    order,
    portfolio,
):
    if (
        order.side
        != Order.BUY
        or order.reserved_amount
        <= ZERO
    ):
        return

    portfolio.reserved_cash -= (
        order.reserved_amount
    )

    if portfolio.reserved_cash < ZERO:
        portfolio.reserved_cash = ZERO

    order.reserved_amount = ZERO


@transaction.atomic
def execute_pending_order(
    order,
    execution_price,
):
    order = (
        Order.objects
        .select_for_update()
        .select_related(
            "portfolio",
            "stock",
        )
        .get(
            pk=order.pk
        )
    )

    if (
        order.status
        != Order.PENDING
    ):
        return False

    portfolio = (
        Portfolio.objects
        .select_for_update()
        .get(
            pk=order.portfolio_id
        )
    )

    execution_price = Decimal(
        str(execution_price)
    )

    execution_value = (
        execution_price
        * order.quantity
    )

    # -------------------------
    # PENDING BUY
    # -------------------------

    if order.side == Order.BUY:
        release_buy_reservation(
            order,
            portfolio,
        )

        if (
            execution_value
            > portfolio.cash_balance
        ):
            # Normally impossible because
            # limit reservation >= execution
            # value, but keep protection.
            order.status = (
                Order.CANCELLED
            )

            portfolio.save(
                update_fields=[
                    "reserved_cash",
                    "updated_at",
                ]
            )

            order.save(
                update_fields=[
                    "reserved_amount",
                    "status",
                ]
            )

            return False

        portfolio.cash_balance -= (
            execution_value
        )

    # -------------------------
    # PENDING SELL
    # -------------------------

    elif order.side == Order.SELL:
        # Quantity was reserved logically
        # through pending orders.

        current_owned = (
            get_available_quantity(
                portfolio,
                order.stock,
            )
        )

        if (
            current_owned
            < order.quantity
        ):
            order.status = (
                Order.CANCELLED
            )

            order.save(
                update_fields=[
                    "status",
                ]
            )

            return False

        portfolio.cash_balance += (
            execution_value
        )

    portfolio.save(
        update_fields=[
            "cash_balance",
            "reserved_cash",
            "updated_at",
        ]
    )

    order.execution_price = (
        execution_price
    )

    order.status = (
        Order.EXECUTED
    )

    order.executed_at = (
        timezone.now()
    )

    order.save(
        update_fields=[
            "execution_price",
            "reserved_amount",
            "status",
            "executed_at",
        ]
    )

    return True


@transaction.atomic
def expire_order(order):
    order = (
        Order.objects
        .select_for_update()
        .select_related(
            "portfolio",
        )
        .get(
            pk=order.pk
        )
    )

    if (
        order.status
        != Order.PENDING
    ):
        return False

    portfolio = (
        Portfolio.objects
        .select_for_update()
        .get(
            pk=order.portfolio_id
        )
    )

    release_buy_reservation(
        order,
        portfolio,
    )

    order.status = (
        Order.EXPIRED
    )

    portfolio.save(
        update_fields=[
            "reserved_cash",
            "updated_at",
        ]
    )

    order.save(
        update_fields=[
            "reserved_amount",
            "status",
        ]
    )

    return True


@transaction.atomic
def cancel_order(order):
    order = (
        Order.objects
        .select_for_update()
        .select_related(
            "portfolio",
        )
        .get(
            pk=order.pk
        )
    )

    if (
        order.status
        != Order.PENDING
    ):
        return False

    portfolio = (
        Portfolio.objects
        .select_for_update()
        .get(
            pk=order.portfolio_id
        )
    )

    release_buy_reservation(
        order,
        portfolio,
    )

    order.status = (
        Order.CANCELLED
    )

    portfolio.save(
        update_fields=[
            "reserved_cash",
            "updated_at",
        ]
    )

    order.save(
        update_fields=[
            "reserved_amount",
            "status",
        ]
    )

    return True


def process_pending_orders():
    now = timezone.now()

    pending_orders = (
        Order.objects
        .filter(
            status=Order.PENDING
        )
        .select_related(
            "stock",
            "portfolio",
        )
        .order_by(
            "created_at"
        )
    )

    executed_ids = []
    expired_ids = []

    for order in pending_orders:

        # DAY validity ended.
        if (
            order.expires_at
            and now >= order.expires_at
        ):
            if expire_order(order):
                expired_ids.append(
                    order.id
                )

            continue

        # Do not execute anything while
        # normal market is closed.
        if not is_market_open():
            continue

        ltp = Decimal(
            str(
                order.stock.current_price
            )
        )

        should_execute = False

        # BUY LIMIT:
        # Market must trade AT or BELOW
        # investor's maximum price.
        if (
            order.side == Order.BUY
            and order.limit_price
            is not None
        ):
            should_execute = (
                ltp
                <= order.limit_price
            )

        # SELL LIMIT:
        # Market must trade AT or ABOVE
        # investor's minimum price.
        elif (
            order.side == Order.SELL
            and order.limit_price
            is not None
        ):
            should_execute = (
                ltp
                >= order.limit_price
            )

        if should_execute:
            if execute_pending_order(
                order,
                ltp,
            ):
                executed_ids.append(
                    order.id
                )

    return {
        "executed":
            executed_ids,

        "expired":
            expired_ids,
    }