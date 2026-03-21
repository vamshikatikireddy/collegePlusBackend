const User = require("../models/User");
const {
  syncRoleProfileForUser,
  removeRoleProfilesByUserId,
} = require("../utils/roleProfileSync");

const normalizeRollNumber = (value) =>
  value ? String(value).trim().toUpperCase() : null;

const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const effectiveRole = role || "student";
    const studentRollNumber = normalizeRollNumber(
      req.body.studentRollNumber ||
      req.body.rollNumber ||
      req.body.student_roll_number ||
      null,
    );

    if (effectiveRole === "student" && !studentRollNumber) {
      return res.status(400).json({
        message: "studentRollNumber is required for student role",
      });
    }

    const user = await User.create({
      name,
      email,
      password,
      role,
      studentRollNumber,
    });
    await syncRoleProfileForUser(user);
    res.status(201).json(user);
  } catch (error) {
    next(error);
  }
};

const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password");
    res.json(users);
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { name, role } = req.body;
    const studentRollNumber = normalizeRollNumber(
      req.body.studentRollNumber ||
      req.body.rollNumber ||
      req.body.student_roll_number,
    );

    const currentUser = await User.findById(req.params.id);
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const updatePayload = { name, role };
    if (studentRollNumber !== null && studentRollNumber !== undefined) {
      updatePayload.studentRollNumber = studentRollNumber;
    }
    const nextRole = role || currentUser.role;
    const nextRoll =
      updatePayload.studentRollNumber !== undefined
        ? updatePayload.studentRollNumber
        : currentUser.studentRollNumber;

    if (nextRole === "student" && !nextRoll) {
      return res.status(400).json({
        message: "studentRollNumber is required for student role",
      });
    }
    if (nextRole !== "student") {
      updatePayload.studentRollNumber = null;
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updatePayload,
      { new: true, runValidators: true },
    ).select("-password");
    await syncRoleProfileForUser(updatedUser);
    res.json(updatedUser);
  } catch (error) {
    next(error);
  }
};

const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    await removeRoleProfilesByUserId(user._id);
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
};
