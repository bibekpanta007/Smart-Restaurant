const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const { protect, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// admin only
router.use(protect, requireAdmin);

router.get('/dashboard', getDashboard);

module.exports = router;