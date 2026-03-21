const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    studentRollNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      index: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Student", studentSchema);
