"use client";

import { Boxes, PackagePlus, ShoppingCart, Truck, WalletCards } from "lucide-react";
import Link from "next/link";

const cards = [
  { label: "Total Products", value: "—", icon: Boxes, href: "/products" },
  { label: "Suppliers", value: "—", icon: Truck, href: "/suppliers" },
  { label: "Purchases", value: "—", icon: PackagePlus, href: "/purchases" },
  { label: "Sales Revenue", value: "—", icon: ShoppingCart, href: "/sales" },
  { label: "Supplier Outstanding", value: "—", icon: WalletCards, href: "/payments" },
];

export default function DashboardPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
        <div><h1 style={{ margin: 0, fontSize: 26 }}>Business Overview</h1><p style={{ margin: "6px 0", color: "#78859a" }}>Chohan Garments • Monday, 7 December 2026</p></div>
        <Link href="/purchases" className="cg-btn cg-btn-primary" style={{ textDecoration: "none" }}>+ New Purchase</Link>
      </div>
      {!configured && (
        <div className="cg-card" style={{ borderLeft: "4px solid #b79a5b", padding: 16, marginBottom: 18 }}>
          <strong>Supabase setup required.</strong> Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, then apply the database migration.
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14 }}>
        {cards.map(({ label, value, icon: Icon, href }) => (
          <Link href={href} key={label} className="cg-card" style={{ padding: 18, textDecoration: "none", color: "inherit" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={{ color: "#78859a", fontSize: 13 }}>{label}</span><Icon size={18} color="#b79a5b" /></div>
            <div style={{ fontSize: 24, fontWeight: 850, marginTop: 14 }}>{value}</div>
          </Link>
        ))}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14, marginTop: 14 }}>
        <div className="cg-card" style={{ padding: 18, minHeight: 280 }}>
          <h3 style={{ marginTop: 0 }}>Purchase vs Sales</h3>
          <div style={{ height: 220, display: "grid", placeItems: "center", color: "#8b96a8", borderTop: "1px solid #edf0f5" }}>Chart appears after transactions are recorded</div>
        </div>
        <div className="cg-card" style={{ padding: 18 }}>
          <h3 style={{ marginTop: 0 }}>Low Stock Alerts</h3>
          <p style={{ color: "#8b96a8", fontSize: 14 }}>No low-stock records available.</p>
        </div>
      </div>
    </div>
  );
}
