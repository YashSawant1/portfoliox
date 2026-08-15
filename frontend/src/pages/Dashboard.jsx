import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ArrowDownRight,
  ArrowUpRight,
  Banknote,
  BriefcaseBusiness,
  CircleDollarSign,
  Landmark,
  TrendingUp,
  WalletCards,
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../components/ui/Card";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";
import EmptyState from "../components/ui/EmptyState";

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


function Dashboard() {
  const [dashboard, setDashboard] =
    useState(null);

  const [
    marketStatus,
    setMarketStatus,
  ] = useState("CLOSED");

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  const loadDashboard =
    async () => {
      try {
        const data =
          await getDashboard();

        setDashboard(data);

        setError("");
      } catch (err) {
        console.error(
          "Dashboard load error:",
          err
        );

        setError(
          "Unable to load dashboard."
        );
      } finally {
        setLoading(false);
      }
    };


  const refreshMarketAndDashboard =
    async () => {
      try {
        const tick =
          await generateMarketTick();

        setMarketStatus(
          tick.market_status
          || "CLOSED"
        );

        await loadDashboard();

      } catch (err) {
        console.error(
          "Market refresh failed:",
          err
        );

        await loadDashboard();
      }
    };


  useEffect(() => {
      loadDashboard();
  }, []);


  const holdings =
    dashboard?.holdings || [];

  const summary =
    dashboard?.summary || {};


  const cashBalance =
    Number(
      summary.cash_balance
      || 0
    );

  const availableCash =
    Number(
      summary.available_cash
      ?? summary.cash_balance
      ?? 0
    );

  const reservedCash =
    Number(
      summary.reserved_cash
      || 0
    );

  const investedValue =
    Number(
      summary.invested_value
      || 0
    );

  const currentValue =
    Number(
      summary.current_value
      || 0
    );

  const accountValue =
    Number(
      summary.account_value
      || 0
    );

  const unrealizedPnl =
    Number(
      summary.unrealized_pnl
      || 0
    );

  const realizedPnl =
    Number(
      summary.realized_pnl
      || 0
    );

  const returnPercent =
    Number(
      summary.return_percent
      || 0
    );

  const pendingOrders =
    Number(
      summary.pending_orders_count
      || 0
    );


  const allocationData =
    useMemo(() => {
      const sectorMap = {};

      holdings.forEach(
        (holding) => {
          const sector =
            holding.sector
            || "Other";

          sectorMap[sector] =
            (
              sectorMap[sector]
              || 0
            )
            + Number(
              holding.current_value
              || 0
            );
        }
      );

      return Object.entries(
        sectorMap
      ).map(
        ([name, value]) => ({
          name,
          value,
        })
      );
    }, [holdings]);


  const performanceData =
    useMemo(() => {
      if (!holdings.length) {
        return [];
      }

      return holdings.map(
        (holding) => ({
          name:
            holding.symbol,

          invested:
            Number(
              holding.invested_value
              || 0
            ),

          current:
            Number(
              holding.current_value
              || 0
            ),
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


  const marketOpen =
    marketStatus === "OPEN";


  return (
    <div className="page-container">

      <section className="page-hero">

        <div>
          <span className="eyebrow">
            PAPER TRADING ACCOUNT
          </span>

          <h1>
            Portfolio Dashboard
          </h1>

          <p>
            Track virtual cash,
            holdings and market-derived
            portfolio performance.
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


      <Card className="account-value-card">

        <div className="account-value-left">

          <div className="account-value-icon">
            <Landmark size={24} />
          </div>


          <div>
            <span>
              Total Account Value
            </span>

            <strong>
              {formatCurrency(
                accountValue
              )}
            </strong>

            <small>
              Virtual cash + current
              holdings value
            </small>
          </div>

        </div>


        <div className="account-value-cash">

          <span>
            Available to invest
          </span>

          <strong>
            {formatCurrency(
              availableCash
            )}
          </strong>

          {reservedCash > 0 && (
            <small>
              {formatCurrency(
                reservedCash
              )}
              {" "}
              reserved for pending orders
            </small>
          )}

        </div>

      </Card>


      <section className="stats-grid">

        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Available Cash
            </span>

            <div className="stat-icon">
              <Banknote size={19} />
            </div>
          </div>

          <strong>
            {formatCurrency(
              availableCash
            )}
          </strong>

          <small>
            Virtual buying power
          </small>

        </Card>


        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Total Cash
            </span>

            <div className="stat-icon">
              <WalletCards size={19} />
            </div>
          </div>

          <strong>
            {formatCurrency(
              cashBalance
            )}
          </strong>

          <small>
            Includes reserved cash
          </small>

        </Card>


        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Invested Value
            </span>

            <div className="stat-icon">
              <BriefcaseBusiness
                size={19}
              />
            </div>
          </div>

          <strong>
            {formatCurrency(
              investedValue
            )}
          </strong>

          <small>
            Cost basis of open holdings
          </small>

        </Card>


        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Holdings Value
            </span>

            <div className="stat-icon">
              <TrendingUp size={19} />
            </div>
          </div>

          <strong>
            {formatCurrency(
              currentValue
            )}
          </strong>

          <small>
            Current market value
          </small>

        </Card>


        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Unrealized P&amp;L
            </span>

            <div className="stat-icon">
              <TrendingUp size={19} />
            </div>
          </div>

          <strong
            className={
              getChangeClass(
                unrealizedPnl
              )
            }
          >
            {formatCurrency(
              unrealizedPnl
            )}
          </strong>

          <small
            className={
              getChangeClass(
                returnPercent
              )
            }
          >

            {returnPercent >= 0
              ? (
                <ArrowUpRight
                  size={14}
                  className="inline-icon"
                />
              )
              : (
                <ArrowDownRight
                  size={14}
                  className="inline-icon"
                />
              )
            }

            {formatPercent(
              returnPercent
            )}

          </small>

        </Card>


        <Card className="stat-card">

          <div className="stat-card-top">
            <span>
              Realized P&amp;L
            </span>

            <div className="stat-icon">
              <CircleDollarSign
                size={19}
              />
            </div>
          </div>

          <strong
            className={
              getChangeClass(
                realizedPnl
              )
            }
          >
            {formatCurrency(
              realizedPnl
            )}
          </strong>

          <small>
            Profit/loss already booked
          </small>

        </Card>

      </section>


      {pendingOrders > 0 && (

        <div className="alert">

          {pendingOrders}
          {" "}
          limit order
          {pendingOrders !== 1
            ? "s are"
            : " is"
          }
          {" "}
          currently pending.

          {reservedCash > 0 && (
            <>
              {" "}
              {formatCurrency(
                reservedCash
              )}
              {" "}
              of virtual cash is reserved.
            </>
          )}

        </div>

      )}


      <section className="dashboard-grid">

        <Card className="chart-card">

          <div className="card-heading">
            <div>
              <h2>
                Portfolio Performance
              </h2>

              <p>
                Cost basis compared with
                current holdings value.
              </p>
            </div>
          </div>


          {performanceData.length ? (

            <div className="chart-container">

              <ResponsiveContainer
                width="100%"
                height="100%"
              >

                <AreaChart
                  data={performanceData}
                  margin={{
                    top: 10,
                    right: 10,
                    left: 0,
                    bottom: 0,
                  }}
                >

                  <defs>

                    <linearGradient
                      id="currentGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >

                      <stop
                        offset="5%"
                        stopColor="#16a085"
                        stopOpacity={0.2}
                      />

                      <stop
                        offset="95%"
                        stopColor="#16a085"
                        stopOpacity={0}
                      />

                    </linearGradient>

                  </defs>


                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />


                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                  />


                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={75}
                  />


                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(
                        value
                      )
                    }
                  />


                  <Area
                    type="monotone"
                    dataKey="invested"
                    name="Invested"
                    stroke="#94a3b8"
                    fill="transparent"
                    strokeWidth={2}
                  />


                  <Area
                    type="monotone"
                    dataKey="current"
                    name="Current Value"
                    stroke="#16a085"
                    fill="url(#currentGradient)"
                    strokeWidth={2.5}
                  />

                </AreaChart>

              </ResponsiveContainer>

            </div>

          ) : (

            <EmptyState
              title="No investments yet"
              description="You have ₹1,00,000 in virtual cash. Visit Markets to place your first paper-trading order."
            />

          )}

        </Card>


        <Card className="allocation-card">

          <div className="card-heading">

            <div>
              <h2>
                Sector Allocation
              </h2>

              <p>
                Current holdings
                distribution.
              </p>
            </div>

          </div>


          {allocationData.length ? (

            <>

              <div className="allocation-chart">

                <ResponsiveContainer
                  width="100%"
                  height="100%"
                >

                  <PieChart>

                    <Pie
                      data={
                        allocationData
                      }
                      dataKey="value"
                      nameKey="name"
                      innerRadius={62}
                      outerRadius={90}
                      paddingAngle={3}
                    >

                      {allocationData.map(
                        (entry, index) => (
                          <Cell
                            key={
                              `${entry.name}-${index}`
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

                {allocationData.map(
                  (item) => (

                    <div
                      key={item.name}
                      className="allocation-row"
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
              title="No allocation yet"
              description="Sector allocation will appear after you purchase stocks."
            />

          )}

        </Card>

      </section>


      <Card className="holdings-card">

        <div className="card-heading">

          <div>
            <h2>
              Your Holdings
            </h2>

            <p>
              Current open
              paper-trading positions.
            </p>
          </div>


          <span className="subtle-badge">
            {summary.holdings_count || 0}
            {" "}
            holdings
          </span>

        </div>


        {holdings.length ? (

          <div className="table-wrapper">

            <table className="data-table">

              <thead>
                <tr>
                  <th>Instrument</th>
                  <th>Qty</th>
                  <th>Avg. Price</th>
                  <th>LTP</th>
                  <th>Invested</th>
                  <th>Current Value</th>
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
                                .symbol?.[0]
                            }
                          </div>


                          <div>
                            <strong>
                              {holding.symbol}
                            </strong>

                            <span>
                              {holding.name}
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
            title="Your portfolio is empty"
            description="You have ₹1,00,000 virtual cash available. Visit Markets and place your first paper-trading order."
          />

        )}

      </Card>


      <div className="paper-trading-disclaimer">
        PortfolioX is a paper-trading
        simulator. Virtual balances,
        holdings and orders do not
        represent real money or real
        demat holdings.
      </div>

    </div>
  );
}


export default Dashboard;