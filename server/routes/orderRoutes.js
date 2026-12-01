const express = require('express');
const {
  createOrder,
  getOrders,
  getOrder,
  addOrderItem,
  updateOrderItem,
  removeOrderItem,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// every order route needs a logged-in user
router.use(protect);

router.post('/', createOrder);
router.get('/', getOrders);
router.get('/:id', getOrder);

router.post('/:id/items', addOrderItem);
router.patch('/:id/items/:menuItemId', updateOrderItem);
router.delete('/:id/items/:menuItemId', removeOrderItem);

router.patch('/:id/status', updateOrderStatus);

module.exports = router;