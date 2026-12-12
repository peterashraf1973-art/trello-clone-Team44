import mongoose from "mongoose";

const userRef = { type: mongoose.Schema.Types.ObjectId, ref: "User" };

const workspaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    owner: { ...userRef, required: true },
    // Promoted admins only. The owner has admin powers through `owner`.
    admins: [userRef],
    // Everyone in the workspace, including the owner and admins.
    members: [userRef],
  },
  { timestamps: true }
);

// For listing "my workspaces".
workspaceSchema.index({ members: 1 });

workspaceSchema.methods.isMember = function (userId) {
  return this.members.some((id) => id.equals(userId));
};

workspaceSchema.methods.isAdmin = function (userId) {
  return this.owner.equals(userId) || this.admins.some((id) => id.equals(userId));
};

export default mongoose.model("Workspace", workspaceSchema);