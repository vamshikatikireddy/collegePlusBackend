const express = require('express');
const { createJob, getJobs, getJobById, updateJob, deleteJob } = require('../controllers/jobs.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getJobs);
router.get('/:id', getJobById);
router.post('/', protect, authorize('admin', 'hr'), createJob);
router.put('/:id', protect, authorize('admin', 'hr'), updateJob);
router.delete('/:id', protect, authorize('admin', 'hr'), deleteJob);

module.exports = router;