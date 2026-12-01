const pool = require('../config/db');

// return dates as "2026-12-05" and times as "18:30" instead of JavaScript Date objects
const COLUMNS = `id, user_id, name, email, phone,
  DATE_FORMAT(reservation_date, '%Y-%m-%d') AS reservation_date,
  TIME_FORMAT(reservation_time, '%H:%i') AS reservation_time,
  guests, type, requirements, status, created_at, updated_at`;

async function findAll({ userId, status, date, type } = {}) {
  const conditions = [];
  const values = [];

  if (userId) {
    conditions.push('user_id = ?');
    values.push(userId);
  }
  if (status) {
    conditions.push('status = ?');
    values.push(status);
  }
  if (date) {
    conditions.push('reservation_date = ?');
    values.push(date);
  }
  if (type === 'event') {
    // special events are every type except a regular table
    conditions.push("type <> 'Regular'");
  } else if (type) {
    conditions.push('type = ?');
    values.push(type);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM reservations ${where}
     ORDER BY reservation_date, reservation_time`,
    values
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM reservations WHERE id = ?`, [id]);
  return rows[0];
}

// how many active bookings are in this date + time slot
async function countInSlot(date, time, excludeId = 0) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count FROM reservations
     WHERE reservation_date = ? AND reservation_time = ?
       AND status <> 'Cancelled' AND id <> ?`,
    [date, time, excludeId]
  );
  return rows[0].count;
}

// does this user already have an active booking in this slot
async function userHasBookingInSlot(userId, date, time, excludeId = 0) {
  const [rows] = await pool.query(
    `SELECT COUNT(*) AS count FROM reservations
     WHERE user_id = ? AND reservation_date = ? AND reservation_time = ?
       AND status <> 'Cancelled' AND id <> ?`,
    [userId, date, time, excludeId]
  );
  return rows[0].count > 0;
}

async function create(reservation) {
  const [result] = await pool.query(
    `INSERT INTO reservations
      (user_id, name, email, phone, reservation_date, reservation_time, guests, type, requirements)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      reservation.userId,
      reservation.name,
      reservation.email,
      reservation.phone,
      reservation.date,
      reservation.time,
      reservation.guests,
      reservation.type,
      reservation.requirements,
    ]
  );
  return findById(result.insertId);
}

// fields only ever contains column names set in our controller
async function update(id, fields) {
  const columns = Object.keys(fields);
  if (columns.length === 0) return findById(id);

  const setClause = columns.map((column) => `${column} = ?`).join(', ');
  const values = columns.map((column) => fields[column]);

  await pool.query(`UPDATE reservations SET ${setClause} WHERE id = ?`, [...values, id]);
  return findById(id);
}

async function remove(id) {
  const [result] = await pool.query('DELETE FROM reservations WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

module.exports = {
  findAll,
  findById,
  countInSlot,
  userHasBookingInSlot,
  create,
  update,
  remove,
};