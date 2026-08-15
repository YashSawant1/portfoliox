from django.db.models import Q

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from investments.services.orders import (
    process_pending_orders,
)

from market.session import (
    get_market_status,
    is_market_open,
)

from .models import Stock
from .serializers import StockSerializer

from .providers.yahoo import (
    YahooFinanceProvider,
)


# ============================================================
# STOCK LIST
# ============================================================

class StockListView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(self, request):
        search = (
            request
            .query_params
            .get(
                "search",
                "",
            )
            .strip()
        )

        stocks = (
            Stock.objects
            .filter(
                is_active=True
            )
            .order_by(
                "symbol"
            )
        )

        if search:
            stocks = stocks.filter(
                Q(
                    symbol__icontains=
                        search
                )
                |
                Q(
                    name__icontains=
                        search
                )
            )

        return Response({
            "market_status":
                get_market_status(),

            "stocks":
                StockSerializer(
                    stocks,
                    many=True,
                ).data,
        })


# ============================================================
# STOCK DETAIL
# ============================================================

class StockDetailView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def get(
        self,
        request,
        pk,
    ):
        try:
            stock = (
                Stock.objects
                .get(
                    pk=pk,
                    is_active=True,
                )
            )

        except Stock.DoesNotExist:
            return Response(
                {
                    "detail":
                        "Stock not found."
                },
                status=404,
            )

        # Important:
        # This endpoint reads only from
        # PostgreSQL.
        #
        # It does NOT call Yahoo Finance.
        #
        # Therefore StockDetail can render
        # immediately using the last stored LTP.
        return Response({
            "market_status":
                get_market_status(),

            "stock":
                StockSerializer(
                    stock
                ).data,
        })


# ============================================================
# REFRESH ONLY ONE SELECTED STOCK
# ============================================================

class StockRefreshView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def post(
        self,
        request,
        pk,
    ):
        try:
            stock = (
                Stock.objects
                .get(
                    pk=pk,
                    is_active=True,
                )
            )

        except Stock.DoesNotExist:
            return Response(
                {
                    "detail":
                        "Stock not found."
                },
                status=404,
            )

        market_open = (
            is_market_open()
        )

        updated = False

        # ----------------------------------------------------
        # ONLY FETCH YAHOO DATA FOR THIS SELECTED STOCK
        # ----------------------------------------------------

        if market_open:
            provider = (
                YahooFinanceProvider()
            )

            try:
                updated_ids = (
                    provider.refresh_stocks(
                        [stock]
                    )
                )

                updated = (
                    stock.id
                    in updated_ids
                )

                # Reload values written by
                # YahooFinanceProvider.
                stock.refresh_from_db()

            except Exception as error:
                # Do not break the stock page
                # if Yahoo temporarily fails.
                print(
                    (
                        "Selected stock refresh "
                        f"failed for "
                        f"{stock.symbol}:"
                    ),
                    error,
                )

        # ----------------------------------------------------
        # PROCESS PENDING LIMIT ORDERS
        # ----------------------------------------------------

        try:
            order_result = (
                process_pending_orders()
            )

        except Exception as error:
            print(
                "Pending order processing failed:",
                error,
            )

            order_result = {
                "executed": [],
                "expired": [],
            }

        return Response({
            "market_open":
                market_open,

            "market_status":
                get_market_status(),

            "provider":
                "YAHOO_FINANCE",

            "updated":
                updated,

            "orders_executed":
                order_result.get(
                    "executed",
                    [],
                ),

            "orders_expired":
                order_result.get(
                    "expired",
                    [],
                ),

            "stock":
                StockSerializer(
                    stock
                ).data,
        })


# ============================================================
# GENERAL MARKET TICK
# ============================================================

class MarketTickView(APIView):
    permission_classes = [
        IsAuthenticated
    ]

    def post(self, request):
        market_open = (
            is_market_open()
        )

        # IMPORTANT:
        #
        # We deliberately DO NOT do:
        #
        # Stock.objects.filter(is_active=True)
        # provider.refresh_stocks(all_stocks)
        #
        # because that would cause Yahoo to
        # download data for the whole NIFTY 100
        # and make the website slow.
        #
        # Individual quotes are refreshed through:
        #
        # /api/market/stocks/<id>/refresh/

        try:
            order_result = (
                process_pending_orders()
            )

        except Exception as error:
            print(
                "Pending order processing failed:",
                error,
            )

            order_result = {
                "executed": [],
                "expired": [],
            }

        return Response({
            "market_open":
                market_open,

            "market_status":
                get_market_status(),

            "provider":
                "YAHOO_FINANCE",

            "orders_executed":
                order_result.get(
                    "executed",
                    [],
                ),

            "orders_expired":
                order_result.get(
                    "expired",
                    [],
                ),
        })