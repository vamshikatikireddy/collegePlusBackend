const express = require('express');
const {
  createCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
} = require('../controllers/courses.controller');
const { protect, authorize } = require('../middlewares/auth.middleware');

const router = express.Router();

router.get('/', getCourses);
router.get('/:id', getCourseById);
router.post('/', protect, authorize('admin', 'faculty'), createCourse);
router.put('/:id', protect, authorize('admin', 'faculty'), updateCourse);
router.delete('/:id', protect, authorize('admin'), deleteCourse);

module.exports = router;