const Order = require('../models/orderModel');
const Menu = require('../models/menuModel');
const createError = require('../utils/createError');
const { isNonEmptyString, isValidPhone } = require('../utils/validation');

const DELIVERY_FEE = 4.99;
const ORDER_TYPES = ['pickup', 'delivery'];
const PAYMENT_METHODS = ['card', 'cash'];
const STATUSES = ['Received', 'Preparing', 'Ready', 'Delivered', 'Cancelled'];
const MAX_QUANTITY = 20;

function parseId(value, label) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw createError(400, `Invalid ${label}.`);
  return id;
}

function parseQuantity(value) {
  const quantity = Number(value);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw createError(400, `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`);
  }
  return quantity;
}

// checks the dish exists and is available
async function getOrderableItem(menuItemId) {
  const item = await Menu.findById(menuItemId);
  if (!item) throw createError(404, `Menu item ${menuItemId} not found.`);
  if (!item.available) throw createError(400, `${item.name} is currently unavailable.`);
  return item;
}

// customers can only access their own orders, admins can access all
async function getOrderForUser(req, id) {
  const order = await Order.findById(id);
  if (!order) throw createError(404, 'Order not found.');
  if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
    throw createError(403, 'You can only access your own orders.');
  }
  return order;
}

// items can only change before the kitchen starts preparing
function checkEditable(order) {
  if (order.status !== 'Received') {
    throw createError(400, `This order is already ${order.status.toLowerCase()} and can't be changed.`);
  }
}

// POST /api/orders
async function createOrder(req, res) {
  if (req.user.role === 'admin') {
    throw createError(403, 'Admin accounts cannot place orders.');
  }

  const { items, orderType, deliveryAddress, phone, paymentMethod = 'card', notes } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    throw createError(400, 'An order needs at least one item.');
  }
  if (!ORDER_TYPES.includes(orderType)) {
    throw createError(400, 'Order type must be pickup or delivery.');
  }
  if (orderType === 'delivery' && !isNonEmptyString(deliveryAddress)) {
    throw createError(400, 'A delivery address is required for delivery.');
  }
  if (!isValidPhone(phone)) {
    throw createError(400, 'Phone number must have 10 digits.');
  }
  if (!PAYMENT_METHODS.includes(paymentMethod)) {
    throw createError(400, 'Payment method must be card or cash.');
  }
  if (notes && (typeof notes !== 'string' || notes.length > 500)) {
    throw createError(400, 'Notes must be text under 500 characters.');
  }

  // combine duplicate dishes, e.g. two entries for the same pizza
  const quantities = new Map();
  for (const entry of items) {
    const menuItemId = parseId(entry?.menuItemId, 'menu item id');
    const quantity = parseQuantity(entry?.quantity);
    quantities.set(menuItemId, (quantities.get(menuItemId) || 0) + quantity);
  }

  const orderItems = [];
  for (const [menuItemId, quantity] of quantities) {
    if (quantity > MAX_QUANTITY) {
      throw createError(400, `Quantity must be a whole number from 1 to ${MAX_QUANTITY}.`);
    }
    const menuItem = await getOrderableItem(menuItemId);

    // the price always comes from the database, never from the request
    orderItems.push({
      id: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      quantity,
    });
  }

  const order = await Order.create(
    {
      userId: req.user.id,
      orderType,
      deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : null,
      phone,
      paymentMethod,
      notes: notes ? notes.trim() : null,
      deliveryFee: orderType === 'delivery' ? DELIVERY_FEE : 0,
    },
    orderItems
  );

  res.status(201).json({ message: 'Order placed.', order });
}

// GET /api/orders – customers get their own, admins get all (optional ?status=)
async function getOrders(req, res) {
  const { status } = req.query;
  if (status && !STATUSES.includes(status)) throw createError(400, 'Unknown status.');

  const userId = req.user.role === 'admin' ? undefined : req.user.id;
  const orders = await Order.findAll({ userId, status });

  res.json({ count: orders.length, orders });
}

// GET /api/orders/:id
async function getOrder(req, res) {
  const order = await getOrderForUser(req, parseId(req.params.id, 'order id'));
  res.json({ order });
}

// POST /api/orders/:id/items
async function addOrderItem(req, res) {
  const order = await getOrderForUser(req, parseId(req.params.id, 'order id'));
  checkEditable(order);

  const menuItem = await getOrderableItem(parseId(req.body.menuItemId, 'menu item id'));
  const quantity = parseQuantity(req.body.quantity ?? 1);

  const existing = order.items.find((item) => item.menu_item_id === menuItem.id);
  if (existing && existing.quantity + quantity > MAX_QUANTITY) {
    throw createError(400, `You can order at most ${MAX_QUANTITY} of one dish.`);
  }

  const updated = await Order.addItem(order.id, menuItem, quantity);
  res.json({ message: `${menuItem.name} added to the order.`, order: updated });
}

// PATCH /api/orders/:id/items/:menuItemId
async function updateOrderItem(req, res) {
  const order = await getOrderForUser(req, parseId(req.params.id, 'order id'));
  checkEditable(order);

  const menuItemId = parseId(req.params.menuItemId, 'menu item id');
  const quantity = parseQuantity(req.body.quantity);

  const updated = await Order.updateItemQuantity(order.id, menuItemId, quantity);
  if (!updated) throw createError(404, 'That dish is not in this order.');

  res.json({ message: 'Quantity updated.', order: updated });
}

// DELETE /api/orders/:id/items/:menuItemId
async function removeOrderItem(req, res) {
  const order = await getOrderForUser(req, parseId(req.params.id, 'order id'));
  checkEditable(order);

  const menuItemId = parseId(req.params.menuItemId, 'menu item id');
  if (!order.items.some((item) => item.menu_item_id === menuItemId)) {
    throw createError(404, 'That dish is not in this order.');
  }
  if (order.items.length === 1) {
    throw createError(400, 'An order needs at least one item. Cancel the order instead.');
  }

  const updated = await Order.removeItem(order.id, menuItemId);
  res.json({ message: 'Item removed from the order.', order: updated });
}

// PATCH /api/orders/:id/status
async function updateOrderStatus(req, res) {
  const order = await getOrderForUser(req, parseId(req.params.id, 'order id'));
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    throw createError(400, `Status must be one of: ${STATUSES.join(', ')}.`);
  }
  if (order.status === 'Delivered' || order.status === 'Cancelled') {
    throw createError(400, `This order is already ${order.status.toLowerCase()}.`);
  }

  // customers can only cancel, and only before preparing starts
  if (req.user.role !== 'admin') {
    if (status !== 'Cancelled') throw createError(403, 'Customers can only cancel their order.');
    checkEditable(order);
  }

  const updated = await Order.updateStatus(order.id, status);
  res.json({ message: `Order status changed to ${status}.`, order: updated });
}

module.exports = {
  createOrder,
  getOrders,
  getOrder,
  addOrderItem,
  updateOrderItem,
  removeOrderItem,
  updateOrderStatus,
};