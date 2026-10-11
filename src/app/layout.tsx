import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kasya",
  description: "Allowance and daily spending runway planner",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
