import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { apiError, readJsonObject, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { paymentError, purchaseBalances } from "@/lib/finance.js";
import { PurchaseFolder } from "@/models/PurchaseFolder";

export const runtime = "nodejs";

type RouteContext = { params: Promise<{ id: string }> };

function serialize(folder: { toObject?: () => object } | object) {
  const record = "toObject" in folder && typeof folder.toObject === "function" ? folder.toObject() : folder;
  return { ...record, ...purchaseBalances(record) };
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Enter valid payment details." }, { status: 400 });
  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: "Invalid purchase folder ID." }, { status: 400 });
  }

  try {
    await connectToDatabase();
    const folder = await PurchaseFolder.findById(id);
    if (!folder) return NextResponse.json({ error: "Purchase folder not found." }, { status: 404 });

    const problem = paymentError(folder, body.type, body.amount);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    if (body.paidAt !== undefined && (typeof body.paidAt !== "string" || Number.isNaN(Date.parse(body.paidAt)))) {
      return NextResponse.json({ error: "Enter a valid payment date." }, { status: 400 });
    }

    folder.payments.push({
      type: body.type,
      amount: body.amount,
      ...(body.paidAt ? { paidAt: body.paidAt } : {}),
      method: typeof body.method === "string" ? body.method : "cash",
      reference: typeof body.reference === "string" ? body.reference : "",
      note: typeof body.note === "string" ? body.note : "",
    });
    await folder.save();
    return NextResponse.json({ folder: serialize(folder) }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
