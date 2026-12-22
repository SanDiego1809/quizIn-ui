import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { headers } from "next/headers";
import { rootMetadata } from "@/lib/site/metadata";
import CookieConsent from "@/components/consent/CookieConsent";
import Analytics from "@/components/analytics/Analytics";
import AuthProvider from "@/components/auth/AuthProvider";
import ClerkLocaleProvider from "@/components/auth/ClerkLocaleProvider";
import LangProvider from "@/components/site/LangProvider";
import SiteChrome from "@/components/site/SiteChrome";

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

export async function generateMetadata() {
  const headerStore = await headers();
  return rootMetadata(headerStore.get("x-sandiparty-lang") || "en");
}

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }) {
  const headerStore = await headers();
  const lang = headerStore.get("x-sandiparty-lang") || "en";
  return (
    <html lang={lang} className={displayFont.variable} suppressHydrationWarning>
      <body>
        <LangProvider initialLang={lang}>
          <ClerkLocaleProvider>
            <AuthProvider>
              <SiteChrome>{children}</SiteChrome>
              <Analytics />
              <CookieConsent />
            </AuthProvider>
          </ClerkLocaleProvider>
        </LangProvider>
      </body>
    </html>
  );
}
