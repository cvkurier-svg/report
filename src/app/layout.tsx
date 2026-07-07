import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "System zarządzania błędami kurierów",
  description: "Zgłaszanie i obsługa błędów kurierów dla biur logistycznych",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pl" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
