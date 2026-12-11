import type { Metadata } from "next";

export const metadata: Metadata = { title: "Tra từ" };

export default function LookupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
