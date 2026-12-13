import { Fraunces, Manrope } from "next/font/google";
import Providers from "./providers";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz", "SOFT"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata = {
  title: { default: "MStore — Store Inventory & Orders", template: "%s · MStore" },
  description:
    "MStore is a multi-product store system: a curated catalogue for staff, stock-accurate ordering, and a full admin suite for inventory, orders and team approvals.",
};

export const viewport = { themeColor: "#141311" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${manrope.variable} h-full`}>
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
