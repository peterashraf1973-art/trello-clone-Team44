import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const VISIBILITY_VALUES = ["anyone", "workspace", "private"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      // Accounts created with "Sign in with Google" have no password until they set one.
      required: function () {
        return !this.googleId;
      },
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
      select: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
    verificationTokenHash: { type: String, select: false },
    verificationTokenExpires: { type: Date, select: false },
    resetTokenHash: { type: String, select: false },
    resetTokenExpires: { type: Date, select: false },
    profile: {
      publicName: {
        type: String,
        trim: true,
        maxlength: 80,
        default: "",
      },
      bio: {
        type: String,
        trim: true,
        maxlength: 300,
        default: "",
      },
      avatarUrl: {
        type: String,
        trim: true,
        maxlength: 150000,
        default: "",
      },
      headerColor: {
        type: String,
        trim: true,
        match: /^#[0-9a-fA-F]{6}$/,
        default: "#0c66e4",
      },
    },
    visibility: {
      avatar: {
        type: String,
        enum: VISIBILITY_VALUES,
        default: "anyone",
      },
      fullName: {
        type: String,
        enum: VISIBILITY_VALUES,
        default: "anyone",
      },
      publicName: {
        type: String,
        enum: VISIBILITY_VALUES,
        default: "anyone",
      },
      bio: {
        type: String,
        enum: VISIBILITY_VALUES,
        default: "workspace",
      },
    },
  },
  { timestamps: true }
);

userSchema.pre("validate", function () {
  if (!this.profile?.publicName && this.name) {
    this.profile = {
      ...this.profile,
      publicName: this.name,
    };
  }
});

userSchema.methods.verifyPassword = async function (plainPassword) {
  if (!this.passwordHash) return false; // Google-only account: no password set
  return bcrypt.compare(plainPassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function (plainPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
};

userSchema.methods.toSafeUser = function () {
  const hasPassword =
    typeof this.passwordHash === "string" && this.passwordHash.length > 0
      ? true
      : Boolean(this.passwordChangedAt) || !this.googleId;

  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    isVerified: this.isVerified,
    hasPassword,
    passwordChangedAt: this.passwordChangedAt,
    profile: {
      publicName: this.profile?.publicName || this.name,
      bio: this.profile?.bio || "",
      avatarUrl: this.profile?.avatarUrl || "",
      headerColor: this.profile?.headerColor || "#0c66e4",
    },
    visibility: {
      avatar: this.visibility?.avatar || "anyone",
      fullName: this.visibility?.fullName || "anyone",
      publicName: this.visibility?.publicName || "anyone",
      bio: this.visibility?.bio || "workspace",
    },
  };
};

export const User = mongoose.model("User", userSchema);