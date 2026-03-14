import type { Metadata } from "next";
import "./globals.css";
import { SessionBootstrap } from "@/components/platform/SessionBootstrap";

export const metadata: Metadata = {
  title: "Browser CAD Studio",
  description: "Parametric CAD modeling, assemblies, and technical drawings in the browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased" suppressHydrationWarning>
        <SessionBootstrap />
        {children}
      </body>
    </html>
  );
}
