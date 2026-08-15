from decimal import Decimal

from .holdings import (
    calculate_holdings,
    calculate_total_realized_pnl,
)


ZERO = Decimal("0")


def calculate_portfolio_performance(
    portfolio,
):
    holdings = calculate_holdings(
        portfolio
    )

    invested_value = sum(
        (
            holding[
                "invested_value"
            ]
            for holding in holdings
        ),
        ZERO,
    )

    current_value = sum(
        (
            holding[
                "current_value"
            ]
            for holding in holdings
        ),
        ZERO,
    )

    unrealized_pnl = (
        current_value
        - invested_value
    )

    # IMPORTANT:
    # Includes closed positions too.
    realized_pnl = (
        calculate_total_realized_pnl(
            portfolio
        )
    )

    total_pnl = (
        realized_pnl
        + unrealized_pnl
    )

    return_percent = (
        (
            unrealized_pnl
            / invested_value
        )
        * Decimal("100")
        if invested_value > 0
        else ZERO
    )

    return {
        "invested_value":
            invested_value,

        "current_value":
            current_value,

        "unrealized_pnl":
            unrealized_pnl,

        "realized_pnl":
            realized_pnl,

        "total_pnl":
            total_pnl,

        "return_percent":
            return_percent,

        "holdings_count":
            len(holdings),

        "holdings":
            holdings,
    }