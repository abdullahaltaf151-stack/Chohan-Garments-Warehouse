import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
  type: { type: String, enum: ["bill", "bilty"], required: true },
  amount: { type: Number, min: 1, required: true },
  paidAt: { type: Date, default: Date.now },
  method: { type: String, trim: true, maxlength: 40, default: "cash" },
  reference: { type: String, trim: true, maxlength: 120, default: "" },
  note: { type: String, trim: true, maxlength: 1000, default: "" },
}, { timestamps: true });

const purchaseFolderSchema = new mongoose.Schema({
  folderName: { type: String, required: true, trim: true, maxlength: 120 },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true, index: true },
  supplierName: { type: String, required: true, trim: true },
  purchaseDate: { type: Date, required: true, default: Date.now },
  products: { type: String, trim: true, maxlength: 4000, default: "" },
  billAmount: { type: Number, min: 0, required: true, default: 0 },
  biltyAmount: { type: Number, min: 0, required: true, default: 0 },
  notes: { type: String, trim: true, maxlength: 4000, default: "" },
  payments: { type: [paymentSchema], default: [] },
}, { timestamps: true });

purchaseFolderSchema.index({ purchaseDate: -1 });
purchaseFolderSchema.index({ folderName: "text", supplierName: "text" });

export const PurchaseFolder = mongoose.models.PurchaseFolder
  ?? mongoose.model("PurchaseFolder", purchaseFolderSchema);
