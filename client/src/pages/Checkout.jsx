import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useOrders } from "../context/OrderContext";
import { useAuth } from "../context/AuthContext";

const DELIVERY_FEE = 4.99;

function Checkout() {
  const { cartItems, totalPrice, clearCart } = useCart();
  const { placeOrder } = useOrders();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    phone: "",
    orderType: "pickup",
    address: "",
    payment: "card",
    notes: "",
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = form.orderType === "delivery" ? DELIVERY_FEE : 0;
  const total = totalPrice + deliveryFee;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
  }

  function validate() {
    const newErrors = {};
    if (form.phone.replace(/\D/g, "").length !== 10) {
      newErrors.phone = "Please enter a valid 10-digit phone number.";
    }
    if (form.orderType === "delivery" && form.address.trim() === "") {
      newErrors.address = "Please enter a delivery address.";
    }
    return newErrors;
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const newErrors = validate();
    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting(true);
    setSubmitError("");

    try {
      // only ids and quantities are sent, the server gets the prices from the database
      const order = await placeOrder({
        orderType: form.orderType,
        deliveryAddress:
          form.orderType === "delivery" ? form.address : undefined,
        phone: form.phone,
        paymentMethod: form.payment,
        notes: form.notes || undefined,
        items: cartItems.map((item) => ({
          menuItemId: item.id,
          quantity: item.quantity,
        })),
      });

      clearCart();
      navigate(`/order/${order.id}`);
    } catch (err) {
      setSubmitError(err.message); // e.g. "Iced Coffee is currently unavailable."
      setSubmitting(false);
    }
  }

  // admins manage the restaurant, they don't place orders
  if (isAdmin) {
    return (
      <div className="empty-cart">
        <h2 className="page-title">Checkout</h2>
        <p>
          Admin accounts can't place orders. Please log in with a customer
          account to order.
        </p>
        <Link to="/admin" className="btn">
          Go to Dashboard
        </Link>
      </div>
    );
  }

  // orders are saved to the user's account, so they must log in
  if (!user) {
    return (
      <div className="empty-cart">
        <h2 className="page-title">Checkout</h2>
        <p>Please log in to place your order. Your cart will be kept.</p>
        <Link to="/login" className="btn">
          Log In
        </Link>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="empty-cart">
        <h2 className="page-title">Checkout</h2>
        <p>Your cart is empty.</p>
        <Link to="/menu" className="btn">
          Browse the Menu
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="page-title">Checkout</h2>

      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={handleSubmit} noValidate>
          <p className="hint">
            Ordering as <strong>{user.name}</strong> ({user.email})
          </p>

          {submitError && <p className="form-error">{submitError}</p>}

          <label>
            Phone number
            <input
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="403-555-1234"
            />
          </label>
          {errors.phone && <p className="error">{errors.phone}</p>}

          <fieldset className="order-type">
            <legend>Order type</legend>
            <label className="radio">
              <input
                type="radio"
                name="orderType"
                value="pickup"
                checked={form.orderType === "pickup"}
                onChange={handleChange}
              />
              Pickup
            </label>
            <label className="radio">
              <input
                type="radio"
                name="orderType"
                value="delivery"
                checked={form.orderType === "delivery"}
                onChange={handleChange}
              />
              Delivery (+${DELIVERY_FEE})
            </label>
          </fieldset>

          {/* address only shows for delivery */}
          {form.orderType === "delivery" && (
            <>
              <label>
                Delivery address
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                />
              </label>
              {errors.address && <p className="error">{errors.address}</p>}
            </>
          )}

          <label>
            Payment method
            <select name="payment" value={form.payment} onChange={handleChange}>
              <option value="card">Credit / Debit card</option>
              <option value="cash">Pay on pickup / delivery</option>
            </select>
          </label>
          <p className="hint">Payment is simulated for this project.</p>

          <label>
            Special instructions (optional)
            <textarea
              name="notes"
              rows="3"
              value={form.notes}
              onChange={handleChange}
            />
          </label>

          <button type="submit" className="btn" disabled={submitting}>
            {submitting ? "Placing order..." : "Place Order"}
          </button>
        </form>

        <div className="order-summary">
          <h3>Order Summary</h3>
          {cartItems.map((item) => (
            <div key={item.id} className="summary-row">
              <span>
                {item.quantity} × {item.name}
              </span>
              <span>${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
          <hr />
          <div className="summary-row">
            <span>Subtotal</span>
            <span>${totalPrice.toFixed(2)}</span>
          </div>
          {deliveryFee > 0 && (
            <div className="summary-row">
              <span>Delivery fee</span>
              <span>${deliveryFee.toFixed(2)}</span>
            </div>
          )}
          <div className="summary-row summary-total">
            <span>Total</span>
            <span>${total.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Checkout;
