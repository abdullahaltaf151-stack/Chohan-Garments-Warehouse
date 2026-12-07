import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../../client/src/styles.css";

export const metadata: Metadata = {
  title: "Chohan Garments — Purchase Records",
  description: "Local supplier and purchase folder records",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
