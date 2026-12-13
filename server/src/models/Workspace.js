import mongoose from "mongoose";

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

export const VIEW_SETTINGS = ["all", "assigned"];

const memberSchema = new mongoose.Schema(
  {
    user: { ...userRef, required: true },
    view: { type: String, enum: VIEW_SETTINGS, default: "all" },
  },
  { _id: false }
);

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    owner: { ...userRef, required: true },
    admins: [userRef],
    members: [memberSchema],
  },
  { timestamps: true }
);

workspaceSchema.index({ "members.user": 1 });

workspaceSchema.methods.findMember = function (userId) {
  return this.members.find((m) => m.user.equals(userId));
};

workspaceSchema.methods.isMember = function (userId) {
  return Boolean(this.findMember(userId));
};

workspaceSchema.methods.isAdmin = function (userId) {
  return this.owner.equals(userId) || this.admins.some((id) => id.equals(userId));
};

export default mongoose.model("Workspace", workspaceSchema);