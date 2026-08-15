from collections import defaultdict
from decimal import Decimal

from investments.models import Order


ZERO = Decimal("0")


def calculate_positions(portfolio):
    """
    Calculate all positions, including closed positions.

    This preserves realized P&L even when quantity becomes zero.
    """

    orders = (
        Order.objects
        .filter(
            portfolio=portfolio,
            status=Order.EXECUTED,
        )
        .select_related("stock")
        .order_by(
            "executed_at",
            "id",
        )
    )

    positions = defaultdict(
        lambda: {
            "quantity": 0,
            "total_cost": ZERO,
            "realized_pnl": ZERO,
            "stock": None,
        }
    )

    for order in orders:
        position = positions[
            order.stock_id
        ]

        position["stock"] = (
            order.stock
        )

        quantity = int(
            order.quantity
        )

        price = Decimal(
            str(
                order.execution_price
            )
        )

        # -----------------------
        # BUY
        # -----------------------

        if order.side == Order.BUY:

            position[
                "total_cost"
            ] += (
                price
                * quantity
            )

            position[
                "quantity"
            ] += quantity

        # -----------------------
        # SELL
        # -----------------------

        elif order.side == Order.SELL:

            current_quantity = (
                position[
                    "quantity"
                ]
            )

            if current_quantity <= 0:
                continue

            sell_quantity = min(
                quantity,
                current_quantity,
            )

            average_cost = (
                position[
                    "total_cost"
                ]
                / current_quantity
            )

            cost_of_sold_shares = (
                average_cost
                * sell_quantity
            )

            sale_value = (
                price
                * sell_quantity
            )

            realized_pnl = (
                sale_value
                - cost_of_sold_shares
            )

            position[
                "realized_pnl"
            ] += realized_pnl

            position[
                "total_cost"
            ] -= (
                cost_of_sold_shares
            )

            position[
                "quantity"
            ] -= (
                sell_quantity
            )

            # Avoid tiny decimal leftovers
            # when the position is fully closed.
            if (
                position[
                    "quantity"
                ]
                == 0
            ):
                position[
                    "total_cost"
                ] = ZERO

    return positions


def calculate_holdings(portfolio):
    """
    Return only currently open holdings.
    """

    positions = calculate_positions(
        portfolio
    )

    result = []

    for position in positions.values():

        quantity = (
            position[
                "quantity"
            ]
        )

        if quantity <= 0:
            continue

        stock = (
            position[
                "stock"
            ]
        )

        total_cost = (
            position[
                "total_cost"
            ]
        )

        average_price = (
            total_cost
            / quantity
            if quantity
            else ZERO
        )

        current_price = Decimal(
            str(
                stock.current_price
            )
        )

        current_value = (
            current_price
            * quantity
        )

        unrealized_pnl = (
            current_value
            - total_cost
        )

        return_percent = (
            (
                unrealized_pnl
                / total_cost
            )
            * Decimal("100")
            if total_cost > 0
            else ZERO
        )

        result.append({
            "stock_id":
                stock.id,

            "symbol":
                stock.symbol,

            "name":
                stock.name,

            "sector":
                stock.sector,

            "quantity":
                quantity,

            "average_price":
                average_price,

            "invested_value":
                total_cost,

            "current_price":
                current_price,

            "current_value":
                current_value,

            "unrealized_pnl":
                unrealized_pnl,

            "realized_pnl":
                position[
                    "realized_pnl"
                ],

            "return_percent":
                return_percent,
        })

    return result


def calculate_total_realized_pnl(
    portfolio
):
    """
    Include realized P&L from BOTH
    open and fully closed positions.
    """

    positions = calculate_positions(
        portfolio
    )

    total_realized_pnl = sum(
        (
            position[
                "realized_pnl"
            ]
            for position
            in positions.values()
        ),
        ZERO,
    )

    return total_realized_pnl


def get_available_quantity(
    portfolio,
    stock,
):
    positions = calculate_positions(
        portfolio
    )

    position = positions.get(
        stock.id
    )

    if not position:
        return 0

    return position[
        "quantity"
    ]