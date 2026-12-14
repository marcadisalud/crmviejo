import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Marcadi | CRM",
  description: "Espacio de trabajo Marcadi",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}</body></html>;
}
