import { NextResponse } from "next/server";
import { prisma, isDatabaseConfigured } from "@/lib/db/prisma";

/**
 * List flagged questions for review.
 * Auth: header `x-question-feedback-key` must match QUESTION_FEEDBACK_ADMIN_KEY.
 */
function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

function requireAdminKey(request) {
  const expected = process.env.QUESTION_FEEDBACK_ADMIN_KEY;
  const provided = request.headers.get("x-question-feedback-key");
  if (!expected || provided !== expected) return unauthorized();
  return null;
}

function databaseUnavailable() {
  return NextResponse.json(
    { error: "Database is not configured." },
    { status: 503 }
  );
}

export async function GET(request) {
  const denied = requireAdminKey(request);
  if (denied) return denied;

  if (!isDatabaseConfigured()) return databaseUnavailable();

  const limit = Math.min(
    100,
    Math.max(1, Number(request.nextUrl.searchParams.get("limit")) || 50)
  );
  const status = String(
    request.nextUrl.searchParams.get("status") || "unresolved"
  ).toLowerCase();

  const where =
    status === "all"
      ? {}
      : status === "resolved"
        ? { resolvedAt: { not: null } }
        : { resolvedAt: null };

  const reports = await prisma.questionErrorReport.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  const questionIds = [...new Set(reports.map((report) => report.questionId))];
  const scores = questionIds.length
    ? await prisma.questionDifficultyScore.findMany({
        where: { questionId: { in: questionIds } },
      })
    : [];
  const scoresById = new Map(scores.map((row) => [row.questionId, row]));

  return NextResponse.json({
    reports: reports.map((report) => {
      const score = scoresById.get(report.questionId);
      return {
        ...report,
        difficulty: score
          ? {
              score: score.score,
              upVotes: score.upVotes,
              downVotes: score.downVotes,
              reportCount: score.reportCount,
            }
          : {
              score: 0,
              upVotes: 0,
              downVotes: 0,
              reportCount: 0,
            },
      };
    }),
  });
}

export async function PATCH(request) {
  const denied = requireAdminKey(request);
  if (denied) return denied;

  if (!isDatabaseConfigured()) return databaseUnavailable();

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id || "").trim();
  if (!id) {
    return NextResponse.json({ error: "Missing report id." }, { status: 400 });
  }

  const resolved = Boolean(body?.resolved);
  try {
    const report = await prisma.questionErrorReport.update({
      where: { id },
      data: { resolvedAt: resolved ? new Date() : null },
    });
    return NextResponse.json({ report });
  } catch (err) {
    if (err?.code === "P2025") {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }
    throw err;
  }
}
