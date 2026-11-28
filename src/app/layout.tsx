import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { isLocale } from "@/features/preferences/copy";
import { PreferencesProvider } from "@/features/preferences/Preferences";
import { RegisterWorker } from "@/features/pwa/RegisterWorker";
import "arca-web-ui-components/theme.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ARCA · Catalogue studio", template: "%s · ARCA" },
  description:
    "Product image classification and catalogue review with Oblique.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "ARCA" },
  icons: { apple: "/pwa/icon-192.png" },
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#101616" },
    { media: "(prefers-color-scheme: light)", color: "#f3f7f6" },
  ],
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  const jar = await cookies();
  const storedLocale = jar.get("arca-language")?.value;
  const locale = isLocale(storedLocale) ? storedLocale : "en";
  const theme = jar.get("arca-theme")?.value === "light" ? "light" : "dark";
  return (
    <html lang={locale} data-theme={theme}>
      <body>
        <PreferencesProvider initialLocale={locale} initialTheme={theme}>
          {children}
        </PreferencesProvider>
        <RegisterWorker />
      </body>
    </html>
  );
}
