import { Router } from "express";
import mongoose from "mongoose";
import { Supplier } from "../models/Supplier.js";

const router = Router();

router.get("/", async (_request, response, next) => {
  try {
    const suppliers = await Supplier.find().sort({ name: 1 }).lean();
    return response.json({ suppliers });
  } catch (error) {
    return next(error);
  }
});

router.post("/", async (request, response, next) => {
  try {
    const supplier = await Supplier.create({
      name: request.body?.name,
      contactPerson: request.body?.contactPerson ?? "",
      phone: request.body?.phone ?? "",
      address: request.body?.address ?? "",
      notes: request.body?.notes ?? "",
    });
    return response.status(201).json({ supplier });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ error: "Invalid supplier ID." });
  try {
    const supplier = await Supplier.findById(request.params.id).lean();
    if (!supplier) return response.status(404).json({ error: "Supplier not found." });
    return response.json({ supplier });
  } catch (error) {
    return next(error);
  }
});

export default router;
