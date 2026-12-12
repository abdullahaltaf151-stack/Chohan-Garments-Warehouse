import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, readJsonObject, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { purchaseBalances } from "@/lib/finance.js";
import { BillImage } from "@/models/BillImage";
import { PurchaseFolder } from "@/models/PurchaseFolder";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };
const folderFields = ["folderName", "supplier", "purchaseDate", "products", "billAmount", "biltyAmount", "notes"] as const;

function serialize(folder: { toObject?: () => object } | object) {
  const record = "toObject" in folder && typeof folder.toObject === "function" ? folder.toObject() : folder;
  return { ...record, ...purchaseBalances(record) };
}

async function supplierSnapshot(supplierId: unknown) {
  if (typeof supplierId !== "string" || !mongoose.isValidObjectId(supplierId)) return null;
  const supplier = await Supplier.findById(supplierId).select("name").lean();
  return supplier && !Array.isArray(supplier) ? supplier : null;
}

export async function GET(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const folder = await PurchaseFolder.findById(id).lean();
    if (!folder) return NextResponse.json({ error: "Purchase folder not found." }, { status: 404 });
    return NextResponse.json({ folder: serialize(folder) });
  } catch (error) {
    return apiError(error);
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Enter valid purchase folder details." }, { status: 400 });
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const folder = await PurchaseFolder.findById(id);
    if (!folder) return NextResponse.json({ error: "Purchase folder not found." }, { status: 404 });

    const updates: Record<string, unknown> = {};
    for (const field of folderFields) {
      if (Object.hasOwn(body, field)) updates[field] = body[field];
    }
    if (Object.hasOwn(updates, "supplier")) {
      const supplier = await supplierSnapshot(updates.supplier);
      if (!supplier) return NextResponse.json({ error: "Choose an existing supplier." }, { status: 400 });
      updates.supplier = supplier._id;
      updates.supplierName = supplier.name;
    }

    const balances = purchaseBalances(folder);
    if (Object.hasOwn(updates, "billAmount") && Number(updates.billAmount) < balances.billPaid) {
      return NextResponse.json({ error: "Bill amount cannot be less than the payments already recorded." }, { status: 400 });
    }
    if (Object.hasOwn(updates, "biltyAmount") && Number(updates.biltyAmount) < balances.biltyPaid) {
      return NextResponse.json({ error: "Bilty charges cannot be less than the payments already recorded." }, { status: 400 });
    }
    folder.set(updates);
    await folder.save();
    return NextResponse.json({ folder: serialize(folder) });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const folder = await PurchaseFolder.findByIdAndDelete(id);
    if (!folder) return NextResponse.json({ error: "Purchase folder not found." }, { status: 404 });
    await BillImage.deleteMany({ folder: folder._id });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
