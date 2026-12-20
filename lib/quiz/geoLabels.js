import geoCapitals from "@/lib/quiz/data/geoCapitals.json";
import geoCountries from "@/lib/quiz/data/geoCountries.json";

function normalizeLang(lang) {
  const value = String(lang || "en")
    .trim()
    .toLowerCase();
  if (value.startsWith("fr")) return "fr";
  if (value.startsWith("es")) return "es";
  return "en";
}

function normalizeCode(countryCode) {
  return String(countryCode || "")
    .trim()
    .toLowerCase();
}

function codeFromCountryName(name) {
  const needle = String(name || "")
    .trim()
    .toLowerCase();
  if (!needle) return "";
  for (const labels of Object.values(geoCountries)) {
    for (const [code, label] of Object.entries(labels || {})) {
      if (String(label).trim().toLowerCase() === needle) return code;
    }
  }
  return "";
}

export function getCountryLabel(countryCode, lang = "en", fallback = "") {
  const code = normalizeCode(countryCode) || codeFromCountryName(fallback);
  const locale = normalizeLang(lang);
  return (
    geoCountries[locale]?.[code] ||
    geoCountries.en?.[code] ||
    fallback ||
    code.toUpperCase()
  );
}

function codeFromCapitalName(name) {
  const needle = String(name || "")
    .trim()
    .toLowerCase();
  if (!needle) return "";
  for (const labels of Object.values(geoCapitals)) {
    for (const [code, label] of Object.entries(labels || {})) {
      if (String(label).trim().toLowerCase() === needle) return code;
    }
  }
  return "";
}

export function getCapitalLabel(countryCode, lang = "en", fallback = "") {
  const code = normalizeCode(countryCode) || codeFromCapitalName(fallback);
  const locale = normalizeLang(lang);
  return (
    geoCapitals[locale]?.[code] ||
    geoCapitals.en?.[code] ||
    fallback ||
    ""
  );
}
