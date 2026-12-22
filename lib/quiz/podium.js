// Final placement comes from the server, including the order of tied scores.
export function finalStandings(result) {
  const teams = result?.teamRankings;
  const entries = teams?.length ? teams : result?.playerRankings ?? result?.rankings ?? [];
  return entries.map((entry, index) => {
    const representative = entry.members?.reduce(
      (best, member) => !best || member.score > best.score ? member : best,
      null
    );
    return {
      ...entry,
      rank: index + 1,
      playerId: representative?.playerId ?? entry.playerId,
      representative: representative?.name,
    };
  });
}

export function ceremonyDuration(count) {
  return count ? 2650 + (count - 1) * 1200 : 0;
}

// Shares normalized stage coordinates between the WebGL cast and HTML podiums.
export function podiumPose(rank, count, elapsed) {
  const age = elapsed - (450 + (count - rank) * 1200);
  const progress = Math.min(1, Math.max(0, age / 850));
  const remaining = (1 - progress) ** 3;
  const center = count === 1 ? 0.5
    : count === 2 ? [0.67, 0.33][rank - 1]
      : [0.5, 0.18, 0.82][rank - 1];
  return {
    age,
    visible: age >= 0,
    x: center - (rank === 2 ? 0.07 * remaining : 0),
    height: [0.32, 0.235, 0.16][rank - 1] * (1 - remaining),
    progress: 1 - remaining,
  };
}
