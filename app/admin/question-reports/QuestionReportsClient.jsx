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
  const [statusFilter, setStatusFilter] = useState("unresolved");
  const [reports, setReports] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    setAdminKey(readStoredKey());
  }, []);

  const loadReports = useCallback(
    async (nextStatus = statusFilter) => {
      setLoading(true);
      setError(null);
      try {
        try {
          localStorage.setItem(STORAGE_KEY, adminKey);
        } catch {
          // ignore
        }
        const res = await fetch(
          `/api/admin/question-reports?limit=100&status=${encodeURIComponent(nextStatus)}`,
          {
            headers: { "x-question-feedback-key": adminKey },
          }
        );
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
    },
    [adminKey, statusFilter]
  );

  const setResolved = async (report, resolved) => {
    setBusyId(report.id);
    setError(null);
    try {
      const res = await fetch("/api/admin/question-reports", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          "x-question-feedback-key": adminKey,
        },
        body: JSON.stringify({ id: report.id, resolved }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `Request failed (${res.status})`);
        return;
      }
      await loadReports(statusFilter);
    } catch (err) {
      setError(err?.message || "Could not update the report.");
    } finally {
      setBusyId(null);
    }
  };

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
          loadReports(statusFilter);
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
        <div className={classes.filters} role="group" aria-label="Report status">
          {[
            ["unresolved", "Unresolved"],
            ["resolved", "Resolved"],
            ["all", "All"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={
                statusFilter === value ? classes.filterActive : classes.filter
              }
              onClick={() => {
                setStatusFilter(value);
                if (adminKey) loadReports(value);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className={classes.button}
          disabled={loading || !adminKey}
        >
          {loading ? "Loading…" : "Load reports"}
        </button>
      </form>

      {error ? (
        <p className={classes.error} role="alert">
          {error}
        </p>
      ) : null}

      {!error && !loading && loadedOnce && reports.length === 0 ? (
        <p className={classes.empty}>No reports in this filter.</p>
      ) : null}

      <ul className={classes.list}>
        {reports.map((report) => {
          const votes = report.difficulty || {};
          const resolved = Boolean(report.resolvedAt);
          return (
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
                {resolved ? (
                  <span className={classes.resolved}>Resolved</span>
                ) : (
                  <span className={classes.open}>Open</span>
                )}
              </div>
              {report.questionText ? (
                <p className={classes.text}>{report.questionText}</p>
              ) : null}
              {report.note ? (
                <p className={classes.note}>Note: {report.note}</p>
              ) : null}
              {Array.isArray(report.optionsJson) ? (
                <ol className={classes.options}>
                  {report.optionsJson.map((option, index) => (
                    <li
                      key={`${report.id}-${index}`}
                      className={
                        index === report.correctIndex
                          ? classes.correct
                          : undefined
                      }
                    >
                      {option}
                    </li>
                  ))}
                </ol>
              ) : null}
              <p className={classes.votes}>
                Hard {votes.upVotes ?? 0} · Easy {votes.downVotes ?? 0} ·
                Reports {votes.reportCount ?? 0}
              </p>
              <button
                type="button"
                className={classes.action}
                disabled={!adminKey || busyId === report.id}
                onClick={() => setResolved(report, !resolved)}
              >
                {busyId === report.id
                  ? "Saving…"
                  : resolved
                    ? "Reopen"
                    : "Mark resolved"}
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
