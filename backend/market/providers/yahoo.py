from decimal import Decimal

import pandas as pd
import yfinance as yf


class YahooFinanceProvider:
    """
    Demo/research market-data provider.

    NSE symbols are converted like:

    TCS -> TCS.NS
    INFY -> INFY.NS
    RELIANCE -> RELIANCE.NS
    """

    def get_yahoo_symbol(
        self,
        stock,
    ):
        if stock.exchange == "NSE":
            return (
                f"{stock.symbol}.NS"
            )

        if stock.exchange == "BSE":
            return (
                f"{stock.symbol}.BO"
            )

        return stock.symbol


    def _decimal(
        self,
        value,
    ):
        if value is None:
            return None

        try:
            if pd.isna(value):
                return None

            return Decimal(
                str(
                    round(
                        float(value),
                        2,
                    )
                )
            )

        except (
            TypeError,
            ValueError,
        ):
            return None


    def refresh_stocks(
        self,
        stocks,
    ):
        stocks = list(stocks)

        if not stocks:
            return []

        yahoo_to_stock = {
            self.get_yahoo_symbol(
                stock
            ): stock
            for stock in stocks
        }

        tickers = list(
            yahoo_to_stock.keys()
        )

        ticker_string = " ".join(
            tickers
        )

        try:
            intraday = yf.download(
                tickers=ticker_string,
                period="1d",
                interval="1m",
                group_by="ticker",
                auto_adjust=False,
                prepost=False,
                threads=True,
                progress=False,
            )

            daily = yf.download(
                tickers=ticker_string,
                period="5d",
                interval="1d",
                group_by="ticker",
                auto_adjust=False,
                prepost=False,
                threads=True,
                progress=False,
            )

        except Exception as error:
            print(
                "Yahoo market-data error:",
                error,
            )

            return []


        updated_stocks = []


        for yahoo_symbol, stock in (
            yahoo_to_stock.items()
        ):

            try:
                # --------------------------------
                # INTRADAY DATA
                # --------------------------------

                if len(tickers) == 1:
                    intraday_frame = (
                        intraday
                    )
                else:
                    intraday_frame = (
                        intraday[
                            yahoo_symbol
                        ]
                    )

                intraday_frame = (
                    intraday_frame
                    .dropna(
                        subset=[
                            "Close"
                        ]
                    )
                )

                if intraday_frame.empty:
                    continue


                latest_row = (
                    intraday_frame
                    .iloc[-1]
                )

                current_price = (
                    self._decimal(
                        latest_row[
                            "Close"
                        ]
                    )
                )

                day_high = (
                    self._decimal(
                        intraday_frame[
                            "High"
                        ].max()
                    )
                )

                day_low = (
                    self._decimal(
                        intraday_frame[
                            "Low"
                        ].min()
                    )
                )


                # --------------------------------
                # DAILY DATA
                # --------------------------------

                previous_close = None

                try:
                    if len(tickers) == 1:
                        daily_frame = (
                            daily
                        )
                    else:
                        daily_frame = (
                            daily[
                                yahoo_symbol
                            ]
                        )

                    daily_frame = (
                        daily_frame
                        .dropna(
                            subset=[
                                "Close"
                            ]
                        )
                    )

                    if len(
                        daily_frame
                    ) >= 2:

                        previous_close = (
                            self._decimal(
                                daily_frame[
                                    "Close"
                                ].iloc[-2]
                            )
                        )

                    elif len(
                        daily_frame
                    ) == 1:

                        previous_close = (
                            self._decimal(
                                daily_frame[
                                    "Close"
                                ].iloc[-1]
                            )
                        )

                except Exception:
                    previous_close = None


                if current_price is None:
                    continue


                stock.current_price = (
                    current_price
                )


                if previous_close is not None:
                    stock.previous_close = (
                        previous_close
                    )


                if day_high is not None:
                    stock.day_high = (
                        day_high
                    )


                if day_low is not None:
                    stock.day_low = (
                        day_low
                    )


                stock.save(
                    update_fields=[
                        "current_price",
                        "previous_close",
                        "day_high",
                        "day_low",
                        "updated_at",
                    ]
                )


                updated_stocks.append(
                    stock.id
                )


            except Exception as error:
                print(
                    (
                        "Failed to update "
                        f"{stock.symbol}:"
                    ),
                    error,
                )


        return updated_stocks