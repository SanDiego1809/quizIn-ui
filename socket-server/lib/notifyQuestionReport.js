/**
 * Best-effort email when a question is flagged (Web3Forms — free, 250/month).
 * Set WEB3FORMS_ACCESS_KEY (inbox = email used when creating the key).
 * Optional: REPORT_NOTIFY_EMAIL (form “from” field; not the inbox target).
 * Never throws — callers persist to DB/JSONL first; quota/errors only affect email.
 */

async function notifyQuestionReport(report) {
  const results = { email: null };

  const web3Key = process.env.WEB3FORMS_ACCESS_KEY;
  if (!web3Key) {
    return results;
  }

  const lines = [
    "SandiParty — question error report",
    `Mode: ${report.mode || "classic"}`,
    `Lang: ${report.questionLang || "(unknown)"}`,
    `Question id: ${report.questionId}`,
    `Text: ${report.questionText || "(none)"}`,
    `Note: ${report.note || "(no note)"}`,
    `Player: ${report.playerKey || "?"}`,
    `When: ${report.at || new Date().toISOString()}`,
  ];
  if (Array.isArray(report.options) && report.options.length) {
    lines.push(
      `Options: ${report.options.map((o, i) => `${i}:${o}`).join(" | ")}`
    );
    if (report.correctIndex != null) {
      lines.push(`Marked correct index: ${report.correctIndex}`);
    }
  }

  try {
    const langTag = report.questionLang ? ` [${report.questionLang}]` : "";
    const body = {
      access_key: web3Key,
      subject: `[SandiParty] Question report${langTag}: ${report.questionId}`,
      from_name: "SandiParty reports",
      message: lines.join("\n"),
      email: process.env.REPORT_NOTIFY_EMAIL || "hello@sandiparty.com",
    };
    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      results.email = "sent";
    } else {
      // Includes monthly free-tier cap (250) and other provider errors.
      let detail = String(res.status);
      try {
        const payload = await res.json();
        if (payload?.message) detail = `${res.status}:${payload.message}`;
      } catch {
        // ignore body parse errors
      }
      results.email = `failed:${detail}`;
    }
  } catch (err) {
    console.error("[notifyQuestionReport] email failed", err);
    results.email = "error";
  }

  return results;
}

module.exports = { notifyQuestionReport };
