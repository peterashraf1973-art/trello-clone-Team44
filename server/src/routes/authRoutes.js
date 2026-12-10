import express from "express";
import jwt from "jsonwebtoken";
import { User } from "../models/user.js";
import { requireAuth } from "../middleware/auth.js";

const router = express.Router();
const ALLOWED_VISIBILITY = new Set(["anyone", "workspace", "private"]);

function signToken(user, tokenVersion) {
  return jwt.sign(
    { sub: user._id.toString(), tv: tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

router.post("/login", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+passwordHash");
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    const tv = user.tokenVersion ?? 0;
    const token = signToken(user, tv);

    return res.status(200).json({
      token,
      user: user.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({ user: req.user.toSafeUser() });
});

router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const user = req.user;
    const { name, profile = {}, visibility = {} } = req.body || {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
        return res.status(400).json({ message: "Full name must be 2 to 80 characters" });
      }
      user.name = name.trim();
    }

    if (profile.publicName !== undefined) {
      if (
        typeof profile.publicName !== "string" ||
        profile.publicName.trim().length < 1 ||
        profile.publicName.trim().length > 80
      ) {
        return res.status(400).json({ message: "Public name must be 1 to 80 characters" });
      }
      user.profile.publicName = profile.publicName.trim();
    }

    if (profile.bio !== undefined) {
      if (typeof profile.bio !== "string" || profile.bio.length > 300) {
        return res.status(400).json({ message: "Bio must be 300 characters or fewer" });
      }
      user.profile.bio = profile.bio.trim();
    }

    if (profile.avatarUrl !== undefined) {
      const avatarUrl = typeof profile.avatarUrl === "string" ? profile.avatarUrl.trim() : "";
      if (avatarUrl.length > 500) {
        return res.status(400).json({ message: "Avatar URL is too long" });
      }
      if (avatarUrl && !/^https?:\/\//i.test(avatarUrl)) {
        return res.status(400).json({ message: "Avatar URL must start with http:// or https://" });
      }
      user.profile.avatarUrl = avatarUrl;
    }

    if (profile.headerColor !== undefined) {
      if (typeof profile.headerColor !== "string" || !/^#[0-9a-fA-F]{6}$/.test(profile.headerColor)) {
        return res.status(400).json({ message: "Header color must be a valid hex color" });
      }
      user.profile.headerColor = profile.headerColor;
    }

    for (const key of ["avatar", "fullName", "publicName", "bio"]) {
      if (visibility[key] !== undefined) {
        if (!ALLOWED_VISIBILITY.has(visibility[key])) {
          return res.status(400).json({ message: `Invalid visibility option for ${key}` });
        }
        user.visibility[key] = visibility[key];
      }
    }

    await user.save();
    return res.status(200).json({
      message: "Profile and visibility updated",
      user: user.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

router.patch("/change-password", requireAuth, async (req, res, next) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current password and new password are required" });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ message: "New password must be different from current password" });
    }

    const userWithHash = await User.findById(req.user._id).select("+passwordHash");
    if (!userWithHash) {
      return res.status(404).json({ message: "User not found" });
    }

    const validCurrent = await userWithHash.verifyPassword(currentPassword);
    if (!validCurrent) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    userWithHash.passwordHash = await User.hashPassword(newPassword);
    userWithHash.passwordChangedAt = new Date();
    userWithHash.tokenVersion = (userWithHash.tokenVersion ?? 0) + 1;
    await userWithHash.save();

    const freshToken = signToken(userWithHash, userWithHash.tokenVersion);

    return res.status(200).json({
      message: "Password updated. Other sessions have been signed out.",
      token: freshToken,
      user: userWithHash.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;