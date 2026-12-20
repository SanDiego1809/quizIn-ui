import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";

export const runtime = "nodejs";

export async function POST(request) {
  let event;
  try {
    event = await verifyWebhook(request);
  } catch (err) {
    console.error("[clerk/webhook] verification", err?.message);
    return Response.json({ error: "Verification failed." }, { status: 400 });
  }

  if (event.type === "user.deleted" && isDatabaseConfigured()) {
    const clerkUserId = event.data?.id;
    if (clerkUserId) {
      await prisma.userProfile.deleteMany({ where: { clerkUserId } });
    }
  }

  return Response.json({ received: true });
}
