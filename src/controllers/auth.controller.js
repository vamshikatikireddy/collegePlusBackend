const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");
const { generateToken } = require("../utils/generateToken");
const { cookieOptions } = require("../utils/cookieOptions");
const { sendEmail } = require("../utils/sendEmail");
const { syncRoleProfileForUser } = require("../utils/roleProfileSync");

const normalizeRollNumber = (value) =>
  value ? String(value).trim().toUpperCase() : null;
const normalizeEmail = (value) =>
  value ? String(value).trim().toLowerCase() : null;

const register = async (req, res, next) => {
  try {
    const { password, role, name } = req.body;
    const email = normalizeEmail(req.body.email);
    const effectiveRole = role || "student";
    const studentRollNumber = normalizeRollNumber(
      req.body.studentRollNumber ||
        req.body.rollNumber ||
        req.body.student_roll_number ||
        null,
    );

    if (effectiveRole === "student" && !studentRollNumber) {
      return res.status(400).json({
        success: false,
        message: "studentRollNumber is required for student role",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }
    if (effectiveRole === "student") {
      const existingRollNumber = await User.findOne({
        role: "student",
        studentRollNumber,
      });
      if (existingRollNumber) {
        return res.status(400).json({
          success: false,
          message: "Student roll number already exists",
        });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({
      email,
      password: hashedPassword,
      role,
      name,
      studentRollNumber,
    });
    await user.save();
    await syncRoleProfileForUser(user);

    const token = generateToken(user._id, user.role);
    user.currentToken = token;
    await user.save();
    res.cookie("token", token, cookieOptions);

    res.status(201).json({
      token,
      expiresIn: JWT_EXPIRES_IN,
      issuedAt: new Date().toISOString(),
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        studentRollNumber: user.studentRollNumber || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { password } = req.body;
    const email = normalizeEmail(req.body.email);
    const studentRollNumber = normalizeRollNumber(
      req.body.studentRollNumber || req.body.rollNumber || req.body.student_roll_number,
    );

    if (!email && !studentRollNumber) {
      return res.status(400).json({
        success: false,
        message: "email or studentRollNumber is required",
      });
    }

    const query = email
      ? { email }
      : { role: "student", studentRollNumber };
    const user = await User.findOne(query);
    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = generateToken(user._id, user.role);
    user.currentToken = token;
    await user.save({ validateBeforeSave: false });
    res.cookie("token", token, cookieOptions);

    res.json({
      token,
      expiresIn: JWT_EXPIRES_IN,
      issuedAt: new Date().toISOString(),
      success: true,
      message: "Login successful",
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        name: user.name,
        studentRollNumber: user.studentRollNumber || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

const refresh = async (req, res, next) => {
  try {
    const { id, token: tokenFromBody } = req.body;
    const bearer = req.headers.authorization;
    const tokenFromHeader =
      bearer && bearer.startsWith("Bearer ") ? bearer.split(" ")[1] : null;
    const token = tokenFromHeader || req.cookies?.token || tokenFromBody;

    if (!token) {
      return res.status(401).json({ success: false, message: "Token missing" });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    if (!decoded?.id) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    if (id && decoded.id.toString() !== id.toString()) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid credentials" });
    }

    const userData = await User.findById(decoded.id).select("-password");
    if (!userData) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (!userData.currentToken || userData.currentToken !== token) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Token verified successfully",
      user: {
        id: userData._id,
        email: userData.email,
        role: userData.role,
        name: userData.name,
        studentRollNumber: userData.studentRollNumber || null,
      },
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({ success: false, message: "Token expired" });
    }
    if (error.name === "JsonWebTokenError") {
      return res.status(401).json({ success: false, message: "Invalid token" });
    }
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user.id, { currentToken: null });

    res.clearCookie("token", {
      ...cookieOptions,
      maxAge: undefined,
    });
    res.cookie("token", "", {
      ...cookieOptions,
      maxAge: 0,
      expires: new Date(0),
    });

    res.json({ success: true, token: null, message: "Logout successful" });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "currentPassword and newPassword are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json({ success: false, message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.currentToken = null;
    await user.save({ validateBeforeSave: false });

    res.clearCookie("token", {
      ...cookieOptions,
      maxAge: undefined,
    });
    res.cookie("token", "", {
      ...cookieOptions,
      maxAge: 0,
      expires: new Date(0),
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully. Please login again.",
    });
  } catch (error) {
    next(error);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body.email);

    if (!email) {
      return res
        .status(400)
        .json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If the email exists, an OTP has been sent.",
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    user.resetPasswordToken = otpHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    await sendEmail({
      to: user.email,
      subject: "CollegePlus Password Reset OTP",
      text: `Your CollegePlus password reset OTP is ${otp}. It expires in 15 minutes.`,
      html: `<p>Your CollegePlus password reset OTP is <b>${otp}</b>.</p><p>It expires in 15 minutes.</p>`,
    });

    return res.status(200).json({
      success: true,
      message: "OTP sent to your email",
    });
  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { otp, newPassword } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "email, otp and newPassword are required",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 6 characters long",
      });
    }

    const otpHash = crypto
      .createHash("sha256")
      .update(String(otp))
      .digest("hex");

    const user = await User.findOne({
      email,
      resetPasswordToken: otpHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.currentToken = null;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save({ validateBeforeSave: false });

    return res.status(200).json({
      success: true,
      message: "Password reset successful. Please login again.",
    });
  } catch (error) {
    next(error);
  }
};

const verifyOtp = async (req, res, next) => {
  try {
    const { otp } = req.body;
    const email = normalizeEmail(req.body.email);

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "email and otp are required",
      });
    }

    const otpHash = crypto
      .createHash("sha256")
      .update(String(otp))
      .digest("hex");

    const user = await User.findOne({
      email,
      resetPasswordToken: otpHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP",
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  refresh,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyOtp,
};
