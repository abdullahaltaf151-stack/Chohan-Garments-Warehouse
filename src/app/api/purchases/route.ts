import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, readJsonObject, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { escapeSearch, purchaseBalances } from "@/lib/finance.js";
import { PurchaseFolder } from "@/models/PurchaseFolder";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

function serialize(folder: { toObject?: () => object } | object) {
  const record = "toObject" in folder && typeof folder.toObject === "function" ? folder.toObject() : folder;
  return { ...record, ...purchaseBalances(record) };
}

async function supplierSnapshot(supplierId: unknown) {
  if (typeof supplierId !== "string" || !mongoose.isValidObjectId(supplierId)) return null;
  const supplier = await Supplier.findById(supplierId).select("name").lean();
  return supplier && !Array.isArray(supplier) ? supplier : null;
}

export async function GET(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;

  try {
    await connectToDatabase();
    const queryText = request.nextUrl.searchParams.get("q");
    const query = queryText
      ? { $or: [
        { folderName: new RegExp(escapeSearch(queryText), "i") },
        { supplierName: new RegExp(escapeSearch(queryText), "i") },
        { products: new RegExp(escapeSearch(queryText), "i") },
      ] }
      : {};
    const folders = await PurchaseFolder.find(query).sort({ purchaseDate: -1, createdAt: -1 }).limit(200).lean();
    return NextResponse.json({ folders: folders.map(serialize) });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Enter valid purchase folder details." }, { status: 400 });

  try {
    await connectToDatabase();
    const supplier = await supplierSnapshot(body.supplier);
    if (!supplier) return NextResponse.json({ error: "Choose an existing supplier." }, { status: 400 });

    const folder = await PurchaseFolder.create({
      folderName: body.folderName,
      supplier: supplier._id,
      supplierName: supplier.name,
      purchaseDate: body.purchaseDate,
      products: body.products ?? "",
      billAmount: body.billAmount ?? 0,
      biltyAmount: body.biltyAmount ?? 0,
      notes: body.notes ?? "",
    });
    return NextResponse.json({ folder: serialize(folder) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
