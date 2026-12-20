import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isLocalePrefixedProtectedPath, localeRequest } from "@/lib/site/localeRequest";

const authEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY
);

const isProtectedRoute = createRouteMatcher([
  "/profile(.*)",
  "/fr/profile(.*)",
  "/es/profile(.*)",
  "/api/me(.*)",
  "/api/stripe/checkout(.*)",
  "/api/stripe/portal(.*)",
]);

const isStripeWebhook = createRouteMatcher(["/api/stripe/webhook(.*)"]);
const isClerkWebhook = createRouteMatcher(["/api/clerk/webhook(.*)"]);

function withLocale(req, response) {
  return localeRequest(req) || response || NextResponse.next();
}

export default authEnabled
  ? clerkMiddleware(async (auth, req) => {
      if (isStripeWebhook(req) || isClerkWebhook(req)) {
        return NextResponse.next();
      }
      if (isProtectedRoute(req) || isLocalePrefixedProtectedPath(req.nextUrl.pathname)) {
        const signIn = new URL("/sign-in", req.url);
        signIn.searchParams.set("redirect_url", req.url);
        await auth.protect({ unauthenticatedUrl: signIn.toString() });
      }
      return withLocale(req);
    })
  : function middleware(req) {
      return withLocale(req);
    };

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/:path*",
  ],
};
