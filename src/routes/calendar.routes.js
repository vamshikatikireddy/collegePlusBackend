const express = require('express');
const { getCalendarEvents } = require('../controllers/calendar.controller');
const { protect } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', protect, getCalendarEvents);

module.exports = router;