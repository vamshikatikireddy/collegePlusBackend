const express = require('express');
const { markAttendance, getAttendance } = require('../controllers/attendance.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/', authorize('admin', 'faculty', 'hr'), getAttendance);
router.post('/', authorize('admin', 'faculty', 'hr'), markAttendance);

module.exports = router;