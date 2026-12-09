import type { Metadata, Viewport } from "next";
import { plusJakarta, plusJakartaAccent } from "./fonts";
import "./globals.css";
import { ListoBoxProvider } from "@/context/ListoBoxContext";
import { PwaRegister } from "@/components/ui/PwaRegister";

export const metadata: Metadata = {
  applicationName: "ListoBox",
  title: "ListoBox — Esta semana cocinas como Chef en casa",
  description:
    "Ingredientes frescos dosificados al gramo, recetas paso a paso de autor listas en 20 minutos. Sin cláusulas de permanencia.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ListoBox",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#00473c",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es-CO"
      className={`${plusJakarta.variable} ${plusJakartaAccent.variable}`}
    >
      <body className="bg-cream-canvas text-forest-shadow font-sans antialiased overflow-hidden">
        <PwaRegister />
        <ListoBoxProvider>{children}</ListoBoxProvider>
      </body>
    </html>
  );
}
