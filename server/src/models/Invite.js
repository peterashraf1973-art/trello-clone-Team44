import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name });

const inviteSchema = new mongoose.Schema(
  {
    workspace: { ...ref("Workspace"), required: true },
    invitedUser: { ...ref("User"), required: true },
    requester: { ...ref("User"), required: true },
    status: { type: String, enum: ["awaiting", "approved", "rejected"], default: "awaiting" },
    decidedBy: ref("User"),
  },
  { timestamps: true }
);

inviteSchema.index(
  { workspace: 1, invitedUser: 1 },
  { unique: true, partialFilterExpression: { status: "awaiting" } }
);

export default mongoose.model("Invite", inviteSchema);