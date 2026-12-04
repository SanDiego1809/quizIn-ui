import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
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

export const metadata = rootMetadata();

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={displayFont.variable} suppressHydrationWarning>
      <body>
        <LangProvider>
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
