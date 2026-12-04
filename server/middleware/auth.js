const jwt = require("jsonwebtoken");
const User = require("../models/userModel");
const createError = require("../utils/createError");

function getToken(req) {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.split(" ")[1] : null;
}

// checks the token and puts the logged-in user on req.user
async function protect(req, res, next) {
  const token = getToken(req);
  if (!token) throw createError(401, "Please log in to continue.");

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw createError(
      401,
      "Your session has expired or is invalid. Please log in again.",
    );
  }

  // the account might have been deleted after the token was made
  const user = await User.findById(payload.id);
  if (!user) throw createError(401, "This account no longer exists.");

  req.user = user;
  next();
}

// like protect, but guests can continue too (req.user stays undefined)
async function optionalAuth(req, res, next) {
  const token = getToken(req);
  if (token) {
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(payload.id);
    } catch {
      // invalid or expired token: treat as a guest
    }
  }
  next();
}

// use after protect
function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") {
    throw createError(403, "Only admins can do this.");
  }
  next();
}

module.exports = { protect, optionalAuth, requireAdmin };
