import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useOrders, orderStatuses } from "../context/OrderContext";

function OrderConfirmation() {
  const { id } = useParams(); // the id from the URL /order/:id
  const { getOrder } = useOrders();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const data = await getOrder(id);
        if (active) setOrder(data);
      } catch (err) {
        if (active) setError(err.message);
      }
    }

    load();
    // check for status updates from the kitchen every 5 seconds
    const timer = setInterval(load, 5000);

    // stop checking when the user leaves the page
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id]);

  if (error) {
    return (
      <div className="empty-cart">
        <h2 className="page-title">Order not found</h2>
        <p>{error}</p>
        <Link to="/menu" className="btn">
          Back to Menu
        </Link>
      </div>
    );
  }

  if (!order) {
    return <p className="hint">Loading your order...</p>;
  }

  const currentStep = orderStatuses.indexOf(order.status);

  return (
    <div className="confirmation">
      <h2 className="page-title">Thank you, {order.customer.name}!</h2>
      <p className="confirmation-text">
        Your order <strong>#{order.id}</strong> has been placed for{" "}
        <strong>{order.orderType}</strong>.
      </p>

      {order.status === "Cancelled" ? (
        <p className="form-error">This order was cancelled.</p>
      ) : (
        <div className="status-tracker">
          {orderStatuses.map((status, index) => (
            <div
              key={status}
              className={
                index <= currentStep ? "status-step done" : "status-step"
              }
            >
              <div className="status-dot">{index + 1}</div>
              <span>{status}</span>
            </div>
          ))}
        </div>
      )}

      <div className="order-summary">
        <h3>Order Details</h3>
        {order.items.map((item, index) => (
          <div key={`${item.name}-${index}`} className="summary-row">
            <span>
              {item.quantity} × {item.name}
            </span>
            <span>${(item.price * item.quantity).toFixed(2)}</span>
          </div>
        ))}
        <hr />
        {order.deliveryFee > 0 && (
          <div className="summary-row">
            <span>Delivery fee</span>
            <span>${order.deliveryFee.toFixed(2)}</span>
          </div>
        )}
        <div className="summary-row summary-total">
          <span>Total</span>
          <span>${order.total.toFixed(2)}</span>
        </div>
      </div>

      <Link to="/menu" className="btn">
        Order More
      </Link>
    </div>
  );
}

export default OrderConfirmation;
