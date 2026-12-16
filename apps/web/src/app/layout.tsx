import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PropertySphere — Property intelligence, simplified",
  description: "A unified workspace for property owners, brokers, tenants and facility teams."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
