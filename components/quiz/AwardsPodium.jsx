"use client";

import { memo, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { DEFAULT_ANIMATION, DEFAULT_VICTORY_ANIMATION } from "@/lib/quiz/animations";
import { ceremonyDuration, podiumPose } from "@/lib/quiz/podium";
import css from "./AwardsPodium.module.css";

const QuizAvatarRoom = dynamic(() => import("@/components/avatar/QuizAvatarRoom"), {
  ssr: false,
});

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(notify) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

const Sparks = memo(function Sparks() {
  return (
    <div aria-hidden="true" className={css.sparks}>
      {Array.from({ length: 42 }, (_, i) => (
        <i key={i} style={{
          left: `${(i * 37) % 100}%`,
          animationDelay: `${(i * 83) % 450}ms`,
          animationDuration: `${950 + (i * 71) % 650}ms`,
        }} />
      ))}
    </div>
  );
});

export default function AwardsPodium({ entries, players, yourPlayerId, t, children }) {
  const reduced = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false
  );
  const [elapsed, setElapsed] = useState(0);
  const [ready, setReady] = useState(null);
  const [timedOut, setTimedOut] = useState(false);
  const count = entries.length;
  const duration = ceremonyDuration(count);
  const time = reduced ? duration : elapsed;
  const done = time >= duration;
  const waiting = ready === null && !timedOut && !done;
  const cast = useMemo(() => entries.map(({ playerId, rank }) => {
    const player = players.find((p) => p.id === playerId);
    const chosen = player?.victoryAnimation;
    const celebration = !chosen || chosen === DEFAULT_ANIMATION || chosen === "Neutral Idle"
      ? DEFAULT_VICTORY_ANIMATION
      : chosen;
    return {
      id: playerId,
      rank,
      skinKey: player?.skinKey,
      animation: rank === 1 ? celebration : rank === 2 ? "Jazz Dancing" : "Waving",
    };
  }), [entries, players]);

  // Give cold models a short head start, but never block results on an asset.
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setTimedOut(true), 1200);
    return () => clearTimeout(timer);
  }, [waiting]);

  // One local clock drives the HTML, score counters and the avatar mixers.
  useEffect(() => {
    if (done || waiting) return;
    const start = performance.now();
    let frame;
    function tick(now) {
      const next = Math.min(duration, Math.max(0, now - start));
      setElapsed(next);
      if (next < duration) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, done, waiting]);

  const winnerAge = time - (duration - 2200);
  const zoom = !done && winnerAge > 0 ? Math.sin(Math.PI * winnerAge / 2200) : 0;
  return (
    <>
      {count > 0 && (
        <div className={css.show}>
          <div className={css.stage} style={{ transform: `scale(${1 + zoom * 0.07})` }}>
            <div className={css.base} aria-hidden="true" />
            <div className={css.cast} aria-hidden="true" style={{ opacity: ready ? 1 : 0 }}>
              <QuizAvatarRoom
                players={cast}
                backdrop="podium"
                podiumTime={time}
                showLoadingOverlay={false}
                onReady={setReady}
              />
            </div>
            <ol className={css.slots} aria-label={t.rankingsHeading}>
              {entries.map((entry) => {
                const { rank, score, name, playerId, members } = entry;
                const pose = podiumPose(rank, count, time);
                if (!pose.visible) return null;
                const mine = members
                  ? members.some((p) => p.playerId === yourPlayerId)
                  : playerId === yourPlayerId;
                return (
                  <li
                    value={rank}
                    key={rank}
                    className={`${css.slot} ${css[`place${rank}`]}`}
                    style={{
                      left: `${pose.x * 100}%`,
                      "--lift": `${pose.height * 100}%`,
                      opacity: pose.progress,
                    }}
                  >
                    <div className={css.beam} aria-hidden="true" />
                    {!ready && (
                      <span className={css.medallion} aria-hidden="true">
                        {Array.from((entry.representative || name).trim())[0]}
                      </span>
                    )}
                    <div className={css.column}>{rank}</div>
                    <div className={css.caption}>
                      <strong title={name}>{name}</strong>
                      {mine && <span className={css.you}>{t.youTag}</span>}
                      <span className={css.score} aria-label={`${score} ${t.pointsShort}`}>
                        {Math.round(score * pose.progress)} {t.pointsShort}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
            {!done && winnerAge >= 0 && <Sparks />}
          </div>
          {!reduced && (
            <button type="button" className={css.control}
              onClick={() => setElapsed(done ? 0 : duration)}>
              <span aria-hidden="true">{done ? "↻" : "»"}</span>
              {done ? t.replayCeremony : t.skipCeremony}
            </button>
          )}
        </div>
      )}
      {done && children}
    </>
  );
}
