import { getTranslations } from "@/lib/i18n";

/**
 * Map socket quiz:error payloads to the active UI language.
 * Prefers `code` when present; falls back to English `message`.
 */
export function formatQuizError(payload, lang = "en") {
  const errors = getTranslations(lang).errors ?? {};
  if (payload?.code && errors[payload.code]) {
    return errors[payload.code];
  }
  return payload?.message || errors.CONNECTION_FAILED || "Something went wrong.";
}

export function formatConnectionError(rawMessage, lang = "en") {
  const errors = getTranslations(lang).errors ?? {};
  const raw = String(rawMessage || "");
  if (
    raw.includes("xhr poll error") ||
    raw.includes("websocket error") ||
    !raw
  ) {
    return errors.CONNECTION_FAILED || raw;
  }
  return raw;
}
