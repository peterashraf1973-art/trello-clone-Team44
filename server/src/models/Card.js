import mongoose from "mongoose";

const ref = (name) => ({ type: mongoose.Schema.Types.ObjectId, ref: name });

const cardSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 1, maxlength: 200 },
    description: { type: String, default: "", maxlength: 5000 },
    board: { ...ref("Board"), required: true },
    workspace: { ...ref("Workspace"), required: true },
    creator: { ...ref("User"), required: true },
    position: { type: Number, required: true },
    assignees: [ref("User")],
    labels: [{ name: String, color: String, builtin: Boolean }],
    dueDate: { type: Date, default: null },
    readyForReview: {
      by: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: undefined },
      at: { type: Date, default: undefined },
    },
  },
  { timestamps: true }
);

cardSchema.index({ board: 1, position: 1 });
cardSchema.index({ workspace: 1 });

export default mongoose.model("Card", cardSchema);