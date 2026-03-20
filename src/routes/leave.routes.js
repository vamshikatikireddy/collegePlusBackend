const express = require('express');
const { createLeave, getLeaves, updateLeaveStatus } = require('../controllers/leave.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(protect);

router.post('/', createLeave);
router.get('/', getLeaves);
router.patch('/:id/status', authorize('admin', 'hr'), updateLeaveStatus);

module.exports = router;