import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Clock3,
  TrendingUp,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import Card from "../components/ui/Card";
import Modal from "../components/ui/Modal";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";

import {
  getStock,
  refreshStock,
} from "../services/market";

import {
  createOrder,
  getHoldings,
} from "../services/investments";

import {
  formatCurrency,
  formatPercent,
} from "../utils/currency";

import {
  getChangeClass,
} from "../utils/calculations";


function StockDetail() {
  const { id } =
    useParams();

  const navigate =
    useNavigate();


  // =========================================================
  // STATE
  // =========================================================

  const [stock, setStock] =
    useState(null);

  const [holdings, setHoldings] =
    useState([]);

  const [history, setHistory] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [
    quoteRefreshing,
    setQuoteRefreshing,
  ] = useState(false);

  const [
    marketStatus,
    setMarketStatus,
  ] = useState("CLOSED");


  // =========================================================
  // ORDER STATE
  // =========================================================

  const [
    tradeOpen,
    setTradeOpen,
  ] = useState(false);

  const [side, setSide] =
    useState("BUY");

  const [
    orderType,
    setOrderType,
  ] = useState("MARKET");

  const [
    quantity,
    setQuantity,
  ] = useState(1);

  const [
    limitPrice,
    setLimitPrice,
  ] = useState("");

  const [
    submitting,
    setSubmitting,
  ] = useState(false);

  const [
    tradeError,
    setTradeError,
  ] = useState("");

  const [
    success,
    setSuccess,
  ] = useState("");


  // =========================================================
  // ADD PRICE TO LOCAL CHART
  // =========================================================

  const addPriceToHistory =
    (stockData) => {

      if (!stockData) {
        return;
      }

      setHistory(
        (current) => {

          const price =
            Number(
              stockData.current_price
              || 0
            );


          /*
           * Don't add duplicate points
           * when the market is closed or
           * Yahoo returns the same minute.
           */

          const last =
            current[
              current.length - 1
            ];


          if (
            last
            && Number(
              last.price
            ) === price
          ) {
            return current;
          }


          const next = [
            ...current,
            {
              time:
                new Date()
                  .toLocaleTimeString(
                    "en-IN",
                    {
                      hour:
                        "2-digit",

                      minute:
                        "2-digit",

                      second:
                        "2-digit",
                    }
                  ),

              price,
            },
          ];


          return next.slice(
            -25
          );
        }
      );
    };


  // =========================================================
  // FAST INITIAL PAGE LOAD
  //
  // PostgreSQL only.
  // NO Yahoo request here.
  // =========================================================

  const loadStoredData =
    async () => {

      try {

        const [
          stockResponse,
          holdingData,
        ] = await Promise.all([
          getStock(id),
          getHoldings(),
        ]);


        const stockData =
          stockResponse.stock;


        setStock(
          stockData
        );


        setHoldings(
          holdingData || []
        );


        setMarketStatus(
          stockResponse
            .market_status
          || "CLOSED"
        );


        addPriceToHistory(
          stockData
        );


      } catch (error) {

        console.error(
          "Unable to load stock:",
          error
        );


      } finally {

        setLoading(false);

      }
    };


  // =========================================================
  // REFRESH ONLY SELECTED STOCK
  //
  // Yahoo request happens here.
  // =========================================================

  const refreshSelectedStock =
    async () => {

      try {

        setQuoteRefreshing(
          true
        );


        const response =
          await refreshStock(
            id
          );


        setMarketStatus(
          response
            .market_status
          || "CLOSED"
        );


        if (
          response.stock
        ) {

          setStock(
            response.stock
          );


          addPriceToHistory(
            response.stock
          );

        }


      } catch (error) {

        console.error(
          "Selected stock refresh failed:",
          error
        );


      } finally {

        setQuoteRefreshing(
          false
        );

      }
    };


  // =========================================================
  // PAGE INITIALIZATION
  // =========================================================

  useEffect(() => {

    let active = true;


    const initialize =
      async () => {

        /*
         * STEP 1
         *
         * Immediately display database
         * values.
         */

        await loadStoredData();


        if (!active) {
          return;
        }


        /*
         * STEP 2
         *
         * Refresh ONLY this company's
         * market quote.
         */

        await refreshSelectedStock();

      };


    initialize();


    /*
     * Yahoo data is 1-minute based,
     * so once per minute is enough.
     */

    const interval =
      setInterval(
        () => {

          if (active) {
            refreshSelectedStock();
          }

        },
        60000
      );


    return () => {

      active = false;

      clearInterval(
        interval
      );

    };

  }, [id]);


  // =========================================================
  // CURRENT HOLDING
  // =========================================================

  const existingHolding =
    useMemo(() => {

      return holdings.find(
        (holding) =>

          Number(
            holding.stock_id
          )
          ===
          Number(id)
      );

    }, [
      holdings,
      id,
    ]);


  // =========================================================
  // ORDER VALUE
  // =========================================================

  const estimatedPrice =
    orderType === "LIMIT"

      ? Number(
          limitPrice || 0
        )

      : Number(
          stock?.current_price
          || 0
        );


  const estimatedValue =
    estimatedPrice
    * Number(
      quantity || 0
    );


  const marketOpen =
    marketStatus === "OPEN";


  // =========================================================
  // OPEN TRADE MODAL
  // =========================================================

  const openTrade =
    (selectedSide) => {

      if (!marketOpen) {
        return;
      }


      setSide(
        selectedSide
      );


      setOrderType(
        "MARKET"
      );


      setQuantity(1);


      setLimitPrice("");


      setTradeError("");


      setSuccess("");


      setTradeOpen(true);

    };


  // =========================================================
  // SUBMIT ORDER
  // =========================================================

  const submitTrade =
    async (event) => {

      event.preventDefault();


      setSubmitting(true);

      setTradeError("");

      setSuccess("");


      try {

        /*
         * Refresh selected LTP immediately
         * before order submission.
         */

        const latest =
          await refreshStock(
            id
          );


        if (
          latest.stock
        ) {

          setStock(
            latest.stock
          );

        }


        const payload = {

          stock:
            Number(id),

          side,

          quantity:
            Number(quantity),

          order_type:
            orderType,
        };


        if (
          orderType
          === "LIMIT"
        ) {

          payload.limit_price =
            Number(
              limitPrice
            );

        }


        const response =
          await createOrder(
            payload
          );


        const order =
          response.order;


        if (
          order?.status
          === "PENDING"
        ) {

          setSuccess(
            "Limit order placed successfully. It will execute if your target price is reached before market close."
          );

        } else {

          setSuccess(
            `${side} order executed at ${formatCurrency(
              order?.execution_price
            )}.`
          );

        }


        /*
         * Reload holdings after execution.
         */

        const holdingData =
          await getHoldings();


        setHoldings(
          holdingData || []
        );


        setTimeout(
          () => {

            setTradeOpen(false);

            setSuccess("");

          },
          1800
        );


      } catch (error) {

        const data =
          error.response?.data;


        setTradeError(
          data?.quantity
          || data?.detail
          || data
            ?.limit_price?.[0]
          || "Unable to place order."
        );


      } finally {

        setSubmitting(false);

      }

    };


  // =========================================================
  // LOADING
  // =========================================================

  if (
    loading
    || !stock
  ) {

    return (
      <div className="page-container">

        <LoadingSkeleton
          rows={7}
        />

      </div>
    );

  }


  // =========================================================
  // MARKET CHANGE
  // =========================================================

  const change =
    Number(
      stock.change || 0
    );


  const percent =
    Number(
      stock.change_percent
      || 0
    );


  // =========================================================
  // RENDER
  // =========================================================

  return (

    <div className="page-container">

      {/* -------------------------------- */}
      {/* BACK */}
      {/* -------------------------------- */}

      <button
        className="back-button"
        onClick={() =>
          navigate(
            "/markets"
          )
        }
      >

        <ArrowLeft
          size={17}
        />

        Markets

      </button>


      {/* -------------------------------- */}
      {/* HEADER */}
      {/* -------------------------------- */}

      <section className="stock-detail-header">

        <div className="stock-title-group">

          <div className="instrument-logo instrument-logo-large">

            {stock.symbol?.[0]}

          </div>


          <div>

            <div className="stock-symbol-line">

              <h1>
                {stock.symbol}
              </h1>


              <span className="exchange-badge">
                {stock.exchange}
              </span>

            </div>


            <p>
              {stock.name}
            </p>

          </div>

        </div>


        <div className="stock-price-block">

          <strong>

            {formatCurrency(
              stock.current_price
            )}

          </strong>


          <span
            className={
              getChangeClass(
                change
              )
            }
          >

            {change >= 0
              ? (
                  <ArrowUpRight
                    size={17}
                  />
                )
              : (
                  <ArrowDownRight
                    size={17}
                  />
                )
            }


            {formatCurrency(
              change
            )}

            {" "}

            {formatPercent(
              percent
            )}

          </span>


          <div
            className={
              marketOpen

                ? "market-status"

                : (
                    "market-status "
                    + "market-closed"
                  )
            }
          >

            <span
              className={
                marketOpen

                  ? "market-dot"

                  : (
                      "market-dot "
                      + "market-dot-closed"
                    )
              }
            />


            {marketOpen
              ? (
                  quoteRefreshing
                    ? "Updating LTP..."
                    : "Market Open"
                )
              : "Market Closed • Last LTP"
            }

          </div>

        </div>

      </section>


      {/* -------------------------------- */}
      {/* MAIN */}
      {/* -------------------------------- */}

      <section className="stock-layout">

        {/* PRICE CHART */}

        <Card className="stock-chart-card">

          <div className="card-heading">

            <div>

              <h2>
                Price Movement
              </h2>


              <p>
                Selected stock's recent
                market-derived LTP
                updates.
              </p>

            </div>

          </div>


          <div className="stock-price-chart">

            <ResponsiveContainer
              width="100%"
              height="100%"
            >

              <AreaChart
                data={history}
              >

                <defs>

                  <linearGradient
                    id="stockGradient"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >

                    <stop
                      offset="5%"
                      stopColor="#0f9f7f"
                      stopOpacity={0.2}
                    />


                    <stop
                      offset="95%"
                      stopColor="#0f9f7f"
                      stopOpacity={0}
                    />

                  </linearGradient>

                </defs>


                <XAxis
                  dataKey="time"
                  axisLine={false}
                  tickLine={false}
                  minTickGap={45}
                />


                <YAxis
                  domain={[
                    "dataMin - 5",
                    "dataMax + 5",
                  ]}
                  hide
                />


                <Tooltip
                  formatter={
                    (value) =>
                      formatCurrency(
                        value
                      )
                  }
                />


                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#0f9f7f"
                  strokeWidth={2.5}
                  fill="url(#stockGradient)"
                />

              </AreaChart>

            </ResponsiveContainer>

          </div>

        </Card>


        {/* SIDE COLUMN */}

        <div className="stock-side-column">


          {/* TRADE */}

          <Card className="trade-card">

            <div className="trade-icon">

              <TrendingUp
                size={22}
              />

            </div>


            <h2>
              Trade {stock.symbol}
            </h2>


            <p>
              Market orders execute at
              the latest fetched LTP.
              Limit orders wait for your
              target price.
            </p>


            {!marketOpen && (

              <div className="alert alert-error">

                <Clock3
                  size={16}
                />

                Market is closed.
                New orders are disabled.

              </div>

            )}


            <div className="trade-actions">

              <button
                className="btn btn-primary"
                disabled={!marketOpen}
                onClick={() =>
                  openTrade(
                    "BUY"
                  )
                }
              >
                Buy
              </button>


              <button
                className="btn btn-outline-danger"
                disabled={!marketOpen}
                onClick={() =>
                  openTrade(
                    "SELL"
                  )
                }
              >
                Sell
              </button>

            </div>

          </Card>


          {/* MARKET INFO */}

          <Card>

            <div className="card-heading">

              <div>

                <h2>
                  Market Information
                </h2>

              </div>

            </div>


            <div className="metric-list">

              <div>

                <span>
                  Previous close
                </span>

                <strong>

                  {formatCurrency(
                    stock.previous_close
                  )}

                </strong>

              </div>


              <div>

                <span>
                  Day high
                </span>

                <strong>

                  {formatCurrency(
                    stock.day_high
                  )}

                </strong>

              </div>


              <div>

                <span>
                  Day low
                </span>

                <strong>

                  {formatCurrency(
                    stock.day_low
                  )}

                </strong>

              </div>


              <div>

                <span>
                  Sector
                </span>

                <strong>
                  {stock.sector || "—"}
                </strong>

              </div>


              <div>

                <span>
                  Exchange
                </span>

                <strong>
                  {stock.exchange}
                </strong>

              </div>

            </div>

          </Card>


          {/* HOLDING */}

          {existingHolding && (

            <Card>

              <div className="holding-mini-header">

                <Building2
                  size={20}
                />

                Your Holding

              </div>


              <div className="metric-list">

                <div>

                  <span>
                    Quantity
                  </span>

                  <strong>
                    {
                      existingHolding
                        .quantity
                    }
                  </strong>

                </div>


                <div>

                  <span>
                    Average Price
                  </span>

                  <strong>

                    {formatCurrency(
                      existingHolding
                        .average_price
                    )}

                  </strong>

                </div>


                <div>

                  <span>
                    Current Value
                  </span>

                  <strong>

                    {formatCurrency(
                      existingHolding
                        .current_value
                    )}

                  </strong>

                </div>

              </div>

            </Card>

          )}

        </div>

      </section>


      {/* -------------------------------- */}
      {/* TRADE MODAL */}
      {/* -------------------------------- */}

      <Modal
        open={tradeOpen}
        title={
          `${side === "BUY"
            ? "Buy"
            : "Sell"
          } ${stock.symbol}`
        }
        onClose={() =>
          setTradeOpen(false)
        }
      >

        <form
          className="trade-modal-form"
          onSubmit={
            submitTrade
          }
        >

          <div className="order-price-panel">

            <span>
              Current LTP
            </span>

            <strong>

              {formatCurrency(
                stock.current_price
              )}

            </strong>

          </div>


          <label className="field">

            <span className="field-label">
              Order Type
            </span>


            <select
              className="input"
              value={orderType}
              onChange={
                (event) =>
                  setOrderType(
                    event.target.value
                  )
              }
            >

              <option value="MARKET">
                Market
              </option>

              <option value="LIMIT">
                Limit
              </option>

            </select>

          </label>


          {orderType === "LIMIT" && (

            <label className="field">

              <span className="field-label">

                {side === "BUY"
                  ? "Maximum Buy Price"
                  : "Minimum Sell Price"
                }

              </span>


              <input
                className="input"
                type="number"
                min="0.01"
                step="0.01"
                value={limitPrice}
                onChange={
                  (event) =>
                    setLimitPrice(
                      event.target.value
                    )
                }
                placeholder={
                  side === "BUY"
                    ? "Buy at or below this price"
                    : "Sell at or above this price"
                }
                required
              />

            </label>

          )}


          <label className="field">

            <span className="field-label">
              Quantity
            </span>


            <input
              className="input"
              type="number"
              min="1"
              value={quantity}
              onChange={
                (event) =>
                  setQuantity(
                    event.target.value
                  )
              }
              required
            />

          </label>


          {side === "SELL" && (

            <div className="order-holding-info">

              Currently owned:{" "}

              <strong>

                {existingHolding
                  ?.quantity
                  || 0
                }

              </strong>

            </div>

          )}


          <div className="order-summary">

            <span>

              {orderType === "LIMIT"
                ? "Limit Order Value"
                : "Estimated Order Value"
              }

            </span>


            <strong>

              {formatCurrency(
                estimatedValue
              )}

            </strong>

          </div>


          {orderType === "LIMIT" && (

            <div className="alert">

              DAY limit order:
              if your target price is
              not reached before market
              close, the order expires.

            </div>

          )}


          {tradeError && (

            <div className="alert alert-error">

              {tradeError}

            </div>

          )}


          {success && (

            <div className="alert alert-success">

              {success}

            </div>

          )}


          <button
            className={
              side === "BUY"

                ? (
                    "btn btn-primary "
                    + "full-width"
                  )

                : (
                    "btn btn-danger "
                    + "full-width"
                  )
            }
            disabled={
              submitting
              || !marketOpen
            }
          >

            {submitting
              ? "Placing order..."

              : orderType === "LIMIT"

                ? `Place ${side} Limit Order`

                : `${side} at Market`
            }

          </button>

        </form>

      </Modal>

    </div>
  );
}


export default StockDetail;