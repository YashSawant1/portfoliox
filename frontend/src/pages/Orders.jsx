import {
  ClipboardList,
  X,
} from "lucide-react";

import {
  useEffect,
  useState,
} from "react";

import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import LoadingSkeleton from "../components/ui/LoadingSkeleton";

import {
  cancelOrder,
  getOrders,
} from "../services/investments";

import {
  formatCurrency,
} from "../utils/currency";


function statusVariant(status) {
  if (
    status === "EXECUTED"
  ) {
    return "success";
  }

  if (
    status === "CANCELLED"
    || status === "EXPIRED"
  ) {
    return "danger";
  }

  return "neutral";
}


function Orders() {
  const [orders, setOrders] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState("");


  const loadOrders =
    async () => {
      try {
        const data =
          await getOrders();

        setOrders(data);
        setError("");
      } catch (err) {
        console.error(err);

        setError(
          "Unable to load orders."
        );
      } finally {
        setLoading(false);
      }
    };


  useEffect(() => {
    loadOrders();

    const interval =
      setInterval(
        loadOrders,
        5000
      );

    return () =>
      clearInterval(interval);

  }, []);


  const handleCancel =
    async (orderId) => {
      try {
        await cancelOrder(
          orderId
        );

        await loadOrders();

      } catch (err) {
        setError(
          err.response?.data?.detail
          || "Unable to cancel order."
        );
      }
    };


  if (loading) {
    return (
      <div className="page-container">
        <LoadingSkeleton
          rows={7}
        />
      </div>
    );
  }


  return (
    <div className="page-container">

      <section className="page-hero">

        <div>
          <span className="eyebrow">
            ORDER BOOK
          </span>

          <h1>
            Orders
          </h1>

          <p>
            Track pending, executed,
            expired and cancelled
            paper-trading orders.
          </p>
        </div>

      </section>


      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}


      <Card>

        <div className="card-heading">

          <div>
            <h2>
              Order history
            </h2>

            <p>
              {orders.length}
              {" "}
              orders
            </p>
          </div>


          <div className="section-icon">
            <ClipboardList
              size={20}
            />
          </div>

        </div>


        {orders.length ? (

          <div className="table-wrapper">

            <table className="data-table">

              <thead>
                <tr>
                  <th>Date</th>
                  <th>Instrument</th>
                  <th>Side</th>
                  <th>Type</th>
                  <th>Qty</th>
                  <th>Limit</th>
                  <th>Execution</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>


              <tbody>

                {orders.map(
                  (order) => (

                    <tr
                      key={
                        order.id
                      }
                    >

                      <td>
                        {new Date(
                          order.created_at
                        ).toLocaleString(
                          "en-IN",
                          {
                            day:
                              "2-digit",
                            month:
                              "short",
                            hour:
                              "2-digit",
                            minute:
                              "2-digit",
                          }
                        )}
                      </td>


                      <td>
                        <strong>
                          {order.symbol}
                        </strong>

                        <div className="table-secondary-text">
                          {order.stock_name}
                        </div>
                      </td>


                      <td>
                        <Badge
                          variant={
                            order.side
                            === "BUY"
                              ? "success"
                              : "danger"
                          }
                        >
                          {order.side}
                        </Badge>
                      </td>


                      <td>
                        {order.order_type}
                      </td>


                      <td>
                        {order.quantity}
                      </td>


                      <td>
                        {order.limit_price
                          ? formatCurrency(
                              order.limit_price
                            )
                          : "—"
                        }
                      </td>


                      <td>
                        {order.execution_price
                          ? formatCurrency(
                              order.execution_price
                            )
                          : "Pending"
                        }
                      </td>


                      <td>
                        <Badge
                          variant={
                            statusVariant(
                              order.status
                            )
                          }
                        >
                          {order.status}
                        </Badge>
                      </td>


                      <td>

                        {order.status
                          === "PENDING"
                          && (
                            <button
                              className="icon-button"
                              title="Cancel order"
                              onClick={() =>
                                handleCancel(
                                  order.id
                                )
                              }
                            >
                              <X
                                size={15}
                              />
                            </button>
                          )
                        }

                      </td>

                    </tr>

                  )
                )}

              </tbody>

            </table>

          </div>

        ) : (

          <EmptyState
            title="No orders yet"
            description="Your market and limit orders will appear here."
          />

        )}

      </Card>

    </div>
  );
}


export default Orders;