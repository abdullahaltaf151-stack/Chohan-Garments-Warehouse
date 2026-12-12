import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { BillImage } from "@/models/BillImage";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid bill photo ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const bill = await BillImage.findById(id);
    if (!bill) return NextResponse.json({ error: "Bill photo not found." }, { status: 404 });
    const bytes = new Uint8Array(bill.data);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": bill.contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, max-age=86400",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid bill photo ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const bill = await BillImage.findByIdAndDelete(id);
    if (!bill) return NextResponse.json({ error: "Bill photo not found." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    return apiError(error);
  }
}
