import mongoose from "mongoose";

//The board is a column inside a workspace
const boardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 100 },
    workspace: { type: mongoose.Schema.Types.ObjectId, ref: "Workspace", required: true },
    position: { type: Number, required: true },
    creator: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// For loading a workspace's boards in order .
boardSchema.index({ workspace: 1, position: 1 });

export default mongoose.model("Board", boardSchema);