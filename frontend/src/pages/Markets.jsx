import {
  ArrowDownRight,
  ArrowUpRight,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import Card from "../components/ui/Card";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";
import EmptyState from "../components/ui/EmptyState";

import {
  generateMarketTick,
  getStocks,
} from "../services/market";

import {
  formatCurrency,
  formatPercent,
} from "../utils/currency";

import {
  getChangeClass,
} from "../utils/calculations";


function Markets() {
  const navigate =
    useNavigate();

  const [stocks, setStocks] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [sector, setSector] =
    useState("ALL");

  const [
    marketStatus,
    setMarketStatus,
  ] = useState("CLOSED");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  const loadStocks =
    async () => {
      try {
        const data =
          await getStocks();

        setStocks(
          data.stocks || []
        );

        setMarketStatus(
          data.market_status
          || "CLOSED"
        );

        setError("");
      } catch (err) {
        console.error(
          "Unable to load market data:",
          err
        );

        setError(
          "Unable to load market data."
        );
      } finally {
        setLoading(false);
      }
    };


  const refreshMarket =
    async () => {
      try {
        const tick =
          await generateMarketTick();

        setMarketStatus(
          tick.market_status
          || "CLOSED"
        );

        setStocks(
          tick.stocks || []
        );
      } catch (err) {
        console.error(
          "Market refresh failed:",
          err
        );
      }
    };


  useEffect(() => {
      loadStocks();
  }, []);


  const sectors =
    useMemo(() => {
      const values =
        new Set(
          stocks
            .map(
              (stock) =>
                stock.sector
            )
            .filter(Boolean)
        );

      return [
        "ALL",
        ...values,
      ];
    }, [stocks]);


  const filteredStocks =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();

      return stocks.filter(
        (stock) => {
          const matchesSearch =
            !query
            || stock.symbol
              .toLowerCase()
              .includes(query)
            || stock.name
              .toLowerCase()
              .includes(query);

          const matchesSector =
            sector === "ALL"
            || stock.sector === sector;

          return (
            matchesSearch
            && matchesSector
          );
        }
      );
    }, [
      stocks,
      search,
      sector,
    ]);


  if (loading) {
    return (
      <div className="page-container">
        <LoadingSkeleton rows={8} />
      </div>
    );
  }


  const marketOpen =
    marketStatus === "OPEN";


  return (
    <div className="page-container">

      <section className="page-hero">

        <div>
          <span className="eyebrow">
            EQUITY MARKET
          </span>

          <h1>
            Markets
          </h1>

          <p>
            Explore available stocks
            using market-derived prices
            and place paper-trading
            orders.
          </p>
        </div>


        <div
          className={
            marketOpen
              ? "market-status"
              : "market-status market-closed"
          }
        >
          <span
            className={
              marketOpen
                ? "market-dot"
                : "market-dot market-dot-closed"
            }
          />

          {marketOpen
            ? "Market Open"
            : "Market Closed • Last LTP"
          }
        </div>

      </section>


      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}


      <Card className="market-toolbar">

        <div className="search-box">
          <Search size={19} />

          <input
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value
              )
            }
            placeholder="Search stocks or companies"
          />
        </div>


        <div className="market-filter">
          <SlidersHorizontal
            size={18}
          />

          <select
            value={sector}
            onChange={(event) =>
              setSector(
                event.target.value
              )
            }
          >
            {sectors.map(
              (item) => (
                <option
                  value={item}
                  key={item}
                >
                  {item === "ALL"
                    ? "All sectors"
                    : item
                  }
                </option>
              )
            )}
          </select>
        </div>

      </Card>


      <Card className="market-table-card">

        <div className="card-heading">
          <div>
            <h2>
              Stocks
            </h2>

            <p>
              {filteredStocks.length}
              {" "}
              instruments available
            </p>
          </div>
        </div>


        {filteredStocks.length ? (
          <div className="table-wrapper">

            <table className="data-table market-table">

              <thead>
                <tr>
                  <th>Company</th>
                  <th>Sector</th>
                  <th>LTP</th>
                  <th>Change</th>
                  <th>Day high</th>
                  <th>Day low</th>
                  <th />
                </tr>
              </thead>


              <tbody>

                {filteredStocks.map(
                  (stock) => {
                    const change =
                      Number(
                        stock.change || 0
                      );

                    const changePercent =
                      Number(
                        stock.change_percent
                        || 0
                      );

                    return (
                      <tr
                        key={stock.id}
                        className="clickable-row"
                        onClick={() =>
                          navigate(
                            `/markets/${stock.id}`
                          )
                        }
                      >

                        <td>
                          <div className="instrument-cell">

                            <div className="instrument-logo">
                              {stock.symbol?.[0]}
                            </div>

                            <div>
                              <strong>
                                {stock.symbol}
                              </strong>

                              <span>
                                {stock.name}
                              </span>
                            </div>

                          </div>
                        </td>


                        <td>
                          <span className="subtle-badge">
                            {stock.sector}
                          </span>
                        </td>


                        <td>
                          <strong>
                            {formatCurrency(
                              stock.current_price
                            )}
                          </strong>
                        </td>


                        <td
                          className={
                            getChangeClass(
                              change
                            )
                          }
                        >
                          <div className="market-change">

                            {change >= 0
                              ? (
                                <ArrowUpRight
                                  size={15}
                                />
                              )
                              : (
                                <ArrowDownRight
                                  size={15}
                                />
                              )
                            }

                            <span>
                              {formatCurrency(
                                change
                              )}
                            </span>

                            <small>
                              {formatPercent(
                                changePercent
                              )}
                            </small>

                          </div>
                        </td>


                        <td>
                          {formatCurrency(
                            stock.day_high
                          )}
                        </td>


                        <td>
                          {formatCurrency(
                            stock.day_low
                          )}
                        </td>


                        <td>
                          <button
                            className="table-action-button"
                            onClick={(event) => {
                              event.stopPropagation();

                              navigate(
                                `/markets/${stock.id}`
                              );
                            }}
                          >
                            View
                          </button>
                        </td>

                      </tr>
                    );
                  }
                )}

              </tbody>

            </table>

          </div>
        ) : (
          <EmptyState
            title="No stocks found"
            description="Try changing your search or sector filter."
          />
        )}

      </Card>

    </div>
  );
}


export default Markets;