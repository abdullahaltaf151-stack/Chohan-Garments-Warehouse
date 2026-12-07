import { NextRequest, NextResponse } from "next/server";
import { apiError, readJsonObject, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;

  try {
    await connectToDatabase();
    const suppliers = await Supplier.find().sort({ name: 1 }).lean();
    return NextResponse.json({ suppliers });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;
  const body = await readJsonObject(request);
  if (!body) return NextResponse.json({ error: "Enter valid supplier details." }, { status: 400 });

  try {
    await connectToDatabase();
    const supplier = await Supplier.create({
      name: body.name,
      contactPerson: body.contactPerson ?? "",
      phone: body.phone ?? "",
      address: body.address ?? "",
      notes: body.notes ?? "",
    });
    return NextResponse.json({ supplier }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
