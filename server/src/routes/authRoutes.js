import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/user.js";
import Workspace from "../models/Workspace.js";
import { requireAuth } from "../middleware/auth.js";
import {
  validatePassword,
  createToken,
  hashToken,
  RESET_TOKEN_TTL_MS,
  VERIFICATION_TOKEN_TTL_MS,
} from "../utils/password.js";
import { isMailConfigured, sendPasswordResetEmail, sendVerificationEmail } from "../utils/mailer.js";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client();

const router = express.Router();
const ALLOWED_VISIBILITY = new Set(["anyone", "workspace", "private"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IS_PROD = process.env.NODE_ENV === "production";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

function signToken(user, tokenVersion, remember = true) {
  return jwt.sign(
    { sub: user._id.toString(), tv: tokenVersion, rm: Boolean(remember) },
    process.env.JWT_SECRET,
    { expiresIn: remember ? "30d" : "1d" }
  );
}

function rememberFromRequest(req) {
  const raw = (req.headers.authorization || "").slice(7).trim();
  const payload = raw ? jwt.decode(raw) : null;
  return payload?.rm ?? true;
}

async function deliverLink(kind, user, path, token) {
  const link = `${CLIENT_URL}${path}?token=${token}`;
  const sendEmail = kind === "reset" ? sendPasswordResetEmail : sendVerificationEmail;

  if (isMailConfigured()) {
    try {
      await sendEmail(user, link);
      return { emailSent: true };
    } catch (err) {
      console.error(`[auth] Could not send ${kind} email to ${user.email}:`, err.message);
    }
  }

  if (IS_PROD) return { emailSent: false };
  console.log(`[auth] ${kind} link for ${user.email}: ${link}`);
  return { emailSent: false, devToken: token };
}

router.post("/register", async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = req.body?.password;

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ message: "Full name must be 2 to 80 characters" });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    if (await User.exists({ email })) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }

    const verification = createToken(VERIFICATION_TOKEN_TTL_MS);
    const user = await User.create({
      name,
      email,
      passwordHash: await User.hashPassword(password),
      verificationTokenHash: verification.tokenHash,
      verificationTokenExpires: verification.expires,
    });

    return res.status(201).json({
      token: signToken(user, user.tokenVersion ?? 0),
      user: user.toSafeUser(),
      ...(await deliverLink("verification", user, "/verify-email", verification.token)),
    });
  } catch (err) {
    if (err?.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists" });
    }
    next(err);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await User.findOne({ email }).select("+passwordHash +googleId");
    if (!user || !(await user.verifyPassword(password))) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    const tv = user.tokenVersion ?? 0;
    const token = signToken(user, tv, req.body?.remember !== false);

    return res.status(200).json({
      token,
      user: user.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/google/client-id", (_req, res) => {
  return res.status(200).json({ clientId: process.env.GOOGLE_CLIENT_ID || "" });
});

router.post("/google", async (req, res, next) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({ message: "Google sign-in isn't set up on this server" });
    }
    const credential = typeof req.body?.credential === "string" ? req.body.credential : "";
    if (!credential) {
      return res.status(400).json({ message: "Missing Google credential" });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ message: "Google sign-in failed. Please try again." });
    }
    if (!payload?.email || !payload.email_verified) {
      return res.status(401).json({ message: "Your Google account's email isn't verified" });
    }

    const email = payload.email.toLowerCase();
    let user = await User.findOne({ googleId: payload.sub }).select("+passwordHash +googleId");
    if (!user) {
      user = await User.findOne({ email }).select("+googleId +passwordHash");
      if (user) {
        user.googleId = payload.sub;
        user.isVerified = true;
        user.verificationTokenHash = undefined;
        user.verificationTokenExpires = undefined;
        await user.save();
      } else {
        const name = (payload.name || email.split("@")[0]).trim().slice(0, 80).padEnd(2, ".");
        user = await User.create({
          name,
          email,
          googleId: payload.sub,
          isVerified: true,
          profile: { avatarUrl: (payload.picture || "").slice(0, 500) },
        });
      }
    }

    return res.status(200).json({
      token: signToken(user, user.tokenVersion ?? 0, req.body?.remember !== false),
      user: user.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const userWithHash = await User.findById(req.user._id).select("+passwordHash +googleId");
    return res.status(200).json({ user: (userWithHash || req.user).toSafeUser() });
  } catch (err) {
    next(err);
  }
});

router.get("/users/:id", requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const viewerId = req.user._id;
    const isSelf = targetUser._id.equals(viewerId);
    const sharedWorkspaces = isSelf
      ? []
      : await Workspace.find({
          "members.user": { $all: [viewerId, targetUser._id] },
        })
          .select("name")
          .lean();

    const inWorkspace = isSelf || sharedWorkspaces.length > 0;
    const vis = targetUser.visibility || {};
    const profile = targetUser.profile || {};

    const canViewField = (level) => {
      if (isSelf) return true;
      if (level === "anyone") return true;
      if (level === "workspace") return inWorkspace;
      return false;
    };

    const showFullName = canViewField(vis.fullName || "anyone");
    const showPublicName = canViewField(vis.publicName || "anyone");
    const showBio = canViewField(vis.bio || "workspace");
    const showAvatar = canViewField(vis.avatar || "anyone");

    const displayName = showFullName
      ? targetUser.name
      : showPublicName
        ? profile.publicName || targetUser.name
        : "Member";

    return res.status(200).json({
      user: {
        id: targetUser._id.toString(),
        isSelf,
        displayName,
        fullName: showFullName ? targetUser.name : null,
        publicName: showPublicName ? profile.publicName || targetUser.name : null,
        bio: showBio ? profile.bio || "" : null,
        avatarUrl: showAvatar ? profile.avatarUrl || "" : "",
        headerColor: showAvatar ? profile.headerColor || "#0c66e4" : "#0c66e4",
        sharedWorkspaces: sharedWorkspaces.map((w) => ({ id: w._id.toString(), name: w.name })),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/verify-email", async (req, res, next) => {
  try {
    const token = typeof req.body?.token === "string" ? req.body.token : "";
    if (!token) {
      return res.status(400).json({ message: "Verification token is required" });
    }

    const user = await User.findOne({
      verificationTokenHash: hashToken(token),
      verificationTokenExpires: { $gt: new Date() },
    }).select("+passwordHash +googleId");
    if (!user) {
      return res.status(400).json({ message: "Verification link is invalid or has expired" });
    }

    user.isVerified = true;
    user.verificationTokenHash = undefined;
    user.verificationTokenExpires = undefined;
    await user.save();

    return res.status(200).json({ message: "Email verified", user: user.toSafeUser() });
  } catch (err) {
    next(err);
  }
});

router.post("/resend-verification", requireAuth, async (req, res, next) => {
  try {
    const user = req.user;
    if (user.isVerified) {
      return res.status(400).json({ message: "Email is already verified" });
    }

    const verification = createToken(VERIFICATION_TOKEN_TTL_MS);
    user.verificationTokenHash = verification.tokenHash;
    user.verificationTokenExpires = verification.expires;
    await user.save();

    const delivery = await deliverLink("verification", user, "/verify-email", verification.token);
    return res.status(200).json({
      message: delivery.emailSent
        ? "Verification email sent"
        : delivery.devToken
          ? "Email isn't set up on this server yet. Use the dev link below."
          : "We couldn't send the email right now. Try again in a minute.",
      ...delivery,
    });
  } catch (err) {
    next(err);
  }
});

router.post("/forgot-password", async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: "Enter a valid email address" });
    }

    const genericResponse = {
      message: "If an account exists for that email, a reset link has been sent.",
    };

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(200).json(genericResponse);
    }

    const reset = createToken(RESET_TOKEN_TTL_MS);
    user.resetTokenHash = reset.tokenHash;
    user.resetTokenExpires = reset.expires;
    await user.save();

    const { devToken } = await deliverLink("reset", user, "/reset-password", reset.token);
    return res.status(200).json({ ...genericResponse, ...(devToken ? { devToken } : {}) });
  } catch (err) {
    next(err);
  }
});

router.post("/reset-password", async (req, res, next) => {
  try {
    const token = typeof req.body?.token === "string" ? req.body.token : "";
    const newPassword = req.body?.newPassword;

    if (!token) {
      return res.status(400).json({ message: "Reset token is required" });
    }
    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const user = await User.findOne({
      resetTokenHash: hashToken(token),
      resetTokenExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or has expired" });
    }

    user.passwordHash = await User.hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    await user.save();

    return res.status(200).json({ message: "Password reset. Please log in with your new password." });
  } catch (err) {
    next(err);
  }
});

router.patch("/profile", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select("+passwordHash +googleId");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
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
      const isDataImage = /^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(avatarUrl);
      const maxAvatarLength = isDataImage ? 150000 : 500;

      if (avatarUrl.length > maxAvatarLength) {
        return res.status(400).json({
          message: isDataImage ? "Uploaded image is too large" : "Avatar URL is too long",
        });
      }
      if (avatarUrl && !isDataImage && !/^https?:\/\//i.test(avatarUrl)) {
        return res.status(400).json({
          message: "Avatar must be an uploaded image or start with http:// or https://",
        });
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

    const passwordError = validatePassword(newPassword);
    if (passwordError) {
      return res.status(400).json({ message: passwordError });
    }

    const userWithHash = await User.findById(req.user._id).select("+passwordHash +googleId");
    if (!userWithHash) {
      return res.status(404).json({ message: "User not found" });
    }

    const hasExistingPassword = Boolean(userWithHash.passwordHash);

    if (hasExistingPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password and new password are required" });
      }
      if (currentPassword === newPassword) {
        return res
          .status(400)
          .json({ message: "New password must be different from current password" });
      }
      const validCurrent = await userWithHash.verifyPassword(currentPassword);
      if (!validCurrent) {
        return res.status(400).json({ message: "Current password is incorrect" });
      }
    }

    userWithHash.passwordHash = await User.hashPassword(newPassword);
    userWithHash.passwordChangedAt = new Date();
    userWithHash.tokenVersion = (userWithHash.tokenVersion ?? 0) + 1;
    await userWithHash.save();

    const freshToken = signToken(userWithHash, userWithHash.tokenVersion, rememberFromRequest(req));

    return res.status(200).json({
      message: hasExistingPassword
        ? "Password updated. Other sessions have been signed out."
        : "Password set. You can now sign in with email and password as well as Google.",
      token: freshToken,
      user: userWithHash.toSafeUser(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;