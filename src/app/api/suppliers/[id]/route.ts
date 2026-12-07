import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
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
