const express = require('express');
const {
  createReservation,
  getReservations,
  getReservation,
  updateReservation,
  updateReservationStatus,
  deleteReservation,
} = require('../controllers/reservationController');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// every reservation route needs a logged-in user
router.use(protect);

router.post('/', createReservation);
router.get('/', getReservations);
router.get('/:id', getReservation);
router.put('/:id', updateReservation);
router.patch('/:id/status', updateReservationStatus);
router.delete('/:id', requireAdmin, deleteReservation);

module.exports = router;