import {
  ArrowDownRight,
  ArrowUpRight,
  BriefcaseBusiness,
  PieChart as PieIcon,
  WalletCards,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";

import {
  getDashboard,
} from "../services/investments";

import {
  generateMarketTick,
} from "../services/market";

import {
  formatCurrency,
  formatPercent,
} from "../utils/currency";

import {
  getChangeClass,
} from "../utils/calculations";


function Portfolio() {
  const [data, setData] =
    useState(null);

  const [loading, setLoading] =
    useState(true);


  const load =
    async () => {
      try {
        const response =
          await getDashboard();

        setData(response);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };


  useEffect(() => {
    load();

    const interval = setInterval(
      async () => {
        try {
          await generateMarketTick();
          await load();
        } catch (err) {
          console.error(err);
        }
      },
      5000
    );

    return () =>
      clearInterval(interval);
  }, []);


  const holdings =
    data?.holdings || [];

  const summary =
    data?.summary || {};


  const allocation =
    useMemo(() => {
      const values = {};

      holdings.forEach(
        (holding) => {
          const sector =
            holding.sector
            || "Other";

          values[sector] =
            (
              values[sector]
              || 0
            )
            + Number(
              holding.current_value
            );
        }
      );

      return Object.entries(
        values
      ).map(
        ([name, value]) => ({
          name,
          value,
        })
      );

    }, [holdings]);


  if (loading) {
    return (
      <div className="page-container">
        <LoadingSkeleton rows={8} />
      </div>
    );
  }


  return (
    <div className="page-container">

      <section className="page-hero">
        <div>
          <span className="eyebrow">
            YOUR INVESTMENTS
          </span>

          <h1>Portfolio</h1>

          <p>
            Track holdings,
            cost basis and current
            market performance.
          </p>
        </div>
      </section>


      <section className="portfolio-summary-grid">

        <Card className="summary-highlight-card">
          <div className="summary-highlight-icon">
            <BriefcaseBusiness
              size={22}
            />
          </div>

          <span>
            Current value
          </span>

          <strong>
            {formatCurrency(
              summary.current_value
            )}
          </strong>

          <small
            className={
              getChangeClass(
                summary.return_percent
              )
            }
          >
            {Number(
              summary.return_percent
              || 0
            ) >= 0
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

            {formatPercent(
              summary.return_percent
            )}
          </small>
        </Card>


        <Card className="summary-highlight-card">
          <div className="summary-highlight-icon">
            <WalletCards
              size={22}
            />
          </div>

          <span>
            Invested value
          </span>

          <strong>
            {formatCurrency(
              summary.invested_value
            )}
          </strong>

          <small>
            Active cost basis
          </small>
        </Card>


        <Card className="summary-highlight-card">
          <div className="summary-highlight-icon">
            <PieIcon size={22} />
          </div>

          <span>
            Total P&amp;L
          </span>

          <strong
            className={
              getChangeClass(
                summary.total_pnl
              )
            }
          >
            {formatCurrency(
              summary.total_pnl
            )}
          </strong>

          <small>
            Realized + unrealized
          </small>
        </Card>

      </section>


      <section className="portfolio-content-grid">

        <Card className="portfolio-holdings-card">
          <div className="card-heading">
            <div>
              <h2>Holdings</h2>

              <p>
                Current open
                positions.
              </p>
            </div>

            <span className="subtle-badge">
              {holdings.length}
              {" "}
              stocks
            </span>
          </div>


          {holdings.length ? (
            <div className="table-wrapper">

              <table className="data-table">
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Qty</th>
                    <th>Avg.</th>
                    <th>LTP</th>
                    <th>Invested</th>
                    <th>Value</th>
                    <th>P&amp;L</th>
                    <th>Return</th>
                  </tr>
                </thead>

                <tbody>
                  {holdings.map(
                    (holding) => (
                      <tr
                        key={
                          holding.stock_id
                        }
                      >
                        <td>
                          <div className="instrument-cell">
                            <div className="instrument-logo">
                              {
                                holding
                                  .symbol[0]
                              }
                            </div>

                            <div>
                              <strong>
                                {
                                  holding
                                    .symbol
                                }
                              </strong>

                              <span>
                                {
                                  holding
                                    .name
                                }
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>
                          {holding.quantity}
                        </td>

                        <td>
                          {formatCurrency(
                            holding.average_price
                          )}
                        </td>

                        <td>
                          {formatCurrency(
                            holding.current_price
                          )}
                        </td>

                        <td>
                          {formatCurrency(
                            holding.invested_value
                          )}
                        </td>

                        <td>
                          {formatCurrency(
                            holding.current_value
                          )}
                        </td>

                        <td
                          className={
                            getChangeClass(
                              holding.unrealized_pnl
                            )
                          }
                        >
                          {formatCurrency(
                            holding.unrealized_pnl
                          )}
                        </td>

                        <td
                          className={
                            getChangeClass(
                              holding.return_percent
                            )
                          }
                        >
                          {formatPercent(
                            holding.return_percent
                          )}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>

            </div>
          ) : (
            <EmptyState
              title="No holdings"
              description="Buy a stock from Markets to create your first holding."
            />
          )}
        </Card>


        <Card className="portfolio-allocation-card">
          <div className="card-heading">
            <div>
              <h2>
                Allocation
              </h2>

              <p>
                By sector
              </p>
            </div>
          </div>


          {allocation.length ? (
            <>
              <div className="portfolio-pie">
                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >
                  <PieChart>
                    <Pie
                      data={allocation}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={65}
                      outerRadius={100}
                      paddingAngle={3}
                    >
                      {allocation.map(
                        (item, index) => (
                          <Cell
                            key={
                              `${item.name}-${index}`
                            }
                          />
                        )
                      )}
                    </Pie>

                    <Tooltip
                      formatter={(value) =>
                        formatCurrency(
                          value
                        )
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="allocation-list">
                {allocation.map(
                  (item) => (
                    <div
                      className="allocation-row"
                      key={item.name}
                    >
                      <span>
                        {item.name}
                      </span>

                      <strong>
                        {formatCurrency(
                          item.value
                        )}
                      </strong>
                    </div>
                  )
                )}
              </div>
            </>
          ) : (
            <EmptyState
              title="No allocation"
              description="Sector allocation will appear after your first purchase."
            />
          )}
        </Card>

      </section>

    </div>
  );
}


export default Portfolio;