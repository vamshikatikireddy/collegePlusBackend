const mongoose = require("mongoose");

const hrSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("HR", hrSchema);
