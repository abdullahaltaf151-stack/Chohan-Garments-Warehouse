import mongoose from "mongoose";

// Photos of supplier bills, stored in MongoDB so they work on Vercel without
// extra file storage. Images are compressed in the browser before upload.
const billImageSchema = new mongoose.Schema({
  folder: { type: mongoose.Schema.Types.ObjectId, ref: "PurchaseFolder", required: true, index: true },
  contentType: { type: String, required: true, trim: true, maxlength: 60 },
  size: { type: Number, required: true, min: 1 },
  data: { type: Buffer, required: true },
  caption: { type: String, trim: true, maxlength: 200, default: "" },
}, { timestamps: true });

export const BillImage = mongoose.models.BillImage ?? mongoose.model("BillImage", billImageSchema);
