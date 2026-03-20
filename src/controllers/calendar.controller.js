const Course = require('../models/Course');
const Job = require('../models/Job');
const Leave = require('../models/Leave');

const getCalendarEvents = async (req, res, next) => {
  try {
    const now = new Date();

    const [courses, jobs, leaves] = await Promise.all([
      Course.find({ endDate: { $gte: now } })
        .limit(20)
        .sort({ startDate: 1 })
        .populate('instructor', 'name role'),
      Job.find({ lastDate: { $gte: now }, isActive: true }).limit(20).sort({ lastDate: 1 }),
      Leave.find({ toDate: { $gte: now } })
        .limit(20)
        .sort({ fromDate: 1 })
        .populate('user', 'name role'),
    ]);

    const events = [
      ...courses.map((course) => ({
        type: 'course',
        id: course._id,
        title: course.title,
        start: course.startDate,
        end: course.endDate,
      })),
      ...jobs.map((job) => ({
        type: 'job',
        id: job._id,
        title: `${job.title} - ${job.company}`,
        start: job.createdAt,
        end: job.lastDate,
      })),
      ...leaves.map((leave) => ({
        type: 'leave',
        id: leave._id,
        title: `Leave: ${leave.user?.name || 'User'}`,
        start: leave.fromDate,
        end: leave.toDate,
      })),
    ].sort((a, b) => new Date(a.start) - new Date(b.start));

    res.json(events);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCalendarEvents,
};