require("dotenv").config();
const mongoose = require("mongoose");

const User = require("../src/models/User");
const { syncRoleProfileForUser } = require("../src/utils/roleProfileSync");
const Student = require("../src/models/user/Student");
const Faculty = require("../src/models/user/Faculty");
const Admin = require("../src/models/user/Admin");
const HR = require("../src/models/user/HR");
const { MONGO_URI } = require("../src/config/env");

const run = async () => {
  if (!MONGO_URI) {
    throw new Error("MONGO_URI is missing in environment");
  }

  await mongoose.connect(MONGO_URI);

  const users = await User.find({}, "_id role studentRollNumber");

  let synced = 0;
  let skipped = 0;

  for (const user of users) {
    if (!["student", "faculty", "admin", "hr"].includes(user.role)) {
      skipped += 1;
      continue;
    }

    if (user.role === "student" && !user.studentRollNumber) {
      skipped += 1;
      continue;
    }

    await syncRoleProfileForUser(user);
    synced += 1;
  }

  const [students, faculties, admins, hrs] = await Promise.all([
    Student.countDocuments(),
    Faculty.countDocuments(),
    Admin.countDocuments(),
    HR.countDocuments(),
  ]);

  console.log("Role profile backfill complete");
  console.log(JSON.stringify({
    totalUsers: users.length,
    synced,
    skipped,
    roleCollections: { students, faculties, admins, hrs },
  }, null, 2));
};

run()
  .catch((error) => {
    console.error("Backfill failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
