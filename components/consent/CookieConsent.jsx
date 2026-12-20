"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/components/site/LangProvider";
import { getTranslations } from "@/lib/i18n";
import { localizedPath } from "@/lib/site/localePath";
import classes from "./CookieConsent.module.css";

const STORAGE_KEY = "sandiparty_analytics_consent";
const LEGACY_STORAGE_KEY = "quizin_analytics_consent";
const GA_ID = process.env.NEXT_PUBLIC_GA_ID;

function loadGtag(id) {
  if (!id) return;
  if (typeof window === "undefined") return;
  if (window.__quizin_gtag_loaded) return;

  const script = document.createElement("script");
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  script.async = true;
  document.head.appendChild(script);

  const inline = document.createElement("script");
  inline.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${id}', { anonymize_ip: true });
  `;
  document.head.appendChild(inline);
  window.__quizin_gtag_loaded = true;
}

function readStoredConsent() {
  try {
    return (
      localStorage.getItem(STORAGE_KEY) ||
      localStorage.getItem(LEGACY_STORAGE_KEY)
    );
  } catch {
    return null;
  }
}

function writeStoredConsent(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // ignore quota / private mode failures
  }
}

export default function CookieConsent() {
  const { lang } = useLang();
  const t = getTranslations(lang).cookies ?? {};
  // undefined = not hydrated yet; null = no choice; granted | denied = chosen
  const [consent, setConsent] = useState(undefined);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setConsent(readStoredConsent());
    const reopen = () => setConsent(null);
    window.addEventListener("sandiparty:cookie-settings", reopen);
    return () => window.removeEventListener("sandiparty:cookie-settings", reopen);
  }, []);

  useEffect(() => {
    if (consent === "granted") {
      loadGtag(GA_ID);
    }
  }, [consent]);

  function choose(value) {
    writeStoredConsent(value);
    setConsent(value);
  }

  if (!GA_ID || !mounted || consent === undefined || consent) {
    return null;
  }

  return createPortal(
    <div
      className={classes.banner}
      role="dialog"
      aria-live="polite"
      aria-label={t.ariaLabel ?? "Cookie consent"}
    >
      <div className={classes.copy}>
        <div className={classes.title}>
          {t.title ?? "We use cookies for analytics"}
        </div>
        <div className={classes.body}>
          {t.body ??
            "We use Google Analytics to measure site usage. Accept to enable analytics, or decline to opt out."}{" "}
          <a href={localizedPath("/privacy", lang)} className={classes.privacy}>
            {t.privacy ?? "Privacy"}
          </a>
        </div>
      </div>
      <div className={classes.actions}>
        <button
          type="button"
          className={classes.decline}
          onClick={() => choose("denied")}
        >
          {t.decline ?? "Decline"}
        </button>
        <button
          type="button"
          className={classes.accept}
          onClick={() => choose("granted")}
        >
          {t.accept ?? "Accept"}
        </button>
      </div>
    </div>,
    document.body
  );
}
