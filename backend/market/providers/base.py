from abc import ABC, abstractmethod


class MarketDataProvider(ABC):

    @abstractmethod
    def refresh_stocks(
        self,
        stocks,
    ):
        raise NotImplementedError