import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name });

const notificationSchema = new mongoose.Schema(
  {
    recipient: { ...ref("User"), required: true },
    type: { type: String, required: true },
    text: { type: String, required: true },
    workspace: ref("Workspace"),
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);