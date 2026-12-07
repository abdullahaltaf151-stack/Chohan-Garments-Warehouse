import mongoose from "mongoose";

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  contactPerson: { type: String, trim: true, maxlength: 120, default: "" },
  phone: { type: String, trim: true, maxlength: 40, default: "" },
  address: { type: String, trim: true, maxlength: 400, default: "" },
  notes: { type: String, trim: true, maxlength: 1000, default: "" },
}, { timestamps: true });

supplierSchema.index({ name: 1 });

export const Supplier = mongoose.models.Supplier ?? mongoose.model("Supplier", supplierSchema);
