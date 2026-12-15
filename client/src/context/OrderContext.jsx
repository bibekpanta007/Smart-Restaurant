import { createContext, useContext, useState, useEffect } from "react";
import { apiRequest } from "../api";
import { useAuth } from "./AuthContext";

const OrderContext = createContext();

// the steps shown in the order tracker
export const orderStatuses = ["Received", "Preparing", "Ready", "Delivered"];
// every status, including Cancelled (used by the admin)
export const allOrderStatuses = [...orderStatuses, "Cancelled"];

// turns an order from the API into the shape our pages use
function formatOrder(order) {
  return {
    id: order.id,
    userId: order.user_id,
    orderType: order.order_type,
    payment: order.payment_method,
    notes: order.notes,
    status: order.status,
    subtotal: order.subtotal,
    deliveryFee: order.delivery_fee,
    total: order.total,
    createdAt: order.created_at,
    customer: {
      name: order.customer_name,
      phone: order.phone,
      address: order.delivery_address,
    },
    items: order.items.map((item) => ({
      id: item.menu_item_id,
      name: item.item_name,
      price: item.unit_price,
      quantity: item.quantity,
    })),
  };
}

export function OrderProvider({ children }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);

  // customers get their own orders, admins get all of them
  async function loadOrders() {
    if (!user) {
      setOrders([]);
      return;
    }
    try {
      const data = await apiRequest("/orders");
      setOrders(data.orders.map(formatOrder));
    } catch {
      setOrders([]);
    }
  }

  // reload whenever a different user logs in or out
  useEffect(() => {
    loadOrders();
  }, [user?.id]);

  // throws an error with the API's message if the order is rejected
  async function placeOrder(details) {
    const data = await apiRequest("/orders", { method: "POST", body: details });
    await loadOrders();
    return formatOrder(data.order);
  }

  async function getOrder(id) {
    const data = await apiRequest(`/orders/${id}`);
    return formatOrder(data.order);
  }

  async function updateOrderStatus(id, status) {
    try {
      await apiRequest(`/orders/${id}/status`, {
        method: "PATCH",
        body: { status },
      });
      await loadOrders();
    } catch (err) {
      alert(err.message);
    }
  }

  return (
    <OrderContext.Provider
      value={{ orders, loadOrders, placeOrder, getOrder, updateOrderStatus }}
    >
      {children}
    </OrderContext.Provider>
  );
}

export function useOrders() {
  return useContext(OrderContext);
}
