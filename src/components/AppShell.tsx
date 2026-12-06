"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { navigation } from "@/lib/modules";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const saved = window.localStorage.getItem("chohan-theme");
    return saved ? saved === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    localStorage.setItem("chohan-theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <aside className="cg-card" style={{ width: open ? 240 : 224, position: "fixed", inset: "12px auto 12px 12px", zIndex: 30, display: "flex", flexDirection: "column", overflow: "hidden", transition: ".2s" }}>
        <div style={{ height: 78, display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", borderBottom: "1px solid #edf0f5" }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "#18284a", color: "#d9bc73", display: "grid", placeItems: "center", fontWeight: 900, fontSize: 18 }}>CG</div>
          <div><div style={{ fontWeight: 800, color: "#18284a" }} className="brand-name">CHOHAN</div><div style={{ color: "#a98a48", fontSize: 10, letterSpacing: 2 }}>GARMENTS</div></div>
        </div>
        <nav style={{ padding: "10px", flex: 1, overflowY: "auto" }}>
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href} style={{ display: "flex", alignItems: "center", gap: 10, color: active ? "#18284a" : "#67758b", textDecoration: "none", background: active ? "#f1eedf" : "transparent", borderRadius: 9, padding: "10px 12px", marginBottom: 3, fontSize: 14, fontWeight: active ? 800 : 600 }}>
                <Icon size={18} /> {item.label}
              </Link>
            );
          })}
        </nav>
        <div style={{ padding: 12, borderTop: "1px solid #edf0f5", color: "#748096", fontSize: 12 }}>Multan, Pakistan</div>
      </aside>
      <main style={{ marginLeft: 248, width: "calc(100% - 248px)", minHeight: "100vh" }}>
        <header style={{ height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", borderBottom: "1px solid #e6ebf3", background: "rgba(255,255,255,.92)", position: "sticky", top: 0, zIndex: 20 }}>
          <button className="cg-btn" style={{ background: "transparent", color: "#66758a" }} onClick={() => setOpen(!open)}><Menu size={20} /></button>
          <button className="cg-btn" style={{ background: "#f0f3f8", color: "#18284a" }} onClick={toggleTheme}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
        </header>
        <div style={{ padding: "24px 28px 40px", maxWidth: 1500, margin: "0 auto" }}>{children}</div>
      </main>
    </div>
  );
}
