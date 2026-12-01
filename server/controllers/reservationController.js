const Reservation = require('../models/reservationModel');
const createError = require('../utils/createError');
const { isNonEmptyString, isValidEmail, isValidPhone } = require('../utils/validation');

const TYPES = ['Regular', 'Birthday', 'Corporate', 'Other'];
const STATUSES = ['Pending', 'Approved', 'Cancelled'];
const MAX_PER_SLOT = 3; // tables available in each time slot
const MAX_GUESTS = 20;
const MAX_DAYS_AHEAD = 90;
const OPENING_MINUTES = 11 * 60; // first booking 11:00
const LAST_BOOKING_MINUTES = 21 * 60; // last booking 21:00

function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw createError(400, 'Invalid reservation id.');
  return id;
}

// "2026-12-05", and a real calendar date (no Feb 30)
function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

// "18:30", on the hour or half hour, during opening hours
function isValidTimeSlot(value) {
  if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return false;
  const [hours, minutes] = value.split(':').map(Number);
  const total = hours * 60 + minutes;
  return (minutes === 0 || minutes === 30) && total >= OPENING_MINUTES && total <= LAST_BOOKING_MINUTES;
}

function checkDateTime(date, time) {
  if (new Date(`${date}T${time}`) <= new Date()) {
    throw createError(400, 'This date and time has already passed.');
  }
  const latest = new Date();
  latest.setDate(latest.getDate() + MAX_DAYS_AHEAD);
  if (new Date(`${date}T00:00`) > latest) {
    throw createError(400, `Bookings can only be made up to ${MAX_DAYS_AHEAD} days ahead.`);
  }
}

// prevents double booking
async function checkSlot(userId, date, time, excludeId = 0) {
  if (await Reservation.userHasBookingInSlot(userId, date, time, excludeId)) {
    throw createError(409, 'You already have a booking at this date and time.');
  }
  const count = await Reservation.countInSlot(date, time, excludeId);
  if (count >= MAX_PER_SLOT) {
    throw createError(409, 'This time slot is fully booked. Please choose another time.');
  }
}

// new booking: checks every required field; update: only the fields that were sent
function validateReservation(body, isUpdate = false) {
  const { date, time, guests, type, requirements, phone, name, email } = body;
  const fields = {};

  if (!isUpdate || date !== undefined) {
    if (!isValidDate(date)) throw createError(400, 'Date must be a real date in the format YYYY-MM-DD.');
    fields.reservation_date = date;
  }

  if (!isUpdate || time !== undefined) {
    if (!isValidTimeSlot(time)) {
      throw createError(400, 'Time must be between 11:00 and 21:00, on the hour or half hour (e.g. 18:30).');
    }
    fields.reservation_time = time;
  }

  if (!isUpdate || guests !== undefined) {
    const number = Number(guests);
    if (!Number.isInteger(number) || number < 1 || number > MAX_GUESTS) {
      throw createError(400, `Guests must be a whole number from 1 to ${MAX_GUESTS}.`);
    }
    fields.guests = number;
  }

  if (type !== undefined) {
    if (!TYPES.includes(type)) throw createError(400, `Type must be one of: ${TYPES.join(', ')}.`);
    fields.type = type;
  } else if (!isUpdate) {
    fields.type = 'Regular';
  }

  if (requirements !== undefined) {
    if (requirements !== null && (typeof requirements !== 'string' || requirements.length > 500)) {
      throw createError(400, 'Requirements must be text under 500 characters.');
    }
    fields.requirements = requirements ? requirements.trim() : null;
  }

  if (!isUpdate || phone !== undefined) {
    if (!isValidPhone(phone)) throw createError(400, 'Phone number must have 10 digits.');
    fields.phone = phone;
  }

  if (name !== undefined) {
    if (!isNonEmptyString(name)) throw createError(400, 'Name cannot be empty.');
    fields.name = name.trim();
  }

  if (email !== undefined) {
    if (!isValidEmail(email)) throw createError(400, 'Please provide a valid email.');
    fields.email = email.trim().toLowerCase();
  }

  return fields;
}

// customers can only access their own bookings, admins can access all
async function getReservationForUser(req, id) {
  const reservation = await Reservation.findById(id);
  if (!reservation) throw createError(404, 'Reservation not found.');
  if (req.user.role !== 'admin' && reservation.user_id !== req.user.id) {
    throw createError(403, 'You can only access your own reservations.');
  }
  return reservation;
}

// POST /api/reservations
async function createReservation(req, res) {
  if (req.user.role === 'admin') {
    throw createError(403, 'Admin accounts cannot make reservations.');
  }

  const fields = validateReservation(req.body);
  checkDateTime(fields.reservation_date, fields.reservation_time);
  await checkSlot(req.user.id, fields.reservation_date, fields.reservation_time);

  const reservation = await Reservation.create({
    userId: req.user.id,
    // name and email default to the logged-in user's account
    name: fields.name || req.user.name,
    email: fields.email || req.user.email,
    phone: fields.phone,
    date: fields.reservation_date,
    time: fields.reservation_time,
    guests: fields.guests,
    type: fields.type,
    requirements: fields.requirements || null,
  });

  res.status(201).json({
    message: 'Reservation request received. It is pending approval.',
    reservation,
  });
}

// GET /api/reservations (optional ?status=, ?date=, ?type=event)
async function getReservations(req, res) {
  const { status, date, type } = req.query;
  if (status && !STATUSES.includes(status)) throw createError(400, 'Unknown status.');
  if (date && !isValidDate(date)) throw createError(400, 'Date must be in the format YYYY-MM-DD.');
  if (type && type !== 'event' && !TYPES.includes(type)) throw createError(400, 'Unknown type.');

  const userId = req.user.role === 'admin' ? undefined : req.user.id;
  const reservations = await Reservation.findAll({ userId, status, date, type });

  res.json({ count: reservations.length, reservations });
}

// GET /api/reservations/:id
async function getReservation(req, res) {
  const reservation = await getReservationForUser(req, parseId(req.params.id));
  res.json({ reservation });
}

// PUT /api/reservations/:id
async function updateReservation(req, res) {
  const reservation = await getReservationForUser(req, parseId(req.params.id));

  if (reservation.status === 'Cancelled') {
    throw createError(400, 'A cancelled reservation cannot be changed.');
  }
  if (new Date(`${reservation.reservation_date}T${reservation.reservation_time}`) <= new Date()) {
    throw createError(400, 'This reservation has already passed.');
  }

  const fields = validateReservation(req.body, true);

  // if the date or time changes, check the new slot
  if (fields.reservation_date || fields.reservation_time) {
    const date = fields.reservation_date || reservation.reservation_date;
    const time = fields.reservation_time || reservation.reservation_time;
    checkDateTime(date, time);
    await checkSlot(reservation.user_id, date, time, reservation.id);
  }

  // a customer's change has to be approved again
  if (req.user.role !== 'admin' && reservation.status === 'Approved') {
    fields.status = 'Pending';
  }

  const updated = await Reservation.update(reservation.id, fields);
  res.json({ message: 'Reservation updated.', reservation: updated });
}

// PATCH /api/reservations/:id/status
async function updateReservationStatus(req, res) {
  const reservation = await getReservationForUser(req, parseId(req.params.id));
  const { status } = req.body;

  if (!STATUSES.includes(status)) {
    throw createError(400, `Status must be one of: ${STATUSES.join(', ')}.`);
  }
  if (reservation.status === 'Cancelled') {
    throw createError(400, 'This reservation is already cancelled.');
  }
  if (req.user.role !== 'admin' && status !== 'Cancelled') {
    throw createError(403, 'Customers can only cancel their reservation.');
  }

  const updated = await Reservation.update(reservation.id, { status });
  res.json({ message: `Reservation ${status.toLowerCase()}.`, reservation: updated });
}

// DELETE /api/reservations/:id (admin)
async function deleteReservation(req, res) {
  const deleted = await Reservation.remove(parseId(req.params.id));
  if (!deleted) throw createError(404, 'Reservation not found.');
  res.json({ message: 'Reservation deleted.' });
}

module.exports = {
  createReservation,
  getReservations,
  getReservation,
  updateReservation,
  updateReservationStatus,
  deleteReservation,
};