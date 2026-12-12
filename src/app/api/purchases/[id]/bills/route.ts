import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { BillImage } from "@/models/BillImage";
import { PurchaseFolder } from "@/models/PurchaseFolder";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

// Vercel rejects request bodies above ~4.5 MB; the browser compresses photos well below this.
const MAX_BYTES = 4 * 1024 * 1024;
const MAX_PHOTOS_PER_FOLDER = 40;

export async function GET(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const bills = await BillImage.find({ folder: id }).select("-data").sort({ createdAt: -1 }).lean();
    return NextResponse.json({ bills });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Choose a bill photo to upload." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof Blob) || file.size === 0) {
    return NextResponse.json({ error: "Choose a bill photo to upload." }, { status: 400 });
  }
  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image files can be uploaded as bill photos." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "This photo is too large. Try again with a smaller photo." }, { status: 413 });
  }
  const caption = typeof form.get("caption") === "string" ? String(form.get("caption")).slice(0, 200) : "";

  try {
    await connectToDatabase();
    const folder = await PurchaseFolder.exists({ _id: id });
    if (!folder) return NextResponse.json({ error: "Purchase folder not found." }, { status: 404 });
    const count = await BillImage.countDocuments({ folder: id });
    if (count >= MAX_PHOTOS_PER_FOLDER) {
      return NextResponse.json({ error: `A folder can hold up to ${MAX_PHOTOS_PER_FOLDER} bill photos.` }, { status: 400 });
    }

    const bill = await BillImage.create({
      folder: id,
      contentType: file.type,
      size: file.size,
      data: Buffer.from(await file.arrayBuffer()),
      caption,
    });
    const { data: _data, ...meta } = bill.toObject();
    void _data;
    return NextResponse.json({ bill: meta }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
