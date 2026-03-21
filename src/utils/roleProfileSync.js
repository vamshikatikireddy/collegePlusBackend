const Student = require("../models/user/Student");
const Faculty = require("../models/user/Faculty");
const Admin = require("../models/user/Admin");
const HR = require("../models/user/HR");

const roleModelMap = {
  student: Student,
  faculty: Faculty,
  admin: Admin,
  hr: HR,
};

const allRoleModels = [Student, Faculty, Admin, HR];

const removeRoleProfilesByUserId = async (userId) => {
  await Promise.all(allRoleModels.map((Model) => Model.deleteMany({ user: userId })));
};

const syncRoleProfileForUser = async (user) => {
  if (!user || !user._id || !user.role) return;

  const targetModel = roleModelMap[user.role];
  if (!targetModel) return;

  await Promise.all(
    allRoleModels
      .filter((Model) => Model !== targetModel)
      .map((Model) => Model.deleteMany({ user: user._id })),
  );

  const payload = { user: user._id };
  if (user.role === "student") {
    payload.studentRollNumber = user.studentRollNumber;
  }

  await targetModel.findOneAndUpdate(
    { user: user._id },
    payload,
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
};

module.exports = {
  syncRoleProfileForUser,
  removeRoleProfilesByUserId,
};
