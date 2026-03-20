const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { JWT_SECRET, JWT_EXPIRES_IN } = require("../config/env");
const { generateToken } = require("../utils/generateToken");
const { cookieOptions } = require("../utils/cookieOptions");

const register = async (req, res, next) => {
  try {
    const { email, password, role, name } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ email, password: hashedPassword, role, name });
    await user.save();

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
      },
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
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

    // Prefer token identity; optional body id must match if provided.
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
      return res
        .status(401)
        .json({ success: false, message: "Session expired. Please login again." });
    }

    res.status(200).json({
      success: true,
      message: "Token verified successfully",
      user: {
        id: userData._id,
        email: userData.email,
        role: userData.role,
        name: userData.name,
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

module.exports = { register, login, logout, refresh };
