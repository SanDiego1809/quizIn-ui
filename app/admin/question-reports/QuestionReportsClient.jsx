"use client";

import { useCallback, useEffect, useState } from "react";
import classes from "./page.module.css";

const STORAGE_KEY = "quizin_question_feedback_admin_key";

function readStoredKey() {
  try {
    return localStorage.getItem(STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

export default function QuestionReportsClient() {
  const [adminKey, setAdminKey] = useState("");
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);

  useEffect(() => {
    setAdminKey(readStoredKey());
  }, []);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      try {
        localStorage.setItem(STORAGE_KEY, adminKey);
      } catch {
        // ignore
      }
      const res = await fetch("/api/admin/question-reports?limit=100", {
        headers: { "x-question-feedback-key": adminKey },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReports([]);
        setError(data.error || `Request failed (${res.status})`);
        setLoadedOnce(true);
        return;
      }
      setReports(Array.isArray(data.reports) ? data.reports : []);
      setLoadedOnce(true);
    } catch (err) {
      setError(err?.message || "Could not load reports.");
      setReports([]);
      setLoadedOnce(true);
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  return (
    <main className={classes.page}>
      <h1 className={classes.title}>Question error reports</h1>
      <p className={classes.lead}>
        Review flags from in-game &quot;Report error&quot; (includes question
        language). Requires <code>QUESTION_FEEDBACK_ADMIN_KEY</code> and{" "}
        <code>DATABASE_URL</code> on the server. Email notify is optional via
        Web3Forms on the socket host.
      </p>

      <form
        className={classes.form}
        onSubmit={(event) => {
          event.preventDefault();
          loadReports();
        }}
      >
        <label className={classes.label} htmlFor="admin-key">
          Admin key
        </label>
        <input
          id="admin-key"
          className={classes.input}
          type="password"
          autoComplete="off"
          value={adminKey}
          onChange={(e) => setAdminKey(e.target.value)}
          placeholder="QUESTION_FEEDBACK_ADMIN_KEY"
        />
        <button type="submit" className={classes.button} disabled={loading || !adminKey}>
          {loading ? "Loading…" : "Load reports"}
        </button>
      </form>

      {error ? (
        <p className={classes.error} role="alert">
          {error}
        </p>
      ) : null}

      {!error && !loading && loadedOnce && reports.length === 0 ? (
        <p className={classes.empty}>No reports yet.</p>
      ) : null}

      <ul className={classes.list}>
        {reports.map((report) => (
          <li key={report.id} className={classes.card}>
            <div className={classes.meta}>
              <strong>{report.mode}</strong>
              <span className={classes.lang}>
                {(report.questionLang || "?").toUpperCase()}
              </span>
              <span>{report.questionId}</span>
              <time dateTime={report.createdAt}>
                {report.createdAt
                  ? new Date(report.createdAt).toLocaleString()
                  : "—"}
              </time>
            </div>
            {report.questionText ? (
              <p className={classes.text}>{report.questionText}</p>
            ) : null}
            {report.note ? <p className={classes.note}>Note: {report.note}</p> : null}
            {Array.isArray(report.optionsJson) ? (
              <ol className={classes.options}>
                {report.optionsJson.map((option, index) => (
                  <li
                    key={`${report.id}-${index}`}
                    className={
                      index === report.correctIndex ? classes.correct : undefined
                    }
                  >
                    {option}
                  </li>
                ))}
              </ol>
            ) : null}
          </li>
        ))}
      </ul>
    </main>
  );
}
