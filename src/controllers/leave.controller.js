const Leave = require('../models/Leave');

const createLeave = async (req, res, next) => {
  try {
    const payload = { ...req.body, user: req.user.id };
    const leave = await Leave.create(payload);
    res.status(201).json(leave);
  } catch (error) {
    next(error);
  }
};

const getLeaves = async (req, res, next) => {
  try {
    const filter = req.user.role === 'admin' || req.user.role === 'hr' ? {} : { user: req.user.id };
    const leaves = await Leave.find(filter)
      .sort({ createdAt: -1 })
      .populate('user', 'name email role')
      .populate('reviewedBy', 'name email role');

    res.json(leaves);
  } catch (error) {
    next(error);
  }
};

const updateLeaveStatus = async (req, res, next) => {
  try {
    const leave = await Leave.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status, reviewedBy: req.user.id },
      { new: true, runValidators: true }
    )
      .populate('user', 'name email role')
      .populate('reviewedBy', 'name email role');

    if (!leave) {
      return res.status(404).json({ message: 'Leave request not found' });
    }

    res.json(leave);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createLeave,
  getLeaves,
  updateLeaveStatus,
};