const pool = require('../config/db');

// turns [{ status: 'Pending', count: 2 }] into { Pending: 2, Approved: 0, ... }
function toCounts(rows, keys, field) {
  const counts = {};
  keys.forEach((key) => (counts[key] = 0));
  rows.forEach((row) => (counts[row[field]] = Number(row.count)));
  return counts;
}

async function getUserCounts() {
  const [rows] = await pool.query('SELECT role, COUNT(*) AS count FROM users GROUP BY role');
  return toCounts(rows, ['customer', 'admin'], 'role');
}

async function getOrderSummary() {
  // cancelled orders don't count as revenue
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN status <> 'Cancelled' THEN total END), 0) AS revenue,
       COALESCE(SUM(DATE(created_at) = CURDATE()), 0) AS today
     FROM orders`
  );
  return {
    total: Number(rows[0].total),
    revenue: Number(rows[0].revenue),
    today: Number(rows[0].today),
  };
}

async function getOrderStatusCounts() {
  const [rows] = await pool.query('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');
  return toCounts(rows, ['Received', 'Preparing', 'Ready', 'Delivered', 'Cancelled'], 'status');
}

async function getOrdersLast7Days() {
  const [rows] = await pool.query(
    `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day, COUNT(*) AS count
     FROM orders
     WHERE created_at >= CURDATE() - INTERVAL 6 DAY
     GROUP BY day
     ORDER BY day`
  );
  return rows.map((row) => ({ day: row.day, count: Number(row.count) }));
}

async function getPopularItems(limit = 5) {
  const [rows] = await pool.query(
    `SELECT oi.item_name AS name, SUM(oi.quantity) AS sold
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.status <> 'Cancelled'
     GROUP BY oi.item_name
     ORDER BY sold DESC
     LIMIT ?`,
    [limit]
  );
  return rows.map((row) => ({ name: row.name, sold: Number(row.sold) }));
}

async function getReservationStatusCounts() {
  const [rows] = await pool.query(
    'SELECT status, COUNT(*) AS count FROM reservations GROUP BY status'
  );
  return toCounts(rows, ['Pending', 'Approved', 'Cancelled'], 'status');
}

async function getUpcomingReservations(days = 14) {
  const [rows] = await pool.query(
    `SELECT id, name, guests, type, status,
       DATE_FORMAT(reservation_date, '%Y-%m-%d') AS reservation_date,
       TIME_FORMAT(reservation_time, '%H:%i') AS reservation_time
     FROM reservations
     WHERE reservation_date BETWEEN CURDATE() AND CURDATE() + INTERVAL ? DAY
       AND status <> 'Cancelled'
     ORDER BY reservation_date, reservation_time`,
    [days]
  );
  return rows;
}

async function getMenuSummary() {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(available = FALSE), 0) AS unavailable
     FROM menu_items`
  );
  return { total: Number(rows[0].total), unavailable: Number(rows[0].unavailable) };
}

module.exports = {
  getUserCounts,
  getOrderSummary,
  getOrderStatusCounts,
  getOrdersLast7Days,
  getPopularItems,
  getReservationStatusCounts,
  getUpcomingReservations,
  getMenuSummary,
};