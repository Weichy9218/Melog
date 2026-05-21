import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "说了吗 Melog",
  description: "把想说但说不出口的话，整理成真的能发给真人的话。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
