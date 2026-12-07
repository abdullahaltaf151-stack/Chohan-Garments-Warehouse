import { Router } from "express";
import mongoose from "mongoose";
import { PurchaseFolder } from "../models/PurchaseFolder.js";
import { Supplier } from "../models/Supplier.js";
import { escapeSearch, paymentError, purchaseBalances } from "../finance.js";

const router = Router();
const folderFields = ["folderName", "supplier", "purchaseDate", "products", "billAmount", "biltyAmount", "notes"];

function serialize(folder) {
  const record = typeof folder.toObject === "function" ? folder.toObject() : folder;
  return { ...record, ...purchaseBalances(record) };
}

async function supplierSnapshot(supplierId) {
  if (!mongoose.isValidObjectId(supplierId)) return null;
  return Supplier.findById(supplierId).select("name").lean();
}

router.get("/", async (request, response, next) => {
  try {
    const query = {};
    if (request.query.q) {
      const search = new RegExp(escapeSearch(String(request.query.q)), "i");
      query.$or = [{ folderName: search }, { supplierName: search }, { products: search }];
    }
    const folders = await PurchaseFolder.find(query).sort({ purchaseDate: -1, createdAt: -1 }).limit(200).lean();
    return response.json({ folders: folders.map(serialize) });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const supplier = await supplierSnapshot(request.body?.supplier);
    if (!supplier) return response.status(400).json({ error: "Choose an existing supplier." });

    const folder = await PurchaseFolder.create({
      folderName: request.body?.folderName,
      supplier: supplier._id,
      supplierName: supplier.name,
      purchaseDate: request.body?.purchaseDate,
      products: request.body?.products ?? "",
      billAmount: request.body?.billAmount ?? 0,
      biltyAmount: request.body?.biltyAmount ?? 0,
      notes: request.body?.notes ?? "",
    });
    return response.status(201).json({ folder: serialize(folder) });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: "Invalid purchase folder ID." });
  try {
    const folder = await PurchaseFolder.findById(request.params.id).lean();
    if (!folder) return response.status(404).json({ error: "Purchase folder not found." });
    return response.json({ folder: serialize(folder) });
  } catch (error) {
    return next(error);
  }
});

router.patch("/:id", async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: "Invalid purchase folder ID." });
  try {
    const folder = await PurchaseFolder.findById(request.params.id);
    if (!folder) return response.status(404).json({ error: "Purchase folder not found." });

    const updates = {};
    for (const field of folderFields) {
      if (Object.hasOwn(request.body ?? {}, field)) updates[field] = request.body[field];
    }
    if (Object.hasOwn(updates, "supplier")) {
      const supplier = await supplierSnapshot(updates.supplier);
      if (!supplier) return response.status(400).json({ error: "Choose an existing supplier." });
      updates.supplier = supplier._id;
      updates.supplierName = supplier.name;
    }
    const balances = purchaseBalances(folder);
    if (Object.hasOwn(updates, "billAmount") && Number(updates.billAmount) < balances.billPaid) {
      return response.status(400).json({ error: "Bill amount cannot be less than the payments already recorded." });
    }
    if (Object.hasOwn(updates, "biltyAmount") && Number(updates.biltyAmount) < balances.biltyPaid) {
      return response.status(400).json({ error: "Bilty charges cannot be less than the payments already recorded." });
    }
    folder.set(updates);
    await folder.save();
    return response.json({ folder: serialize(folder) });
  } catch (error) {
    return next(error);
  }
});

router.post("/:id/payments", async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: "Invalid purchase folder ID." });
  try {
    const folder = await PurchaseFolder.findById(request.params.id);
    if (!folder) return response.status(404).json({ error: "Purchase folder not found." });

    const { type, amount, paidAt, method, reference, note } = request.body ?? {};
    const problem = paymentError(folder, type, amount);
    if (problem) return response.status(400).json({ error: problem });
    if (paidAt !== undefined && (typeof paidAt !== "string" || Number.isNaN(Date.parse(paidAt)))) {
      return response.status(400).json({ error: "Enter a valid payment date." });
    }

    folder.payments.push({
      type,
      amount,
      ...(paidAt ? { paidAt } : {}),
      method: typeof method === "string" ? method : "cash",
      reference: typeof reference === "string" ? reference : "",
      note: typeof note === "string" ? note : "",
    });
    await folder.save();
    return response.status(201).json({ folder: serialize(folder) });
  } catch (error) {
    return next(error);
  }
});

export default router;
