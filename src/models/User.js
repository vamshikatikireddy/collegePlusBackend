const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    role: {
      type: String,
      enum: ["student", "faculty", "admin", "hr"],
      default: "student",
    },
    studentRollNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: null,
    },
    currentToken: {
      type: String,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

// Student roll number must be unique only for student users.
userSchema.index(
  { studentRollNumber: 1 },
  {
    unique: true,
    partialFilterExpression: {
      role: "student",
      studentRollNumber: { $type: "string" },
    },
  },
);

module.exports = mongoose.model("User", userSchema);
