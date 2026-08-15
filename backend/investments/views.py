from decimal import Decimal

from django.db import transaction
from django.utils import timezone

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from market.session import (
    get_today_market_close,
    is_market_open,
)

from .models import (
    Portfolio,
    Order,
)

from .serializers import (
    PortfolioSerializer,
    OrderSerializer,
    CreateOrderSerializer,
)

from .services.holdings import (
    calculate_holdings,
)

from .services.orders import (
    cancel_order,
    get_available_sell_quantity,
    process_pending_orders,
)

from .services.performance import (
    calculate_portfolio_performance,
)


def get_or_create_portfolio(user):
    portfolio, _ = Portfolio.objects.get_or_create(
        user=user,
        defaults={
            "name": "My Portfolio",
            "cash_balance": Decimal("100000.00"),
            "reserved_cash": Decimal("0.00"),
        },
    )

    return portfolio


def serialize_decimal(value):
    return float(value or 0)


# ============================================================
# PORTFOLIO
# ============================================================

class PortfolioView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):
        portfolio = get_or_create_portfolio(
            request.user
        )

        return Response(
            PortfolioSerializer(
                portfolio
            ).data
        )

    def patch(self, request):
        portfolio = get_or_create_portfolio(
            request.user
        )

        serializer = PortfolioSerializer(
            portfolio,
            data=request.data,
            partial=True,
        )

        serializer.is_valid(
            raise_exception=True
        )

        serializer.save()

        return Response(
            serializer.data
        )


# ============================================================
# ORDER LIST + CREATE
# ============================================================

class OrderListCreateView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):
        # This also expires old DAY limit orders
        # and executes crossed pending orders.
        process_pending_orders()

        portfolio = get_or_create_portfolio(
            request.user
        )

        orders = (
            Order.objects
            .filter(
                portfolio=portfolio
            )
            .select_related(
                "stock"
            )
        )

        return Response(
            OrderSerializer(
                orders,
                many=True,
            ).data
        )

    @transaction.atomic
    def post(self, request):

        # ----------------------------------------------------
        # DO NOT ACCEPT NEW ORDERS WHEN MARKET IS CLOSED
        # ----------------------------------------------------

        if not is_market_open():
            return Response(
                {
                    "detail":
                        (
                            "The market is currently closed. "
                            "Orders can be placed only during "
                            "normal market hours."
                        )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = CreateOrderSerializer(
            data=request.data
        )

        serializer.is_valid(
            raise_exception=True
        )

        # Ensure portfolio exists.
        get_or_create_portfolio(
            request.user
        )

        # Lock wallet during transaction.
        portfolio = (
            Portfolio.objects
            .select_for_update()
            .get(
                user=request.user
            )
        )

        stock = (
            serializer.validated_data[
                "stock"
            ]
        )

        side = (
            serializer.validated_data[
                "side"
            ]
        )

        quantity = (
            serializer.validated_data[
                "quantity"
            ]
        )

        order_type = (
            serializer.validated_data[
                "order_type"
            ]
        )

        limit_price = (
            serializer.validated_data
            .get(
                "limit_price"
            )
        )

        ltp = Decimal(
            str(
                stock.current_price
            )
        )

        # ====================================================
        # MARKET ORDER
        # ====================================================

        if order_type == Order.MARKET:

            order_value = (
                ltp
                * quantity
            )

            # -------------------------
            # MARKET BUY
            # -------------------------

            if side == Order.BUY:

                if (
                    order_value
                    > portfolio.available_cash
                ):
                    return Response(
                        {
                            "detail":
                                (
                                    "Insufficient virtual cash."
                                ),

                            "available_cash":
                                serialize_decimal(
                                    portfolio.available_cash
                                ),

                            "required_cash":
                                serialize_decimal(
                                    order_value
                                ),
                        },
                        status=(
                            status
                            .HTTP_400_BAD_REQUEST
                        ),
                    )

                portfolio.cash_balance -= (
                    order_value
                )

            # -------------------------
            # MARKET SELL
            # -------------------------

            elif side == Order.SELL:

                available_quantity = (
                    get_available_sell_quantity(
                        portfolio,
                        stock,
                    )
                )

                if (
                    quantity
                    > available_quantity
                ):
                    return Response(
                        {
                            "quantity":
                                (
                                    "Only "
                                    f"{available_quantity} "
                                    "shares are available "
                                    "to sell."
                                )
                        },
                        status=(
                            status
                            .HTTP_400_BAD_REQUEST
                        ),
                    )

                portfolio.cash_balance += (
                    order_value
                )

            portfolio.save(
                update_fields=[
                    "cash_balance",
                    "updated_at",
                ]
            )

            order = Order.objects.create(
                portfolio=portfolio,
                stock=stock,
                side=side,
                order_type=Order.MARKET,
                quantity=quantity,

                limit_price=None,

                execution_price=ltp,

                reserved_amount=Decimal(
                    "0.00"
                ),

                status=Order.EXECUTED,

                executed_at=timezone.now(),

                expires_at=None,
            )

            return Response(
                {
                    "order":
                        OrderSerializer(
                            order
                        ).data,

                    "cash_balance":
                        serialize_decimal(
                            portfolio.cash_balance
                        ),

                    "available_cash":
                        serialize_decimal(
                            portfolio.available_cash
                        ),
                },
                status=(
                    status.HTTP_201_CREATED
                ),
            )

        # ====================================================
        # LIMIT ORDER
        # ====================================================

        expires_at = (
            get_today_market_close()
        )

        # BUY limit:
        # execute when LTP <= limit

        # SELL limit:
        # execute when LTP >= limit

        should_execute_now = (
            (
                side == Order.BUY
                and ltp <= limit_price
            )
            or
            (
                side == Order.SELL
                and ltp >= limit_price
            )
        )

        # ====================================================
        # LIMIT ORDER EXECUTES IMMEDIATELY
        # ====================================================

        if should_execute_now:

            execution_value = (
                ltp
                * quantity
            )

            # -------------------------
            # IMMEDIATE LIMIT BUY
            # -------------------------

            if side == Order.BUY:

                if (
                    execution_value
                    > portfolio.available_cash
                ):
                    return Response(
                        {
                            "detail":
                                (
                                    "Insufficient virtual cash."
                                ),

                            "available_cash":
                                serialize_decimal(
                                    portfolio.available_cash
                                ),

                            "required_cash":
                                serialize_decimal(
                                    execution_value
                                ),
                        },
                        status=(
                            status
                            .HTTP_400_BAD_REQUEST
                        ),
                    )

                portfolio.cash_balance -= (
                    execution_value
                )

            # -------------------------
            # IMMEDIATE LIMIT SELL
            # -------------------------

            elif side == Order.SELL:

                available_quantity = (
                    get_available_sell_quantity(
                        portfolio,
                        stock,
                    )
                )

                if (
                    quantity
                    > available_quantity
                ):
                    return Response(
                        {
                            "quantity":
                                (
                                    "Only "
                                    f"{available_quantity} "
                                    "shares are available "
                                    "to sell."
                                )
                        },
                        status=(
                            status
                            .HTTP_400_BAD_REQUEST
                        ),
                    )

                portfolio.cash_balance += (
                    execution_value
                )

            portfolio.save(
                update_fields=[
                    "cash_balance",
                    "updated_at",
                ]
            )

            order = Order.objects.create(
                portfolio=portfolio,
                stock=stock,
                side=side,
                order_type=Order.LIMIT,

                quantity=quantity,

                limit_price=limit_price,

                # Execution is at current LTP,
                # which may be better than limit.
                execution_price=ltp,

                reserved_amount=Decimal(
                    "0.00"
                ),

                status=Order.EXECUTED,

                executed_at=timezone.now(),

                expires_at=expires_at,
            )

            return Response(
                {
                    "order":
                        OrderSerializer(
                            order
                        ).data,

                    "cash_balance":
                        serialize_decimal(
                            portfolio.cash_balance
                        ),

                    "available_cash":
                        serialize_decimal(
                            portfolio.available_cash
                        ),
                },
                status=(
                    status.HTTP_201_CREATED
                ),
            )

        # ====================================================
        # PENDING LIMIT BUY
        # ====================================================

        if side == Order.BUY:

            # Reserve based on investor's
            # maximum accepted purchase price.
            reserved_amount = (
                limit_price
                * quantity
            )

            if (
                reserved_amount
                > portfolio.available_cash
            ):
                return Response(
                    {
                        "detail":
                            (
                                "Insufficient virtual cash "
                                "for this limit order."
                            ),

                        "available_cash":
                            serialize_decimal(
                                portfolio.available_cash
                            ),

                        "required_cash":
                            serialize_decimal(
                                reserved_amount
                            ),
                    },
                    status=(
                        status
                        .HTTP_400_BAD_REQUEST
                    ),
                )

            portfolio.reserved_cash += (
                reserved_amount
            )

            portfolio.save(
                update_fields=[
                    "reserved_cash",
                    "updated_at",
                ]
            )

            order = Order.objects.create(
                portfolio=portfolio,

                stock=stock,

                side=Order.BUY,

                order_type=Order.LIMIT,

                quantity=quantity,

                limit_price=limit_price,

                execution_price=None,

                reserved_amount=(
                    reserved_amount
                ),

                status=Order.PENDING,

                executed_at=None,

                expires_at=expires_at,
            )

            return Response(
                {
                    "order":
                        OrderSerializer(
                            order
                        ).data,

                    "detail":
                        (
                            "Limit buy order placed successfully. "
                            "It will execute if the market price "
                            "falls to or below your limit price "
                            "before today's session ends."
                        ),

                    "cash_balance":
                        serialize_decimal(
                            portfolio.cash_balance
                        ),

                    "reserved_cash":
                        serialize_decimal(
                            portfolio.reserved_cash
                        ),

                    "available_cash":
                        serialize_decimal(
                            portfolio.available_cash
                        ),
                },
                status=(
                    status.HTTP_201_CREATED
                ),
            )

        # ====================================================
        # PENDING LIMIT SELL
        # ====================================================

        available_quantity = (
            get_available_sell_quantity(
                portfolio,
                stock,
            )
        )

        if (
            quantity
            > available_quantity
        ):
            return Response(
                {
                    "quantity":
                        (
                            "Only "
                            f"{available_quantity} "
                            "shares are available "
                            "to place for sale."
                        )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        order = Order.objects.create(
            portfolio=portfolio,

            stock=stock,

            side=Order.SELL,

            order_type=Order.LIMIT,

            quantity=quantity,

            limit_price=limit_price,

            execution_price=None,

            reserved_amount=Decimal(
                "0.00"
            ),

            status=Order.PENDING,

            executed_at=None,

            expires_at=expires_at,
        )

        return Response(
            {
                "order":
                    OrderSerializer(
                        order
                    ).data,

                "detail":
                    (
                        "Limit sell order placed successfully. "
                        "It will execute if the market price "
                        "rises to or above your limit price "
                        "before today's session ends."
                    ),
            },
            status=(
                status.HTTP_201_CREATED
            ),
        )


# ============================================================
# CANCEL PENDING ORDER
# ============================================================

class OrderCancelView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def post(
        self,
        request,
        pk,
    ):
        portfolio = get_or_create_portfolio(
            request.user
        )

        try:
            order = Order.objects.get(
                pk=pk,
                portfolio=portfolio,
            )

        except Order.DoesNotExist:
            return Response(
                {
                    "detail":
                        "Order not found."
                },
                status=(
                    status.HTTP_404_NOT_FOUND
                ),
            )

        if (
            order.status
            != Order.PENDING
        ):
            return Response(
                {
                    "detail":
                        (
                            "Only pending orders "
                            "can be cancelled."
                        )
                },
                status=(
                    status
                    .HTTP_400_BAD_REQUEST
                ),
            )

        cancel_order(
            order
        )

        order.refresh_from_db()

        return Response(
            OrderSerializer(
                order
            ).data
        )


# ============================================================
# HOLDINGS
# ============================================================

class HoldingsView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        # Ensures completed/expired
        # pending orders are processed.
        process_pending_orders()

        portfolio = get_or_create_portfolio(
            request.user
        )

        holdings = calculate_holdings(
            portfolio
        )

        formatted_holdings = []

        for item in holdings:

            formatted_holdings.append({
                **item,

                "average_price":
                    serialize_decimal(
                        item[
                            "average_price"
                        ]
                    ),

                "invested_value":
                    serialize_decimal(
                        item[
                            "invested_value"
                        ]
                    ),

                "current_price":
                    serialize_decimal(
                        item[
                            "current_price"
                        ]
                    ),

                "current_value":
                    serialize_decimal(
                        item[
                            "current_value"
                        ]
                    ),

                "unrealized_pnl":
                    serialize_decimal(
                        item[
                            "unrealized_pnl"
                        ]
                    ),

                "realized_pnl":
                    serialize_decimal(
                        item[
                            "realized_pnl"
                        ]
                    ),

                "return_percent":
                    serialize_decimal(
                        item[
                            "return_percent"
                        ]
                    ),
            })

        return Response(
            formatted_holdings
        )


# ============================================================
# DASHBOARD
# ============================================================

class DashboardView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):

        process_pending_orders()

        portfolio = get_or_create_portfolio(
            request.user
        )

        performance = (
            calculate_portfolio_performance(
                portfolio
            )
        )

        formatted_holdings = []

        for item in performance[
            "holdings"
        ]:

            formatted_holdings.append({
                **item,

                "average_price":
                    serialize_decimal(
                        item[
                            "average_price"
                        ]
                    ),

                "invested_value":
                    serialize_decimal(
                        item[
                            "invested_value"
                        ]
                    ),

                "current_price":
                    serialize_decimal(
                        item[
                            "current_price"
                        ]
                    ),

                "current_value":
                    serialize_decimal(
                        item[
                            "current_value"
                        ]
                    ),

                "unrealized_pnl":
                    serialize_decimal(
                        item[
                            "unrealized_pnl"
                        ]
                    ),

                "realized_pnl":
                    serialize_decimal(
                        item[
                            "realized_pnl"
                        ]
                    ),

                "return_percent":
                    serialize_decimal(
                        item[
                            "return_percent"
                        ]
                    ),
            })

        recent_orders = (
            Order.objects
            .filter(
                portfolio=portfolio
            )
            .select_related(
                "stock"
            )[:5]
        )

        current_holdings_value = (
            performance[
                "current_value"
            ]
        )

        account_value = (
            portfolio.cash_balance
            + current_holdings_value
        )

        pending_orders_count = (
            Order.objects
            .filter(
                portfolio=portfolio,
                status=Order.PENDING,
            )
            .count()
        )

        return Response({
            "portfolio": {
                "id":
                    portfolio.id,

                "name":
                    portfolio.name,
            },

            "summary": {
                # ----------------------
                # WALLET
                # ----------------------

                "cash_balance":
                    serialize_decimal(
                        portfolio.cash_balance
                    ),

                "reserved_cash":
                    serialize_decimal(
                        portfolio.reserved_cash
                    ),

                "available_cash":
                    serialize_decimal(
                        portfolio.available_cash
                    ),

                # ----------------------
                # INVESTMENTS
                # ----------------------

                "invested_value":
                    serialize_decimal(
                        performance[
                            "invested_value"
                        ]
                    ),

                "current_value":
                    serialize_decimal(
                        current_holdings_value
                    ),

                "account_value":
                    serialize_decimal(
                        account_value
                    ),

                # ----------------------
                # PROFIT / LOSS
                # ----------------------

                "unrealized_pnl":
                    serialize_decimal(
                        performance[
                            "unrealized_pnl"
                        ]
                    ),

                "realized_pnl":
                    serialize_decimal(
                        performance[
                            "realized_pnl"
                        ]
                    ),

                "total_pnl":
                    serialize_decimal(
                        performance[
                            "total_pnl"
                        ]
                    ),

                "return_percent":
                    serialize_decimal(
                        performance[
                            "return_percent"
                        ]
                    ),

                # ----------------------
                # COUNTS
                # ----------------------

                "holdings_count":
                    performance[
                        "holdings_count"
                    ],

                "pending_orders_count":
                    pending_orders_count,
            },

            "holdings":
                formatted_holdings,

            "recent_orders":
                OrderSerializer(
                    recent_orders,
                    many=True,
                ).data,
        })