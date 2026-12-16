import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name });

const stateSchema = new mongoose.Schema(
  {
    user: { ...ref("User"), required: true },
    hidden: { type: Boolean, default: false },
    clearedAt: Date,
  },
  { _id: false }
);

const conversationSchema = new mongoose.Schema(
  {
    participants: [ref("User")],
    pairKey: { type: String, required: true, unique: true },
    lastMessageAt: Date,
    hidden: [stateSchema],
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1, lastMessageAt: -1 });

export default mongoose.model("Conversation", conversationSchema);