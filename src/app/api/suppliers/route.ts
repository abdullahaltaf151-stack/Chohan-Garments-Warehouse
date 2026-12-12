import { NextRequest, NextResponse } from "next/server";
import { apiError, readJsonObject, requireApiSession } from "@/lib/api";
import { connectToDatabase } from "@/lib/mongodb";
import { PurchaseFolder } from "@/models/PurchaseFolder";
import { Supplier } from "@/models/Supplier";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const unauthorized = requireApiSession(request);
  if (unauthorized) return unauthorized;

  try {
    await connectToDatabase();
    const [suppliers, stats] = await Promise.all([
      Supplier.find().sort({ name: 1 }).lean(),
      PurchaseFolder.aggregate<{
        _id: unknown;
        folderCount: number;
        total: number;
        paid: number;
        lastPurchase: string | null;
        folderNames: string[];
        products: string[];
      }>([
        { $group: {
          _id: "$supplier",
          folderCount: { $sum: 1 },
          total: { $sum: { $add: [{ $ifNull: ["$billAmount", 0] }, { $ifNull: ["$biltyAmount", 0] }] } },
          paid: { $sum: { $sum: "$payments.amount" } },
          lastPurchase: { $max: "$purchaseDate" },
          folderNames: { $push: "$folderName" },
          products: { $push: "$products" },
        } },
      ]),
    ]);
    const statsBySupplier = new Map(stats.map((item) => [String(item._id), item]));
    return NextResponse.json({
      suppliers: suppliers.map((supplier) => {
        const item = statsBySupplier.get(String(supplier._id));
        const total = item?.total ?? 0;
        const paid = item?.paid ?? 0;
        return {
          ...supplier,
          folderCount: item?.folderCount ?? 0,
          total,
          paid,
          remaining: Math.max(0, total - paid),
          lastPurchase: item?.lastPurchase ?? null,
          // Folder names and product notes, so suppliers can be found by what they supply.
          searchText: [...(item?.folderNames ?? []), ...(item?.products ?? [])].join(" ").slice(0, 20000),
        };
      }),
    });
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
