"use client";

import Button from "@/components/button/Button";
import { getTranslations } from "@/lib/i18n";
import { finalStandings } from "@/lib/quiz/podium";
import AwardsPodium from "./AwardsPodium";
import classes from "./QuizResults.module.css";

function defaultRenderReviewItem(q, index, { yourPlayerId, noAnswerLabel }) {
  const picked = q.answers?.[yourPlayerId];
  const missed = picked == null || picked === -1;
  return (
    <article key={q.id} className={classes.reviewItem}>
      <p className={classes.reviewQuestion}>{index + 1}. {q.text}</p>
      <div className={classes.answerCompare}>
        <span className={classes.correct}>✓ {q.options[q.correctIndex]}</span>
        {picked !== q.correctIndex && (
          <span className={classes.wrong}>× {missed ? noAnswerLabel : q.options[picked]}</span>
        )}
      </div>
    </article>
  );
}

export default function QuizResults({
  room,
  isHost,
  onReset,
  onRematch,
  renderReviewItem = defaultRenderReviewItem,
  lang = "en",
  children,
}) {
  const { result, questionReview, yourPlayerId } = room;
  const t = getTranslations(lang).results;
  const teams = Boolean(result?.teamRankings?.length);
  const standings = finalStandings(result);
  const podium = standings.slice(0, 3).map((entry) => {
    if (!teams) return entry;
    return { ...entry, name: entry.teamId === "red" ? t.teamRed : t.teamBlue };
  });

  return (
    <section className={classes.stage}>
      <header className={classes.intro}>
        <p>{t.matchEnded}</p>
        <h2>{teams ? t.teamRankingsHeading : t.rankingsHeading}</h2>
      </header>

      <AwardsPodium
        entries={podium}
        players={room.players}
        yourPlayerId={yourPlayerId}
        t={t}
      >
        <div className={classes.details}>
          {teams ? (
            <div className={classes.rosters}>
              {podium.map((team) => (
                <div key={team.teamId}>
                  <strong>{team.name} · {t.topScorer}: {team.representative}</strong>
                  <p>{team.members.map(({ name, playerId }) =>
                    playerId === yourPlayerId ? `${name} ${t.youTag}` : name
                  ).join(" · ")}</p>
                </div>
              ))}
            </div>
          ) : standings.length > 3 && (
            <ol className={classes.standings} start={4} aria-label={t.rankingsHeading}>
              {standings.slice(3).map(({ playerId, name, rank, score }) => {
                const mine = playerId === yourPlayerId;
                return (
                  <li key={playerId} className={mine ? classes.mine : undefined}>
                    <span aria-hidden="true">{rank}</span>
                    <strong>{name}{mine && <small> {t.youTag}</small>}</strong>
                    <span>{score} {t.pointsShort}</span>
                  </li>
                );
              })}
            </ol>
          )}
          {children}
          <footer className={classes.actions}>
            {isHost ? (
              <>
                <Button className={classes.rematch} onClick={() => (onRematch || onReset)?.()}>
                  {t.rematch}
                </Button>
                <Button variant="secondary" onClick={() => onReset?.()}>
                  {t.backToLobby}
                </Button>
              </>
            ) : (
              <p role="status">{t.waitingHostRestart}</p>
            )}
          </footer>
          {questionReview?.length > 0 && (
            <section className={classes.review} aria-label={t.viewReview}>
              <h3>{t.viewReview}</h3>
              <div
                className={classes.reviewList}
                tabIndex={questionReview.length > 4 ? 0 : undefined}
              >
                {questionReview.map((q, index) =>
                  renderReviewItem(q, index, {
                    yourPlayerId, classes, lang, noAnswerLabel: t.noAnswer,
                  })
                )}
              </div>
            </section>
          )}
        </div>
      </AwardsPodium>
    </section>
  );
}
