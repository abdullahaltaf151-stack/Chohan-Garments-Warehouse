import { Boxes, ChartNoAxesCombined, LayoutDashboard, PackagePlus, Settings, ShoppingCart, Truck, Users, WalletCards } from "lucide-react";

export const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Suppliers", href: "/suppliers", icon: Truck },
  { label: "Products", href: "/products", icon: Boxes },
  { label: "Categories", href: "/categories", icon: Boxes },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Purchases", href: "/purchases", icon: PackagePlus },
  { label: "Sales", href: "/sales", icon: ShoppingCart },
  { label: "Inventory", href: "/inventory", icon: Boxes },
  { label: "Payments", href: "/payments", icon: WalletCards },
  { label: "Reports", href: "/reports", icon: ChartNoAxesCombined },
  { label: "Settings", href: "/settings", icon: Settings },
];
