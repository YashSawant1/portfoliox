import random

from decimal import (
    Decimal,
    ROUND_HALF_UP,
)

from market.session import (
    is_market_open,
)

from .base import (
    MarketDataProvider,
)


class SimulatedMarketDataProvider(
    MarketDataProvider
):
    MAX_MOVE_PERCENT = Decimal(
        "0.30"
    )

    def get_price(
        self,
        stock,
    ):
        current_price = Decimal(
            str(
                stock.current_price
            )
        )

        # IMPORTANT:
        # Outside market hours we return
        # the existing LTP unchanged.
        if not is_market_open():
            return current_price

        movement_percent = Decimal(
            str(
                random.uniform(
                    -float(
                        self.MAX_MOVE_PERCENT
                    ),
                    float(
                        self.MAX_MOVE_PERCENT
                    ),
                )
            )
        )

        movement = (
            current_price
            * movement_percent
            / Decimal("100")
        )

        new_price = (
            current_price
            + movement
        )

        if new_price <= 0:
            new_price = (
                current_price
            )

        return new_price.quantize(
            Decimal("0.01"),
            rounding=ROUND_HALF_UP,
        )