const Attendance = require('../models/Attendance');

const markAttendance = async (req, res, next) => {
  try {
    const payload = {
      ...req.body,
      user: req.body.user || req.user.id,
    };

    const attendance = await Attendance.findOneAndUpdate(
      { user: payload.user, date: payload.date },
      payload,
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    ).populate('user', 'name email role');

    res.status(201).json(attendance);
  } catch (error) {
    next(error);
  }
};

const getAttendance = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.user) {
      filter.user = req.query.user;
    }
    if (req.query.date) {
      filter.date = req.query.date;
    }

    const records = await Attendance.find(filter)
      .sort({ date: -1 })
      .populate('user', 'name email role');

    res.json(records);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  markAttendance,
  getAttendance,
};