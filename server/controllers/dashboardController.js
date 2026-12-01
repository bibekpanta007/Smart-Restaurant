const Dashboard = require('../models/dashboardModel');
const Menu = require('../models/menuModel');

// GET /api/admin/dashboard
async function getDashboard(req, res) {
  // the queries don't depend on each other, so run them at the same time
  const [
    users,
    orderSummary,
    ordersByStatus,
    ordersLast7Days,
    popularItems,
    reservationsByStatus,
    upcomingReservations,
    menu,
    special,
  ] = await Promise.all([
    Dashboard.getUserCounts(),
    Dashboard.getOrderSummary(),
    Dashboard.getOrderStatusCounts(),
    Dashboard.getOrdersLast7Days(),
    Dashboard.getPopularItems(),
    Dashboard.getReservationStatusCounts(),
    Dashboard.getUpcomingReservations(),
    Dashboard.getMenuSummary(),
    Menu.findSpecial(),
  ]);

  res.json({
    users,
    orders: {
      ...orderSummary,
      active: ordersByStatus.Received + ordersByStatus.Preparing + ordersByStatus.Ready,
      byStatus: ordersByStatus,
      last7Days: ordersLast7Days,
    },
    popularItems,
    reservations: {
      byStatus: reservationsByStatus,
      upcoming: upcomingReservations,
    },
    menu: {
      ...menu,
      special: special ? { id: special.id, name: special.name, price: special.price } : null,
    },
  });
}

module.exports = { getDashboard };