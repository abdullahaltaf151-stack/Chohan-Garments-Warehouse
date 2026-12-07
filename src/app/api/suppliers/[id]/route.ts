import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { PurchaseFolder } from "@/models/PurchaseFolder";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid supplier ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const supplier = await Supplier.findById(id).lean();
    if (!supplier) return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    return NextResponse.json({ supplier });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid supplier ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const supplier = await Supplier.findById(id).select("_id");
    if (!supplier) return NextResponse.json({ error: "Supplier not found." }, { status: 404 });

    const linkedFolder = await PurchaseFolder.exists({ supplier: supplier._id });
    if (linkedFolder) {
      return NextResponse.json({
        error: "This supplier is linked to purchase folders. Reassign or delete those folders before deleting the supplier.",
      }, { status: 409 });
    }

    const deletedSupplier = await Supplier.findByIdAndDelete(id);
    if (!deletedSupplier) return NextResponse.json({ error: "Supplier not found." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
