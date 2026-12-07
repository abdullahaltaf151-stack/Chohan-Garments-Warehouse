import { NextRequest, NextResponse } from "next/server";
import { apiError, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { PurchaseFolder } from "@/models/PurchaseFolder";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;

  try {
    await connectToDatabase();
    const [suppliers, folders, sums] = await Promise.all([
      Supplier.countDocuments(),
      PurchaseFolder.countDocuments(),
      PurchaseFolder.aggregate([
        { $group: { _id: null, billTotal: { $sum: "$billAmount" }, biltyTotal: { $sum: "$biltyAmount" } } },
      ]),
    ]);
    const totals = sums[0] ?? { billTotal: 0, biltyTotal: 0 };
    return NextResponse.json({
      suppliers,
      purchaseFolders: folders,
      billTotal: totals.billTotal,
      biltyTotal: totals.biltyTotal,
      combinedTotal: totals.billTotal + totals.biltyTotal,
    });
  } catch (error) {
    return apiError(error);
  }
}
