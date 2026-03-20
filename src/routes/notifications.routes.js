const express = require('express');
const {
  createNotification,
  getNotifications,
  markNotificationAsRead,
} = require('../controllers/notifications.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/', getNotifications);
router.post('/', authorize('admin', 'hr'), createNotification);
router.patch('/:id/read', markNotificationAsRead);

module.exports = router;