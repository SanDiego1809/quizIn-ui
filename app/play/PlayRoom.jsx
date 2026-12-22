"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Title from "@/components/title/Title";
import { useLang } from "@/components/site/LangProvider";
import { useSiteChrome } from "@/components/site/SiteChrome";
import { getTranslations } from "@/lib/i18n";
import QuizLobby from "@/components/quiz/QuizLobby";
import ModeView from "@/components/quiz/modes/ModeView";
import GeographyModeView from "@/components/quiz/modes/geography/GeographyModeView";
import ClassicModeView from "@/components/quiz/modes/classic/ClassicModeView";
import UndercoverModeView from "@/components/quiz/modes/undercover/UndercoverModeView";
import { parsePlayModeParam } from "@/lib/quiz/playMode";
import {
  formatConnectionError,
  formatQuizError,
} from "@/lib/quiz/formatQuizError";
import { useQuizRoom } from "@/hooks/useQuizRoom";
import { localizedPath } from "@/lib/site/localePath";
import { usePlayerProfile } from "@/hooks/usePlayerProfile";
import classes from "./page.module.css";

export default function PlayRoom() {
  const searchParams = useSearchParams();
  const defaultMode = parsePlayModeParam(searchParams.get("mode"));
  const defaultRoomCode = String(searchParams.get("code") || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
  const { lang } = useLang();
  const { setChromeMode } = useSiteChrome();
  const { defaultName, isSignedIn } = usePlayerProfile();
  const {
    room,
    error,
    connected,
    connectionError,
    isHost,
    createRoom,
    joinRoom,
    startGame,
    updateRoomConfig,
    pickTeam,
    submitAnswer,
    advanceRound,
    sendGameAction,
    resetGame,
    rematchGame,
    leaveRoom,
    sendQuestionFeedback,
    clearError,
  } = useQuizRoom();

  const isPlaying =
    room?.phase === "playing" || room?.phase === "reveal";
  const isFinalResults = room?.phase === "final_results";
  const isGeoEntry = !room && defaultMode === "geography";
  const isGeoSession = room?.mode === "geography";
  const isGeoLobby = isGeoSession && room?.phase === "lobby";
  const useGeoShell = isGeoEntry || isGeoSession;

  const isClassicEntry = !room && defaultMode === "classic";
  const isClassicSession = room?.mode === "classic";
  const isClassicLobby = isClassicSession && room?.phase === "lobby";
  const useClassicShell = isClassicEntry || isClassicSession;

  const isUndercoverEntry = !room && defaultMode === "undercover";
  const isUndercoverSession = room?.mode === "undercover";
  const isUndercoverLobby = isUndercoverSession && room?.phase === "lobby";
  const useUndercoverShell = isUndercoverEntry || isUndercoverSession;

  const useImmersiveLobby =
    isGeoEntry ||
    isGeoLobby ||
    isClassicEntry ||
    isClassicLobby ||
    isUndercoverEntry ||
    isUndercoverLobby;
  const hidePlayTitle =
    isPlaying || isFinalResults || useImmersiveLobby;
  const connectionErrorText = connectionError
    ? formatConnectionError(connectionError, lang)
    : null;

  useEffect(() => {
    if (isPlaying || isFinalResults) {
      setChromeMode("immersive");
    } else if (useImmersiveLobby) {
      setChromeMode("overlay");
    } else {
      setChromeMode("default");
    }
    return () => setChromeMode("default");
  }, [isPlaying, isFinalResults, useImmersiveLobby, setChromeMode]);

  return (
    <main
      className={
        isPlaying
          ? classes.playingMain
          : isFinalResults
            ? `${classes.resultsMain}${
                isClassicSession ? ` ${classes.resultsMainClassic}` : ""
              }`
            : useImmersiveLobby
              ? classes.geoLobbyMain
              : undefined
      }
    >
      {!hidePlayTitle ? (
        <Title subtitle={getTranslations(lang).play.roomSubtitle}>
          Quiz room
        </Title>
      ) : null}

      {error ? (
        <div className={classes.error} role="alert">
          <p>{formatQuizError(error, lang)}</p>
          <button type="button" className={classes.dismiss} onClick={clearError}>
            {getTranslations(lang).errors?.DISMISS ?? "Dismiss"}
          </button>
        </div>
      ) : null}

      {useGeoShell ? (
        <GeographyModeView
          room={room}
          isHost={isHost}
          onStart={startGame}
          onReset={resetGame}
          onRematch={rematchGame}
          onAction={sendGameAction}
          onQuestionFeedback={sendQuestionFeedback}
          onUpdateConfig={updateRoomConfig}
          onPickTeam={pickTeam}
          onCreate={createRoom}
          onJoin={joinRoom}
          connected={connected}
          connectionError={connectionErrorText}
          defaultName={defaultName}
          defaultRoomCode={defaultRoomCode}
          isSignedIn={Boolean(isSignedIn)}
          lang={lang}
        />
      ) : useClassicShell ? (
        <ClassicModeView
          room={room}
          isHost={isHost}
          onStart={startGame}
          onReset={resetGame}
          onRematch={rematchGame}
          onSubmit={submitAnswer}
          onAdvance={advanceRound}
          onQuestionFeedback={sendQuestionFeedback}
          onUpdateConfig={updateRoomConfig}
          onPickTeam={pickTeam}
          onCreate={createRoom}
          onJoin={joinRoom}
          connected={connected}
          connectionError={connectionErrorText}
          defaultName={defaultName}
          defaultRoomCode={defaultRoomCode}
          defaultMode="classic"
          isSignedIn={Boolean(isSignedIn)}
          lang={lang}
        />
      ) : useUndercoverShell ? (
        <UndercoverModeView
          room={room}
          isHost={isHost}
          onStart={startGame}
          onReset={resetGame}
          onRematch={rematchGame}
          onAction={sendGameAction}
          onUpdateConfig={updateRoomConfig}
          onQuestionFeedback={sendQuestionFeedback}
          onCreate={createRoom}
          onJoin={joinRoom}
          connected={connected}
          connectionError={connectionErrorText}
          defaultName={defaultName}
          defaultRoomCode={defaultRoomCode}
          isSignedIn={Boolean(isSignedIn)}
          lang={lang}
        />
      ) : !room ? (
        <QuizLobby
          connected={connected}
          connectionError={connectionErrorText}
          onCreate={createRoom}
          onJoin={joinRoom}
          defaultMode={defaultMode}
          defaultName={defaultName}
          defaultRoomCode={defaultRoomCode}
          isSignedIn={Boolean(isSignedIn)}
          lang={lang}
        />
      ) : (
        <ModeView
          room={room}
          isHost={isHost}
          onStart={startGame}
          onReset={resetGame}
          onRematch={rematchGame}
          onSubmit={submitAnswer}
          onAdvance={advanceRound}
          onQuestionFeedback={sendQuestionFeedback}
          onAction={sendGameAction}
          onUpdateConfig={updateRoomConfig}
          onPickTeam={pickTeam}
          lang={lang}
        />
      )}

      {room ? (
        <button type="button" className={classes.leaveRoom} onClick={leaveRoom}>
          {getTranslations(lang).play.leaveRoom ?? "Leave room"}
        </button>
      ) : null}

      {!hidePlayTitle ? (
        <Link href={localizedPath("/", lang)} className={classes.backLink}>
          ← Back home
        </Link>
      ) : null}
    </main>
  );
}
