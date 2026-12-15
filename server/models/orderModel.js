const pool = require("../config/db");

// DECIMAL comes back as text, so turn prices into numbers
function formatOrder(order, items) {
  return {
    ...order,
    subtotal: Number(order.subtotal),
    delivery_fee: Number(order.delivery_fee),
    total: Number(order.total),
    items: items.map((item) => ({
      ...item,
      unit_price: Number(item.unit_price),
      line_total:
        Math.round(Number(item.unit_price) * item.quantity * 100) / 100,
    })),
  };
}

async function findItemsForOrders(orderIds) {
  if (orderIds.length === 0) return [];
  const [rows] = await pool.query(
    "SELECT * FROM order_items WHERE order_id IN (?) ORDER BY id",
    [orderIds],
  );
  return rows;
}

async function findAll({ userId, status } = {}) {
  const conditions = [];
  const values = [];

  if (userId) {
    conditions.push("o.user_id = ?");
    values.push(userId);
  }
  if (status) {
    conditions.push("o.status = ?");
    values.push(status);
  }

  const where =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  // JOIN adds the customer's name from the users table
  const [orders] = await pool.query(
    `SELECT o.*, u.name AS customer_name
     FROM orders o
     JOIN users u ON u.id = o.user_id
     ${where}
     ORDER BY o.created_at DESC`,
    values,
  );

  // get all the items for these orders in one query
  const items = await findItemsForOrders(orders.map((order) => order.id));
  return orders.map((order) =>
    formatOrder(
      order,
      items.filter((item) => item.order_id === order.id),
    ),
  );
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT o.*, u.name AS customer_name
     FROM orders o
     JOIN users u ON u.id = o.user_id
     WHERE o.id = ?`,
    [id],
  );
  if (!rows[0]) return undefined;

  const items = await findItemsForOrders([id]);
  return formatOrder(rows[0], items);
}

// subtotal = sum of all items, total = subtotal + delivery fee
async function recalculateTotals(orderId, db = pool) {
  await db.query(
    `UPDATE orders
     SET subtotal = (SELECT COALESCE(SUM(unit_price * quantity), 0) FROM order_items WHERE order_id = ?),
         total = subtotal + delivery_fee
     WHERE id = ?`,
    [orderId, orderId],
  );
}

// saves the order and its items together: if anything fails, nothing is saved
async function create(order, items) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      `INSERT INTO orders
        (user_id, order_type, delivery_address, phone, payment_method, notes, delivery_fee)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        order.userId,
        order.orderType,
        order.deliveryAddress,
        order.phone,
        order.paymentMethod,
        order.notes,
        order.deliveryFee,
      ],
    );
    const orderId = result.insertId;

    for (const item of items) {
      await connection.query(
        `INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.id, item.name, item.price, item.quantity],
      );
    }

    await recalculateTotals(orderId, connection);
    await connection.commit();
    return findById(orderId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// adds a dish, or increases the quantity if it's already in the order
async function addItem(orderId, menuItem, quantity) {
  await pool.query(
    `INSERT INTO order_items (order_id, menu_item_id, item_name, unit_price, quantity)
     VALUES (?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
    [orderId, menuItem.id, menuItem.name, menuItem.price, quantity, quantity],
  );
  await recalculateTotals(orderId);
  return findById(orderId);
}

async function updateItemQuantity(orderId, menuItemId, quantity) {
  const [result] = await pool.query(
    "UPDATE order_items SET quantity = ? WHERE order_id = ? AND menu_item_id = ?",
    [quantity, orderId, menuItemId],
  );
  if (result.affectedRows === 0) return undefined;

  await recalculateTotals(orderId);
  return findById(orderId);
}

async function removeItem(orderId, menuItemId) {
  const [result] = await pool.query(
    "DELETE FROM order_items WHERE order_id = ? AND menu_item_id = ?",
    [orderId, menuItemId],
  );
  if (result.affectedRows === 0) return undefined;

  await recalculateTotals(orderId);
  return findById(orderId);
}

async function updateStatus(id, status) {
  await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
  return findById(id);
}

module.exports = {
  findAll,
  findById,
  create,
  addItem,
  updateItemQuantity,
  removeItem,
  updateStatus,
};
