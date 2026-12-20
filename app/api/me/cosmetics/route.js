import { auth } from "@clerk/nextjs/server";
import {
  ensureUserProfile,
  serializeProfile,
} from "@/lib/db/profile";
import { isDatabaseConfigured, prisma } from "@/lib/db/prisma";
import { isClerkEnabled } from "@/lib/auth/clerk";
import {
  catalogEntry,
  listPurchasableShopItems,
  listShopItems,
  normalizeUnlocked,
} from "@/lib/quiz/cosmetics";

export async function GET() {
  if (!isClerkEnabled()) {
    return Response.json({ error: "Auth is not configured." }, { status: 503 });
  }
  if (!isDatabaseConfigured()) {
    return Response.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await ensureUserProfile(userId);
  const unlockedCosmetics = normalizeUnlocked(profile.unlockedCosmetics);
  return Response.json({
    shop: listShopItems(),
    purchasable: listPurchasableShopItems({
      plan: profile.plan,
      unlockedCosmetics,
    }),
    unlockedCosmetics,
    credits: profile.credits,
    plan: profile.plan,
  });
}

export async function POST(request) {
  if (!isClerkEnabled()) {
    return Response.json({ error: "Auth is not configured." }, { status: 503 });
  }
  if (!isDatabaseConfigured()) {
    return Response.json(
      { error: "Database is not configured." },
      { status: 503 }
    );
  }

  const { userId } = await auth();
  if (!userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const entry = catalogEntry(body.catalogId);
  if (!entry) {
    return Response.json(
      { error: "Unknown or free cosmetic — nothing to unlock." },
      { status: 400 }
    );
  }

  await ensureUserProfile(userId);

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "UserProfile" WHERE "clerkUserId" = ${userId} FOR UPDATE`;
      const profile = await tx.userProfile.findUnique({
        where: { clerkUserId: userId },
      });
      if (!profile) {
        const error = new Error("Profile not found.");
        error.status = 404;
        throw error;
      }
      const unlocked = normalizeUnlocked(profile.unlockedCosmetics);
      if (unlocked.includes(entry.catalogId)) {
        return { profile, alreadyOwned: true };
      }
      if (profile.plan === "premium" && !entry.earnOnly) {
        const error = new Error("Premium already includes this cosmetic.");
        error.status = 400;
        error.code = "PREMIUM_INCLUDES";
        throw error;
      }
      if (profile.credits < entry.creditCost) {
        const error = new Error(
          `Need ${entry.creditCost} credits (you have ${profile.credits}).`
        );
        error.status = 402;
        error.code = "INSUFFICIENT_CREDITS";
        throw error;
      }

      const spent = await tx.userProfile.updateMany({
        where: {
          clerkUserId: userId,
          credits: { gte: entry.creditCost },
        },
        data: { credits: { decrement: entry.creditCost } },
      });
      if (spent.count !== 1) {
        const error = new Error("Not enough credits.");
        error.status = 402;
        error.code = "INSUFFICIENT_CREDITS";
        throw error;
      }

      const next = await tx.userProfile.findUnique({
        where: { clerkUserId: userId },
      });
      const nextUnlocked = normalizeUnlocked(next.unlockedCosmetics);
      if (nextUnlocked.includes(entry.catalogId)) {
        await tx.userProfile.update({
          where: { clerkUserId: userId },
          data: { credits: { increment: entry.creditCost } },
        });
        return { profile: next, alreadyOwned: true };
      }

      const saved = await tx.userProfile.update({
        where: { clerkUserId: userId },
        data: { unlockedCosmetics: [...nextUnlocked, entry.catalogId] },
      });
      return { profile: saved, alreadyOwned: false };
    });

    if (updated.alreadyOwned) {
      return Response.json({
        profile: serializeProfile(updated.profile),
        alreadyOwned: true,
      });
    }
    return Response.json({
      profile: serializeProfile(updated.profile),
      unlocked: entry,
    });
  } catch (err) {
    return Response.json(
      { error: err?.message || "Could not unlock cosmetic.", code: err?.code },
      { status: err?.status || 500 }
    );
  }
}
