import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import purchasesRouter from "./routes/purchases.js";
import suppliersRouter from "./routes/suppliers.js";
import { requireSession } from "./auth.js";
import { PurchaseFolder } from "./models/PurchaseFolder.js";
import { Supplier } from "./models/Supplier.js";

dotenv.config({ path: ".env.local" });
dotenv.config();

const app = express();
const port = Number(process.env.PORT ?? 4000);
const mongoUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/chohan_garments";

app.disable("x-powered-by");
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/api/auth", authRouter);
app.use("/api", requireSession);
app.use("/api/suppliers", suppliersRouter);
app.use("/api/purchases", purchasesRouter);

app.get("/api/dashboard", async (_request, response, next) => {
  try {
    const [suppliers, folders, sums] = await Promise.all([
      Supplier.countDocuments(),
      PurchaseFolder.countDocuments(),
      PurchaseFolder.aggregate([
        { $group: { _id: null, billTotal: { $sum: "$billAmount" }, biltyTotal: { $sum: "$biltyAmount" } } },
      ]),
    ]);
    return response.json({
      suppliers,
      purchaseFolders: folders,
      billTotal: sums[0]?.billTotal ?? 0,
      biltyTotal: sums[0]?.biltyTotal ?? 0,
      combinedTotal: (sums[0]?.billTotal ?? 0) + (sums[0]?.biltyTotal ?? 0),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/health", (_request, response) => response.json({ ok: true }));

app.use((error, _request, response, _next) => {
  if (error?.name === "ValidationError") {
    return response.status(400).json({ error: Object.values(error.errors).map((item) => item.message).join(" ") });
  }
  if (error?.code === 11000) return response.status(409).json({ error: "A record with that value already exists." });
  console.error("API request failed:", error?.message ?? error);
  return response.status(500).json({ error: "The request could not be completed." });
});

try {
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  const host = process.env.HOST ?? (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
  app.listen(port, host, () => {
    console.log(`Chohan Garments API listening on http://127.0.0.1:${port}`);
    console.log(`Connected to MongoDB database "${mongoose.connection.name}".`);
  });
} catch (error) {
  console.error("MongoDB connection failed:", error.name ?? "Unknown error");
  process.exitCode = 1;
}
