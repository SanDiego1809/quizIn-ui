function centerViewer(players, yourPlayerId) {
  const you = players.find((player) => player.id === yourPlayerId);
  const others = players.filter((player) => player.id !== yourPlayerId);
  const leftCount = Math.floor(others.length / 2);
  return [
    ...others.slice(0, leftCount),
    ...(you ? [you] : []),
    ...others.slice(leftCount),
  ];
}

// World units include the full width of a moving avatar and its desk.
const PITCH = 2.65;
const RISE = 4.05;
const DEPTH = 3.8;

export function layoutContestants(players, yourPlayerId, width, height) {
  const count = players.length;
  const split = count > 4 && width / count < 112;
  const columns = split ? Math.ceil(count / 2) : count;
  const ordered = centerViewer(players, yourPlayerId);
  // Move the central seats to the front tier, keeping the viewer near its middle.
  const start = Math.floor((count - columns) / 2);
  const front = ordered.splice(start, columns);
  const rows = split ? [front, ordered] : [front];
  const deckWidth = PITCH * (columns + (split ? 0.5 : 0)) + 0.6;
  const sceneHeight = split ? 9.65 : 5.15;
  const unit = Math.min(86, width / deckWidth, Math.max(1, height - 24) / sceneHeight);
  const slots = rows.flatMap((row, tier) =>
    row.map((player, index) => ({
      player,
      x: (index - (row.length - 1) / 2 + (split ? (tier ? 0.25 : -0.25) : 0)) * PITCH,
      y: tier * RISE,
      z: -tier * DEPTH,
    }))
  );
  return {
    slots, deckWidth, depth: DEPTH, rise: split ? RISE : 0,
    unit, labelWidth: Math.floor(unit * PITCH * 0.94),
  };
}

export function layoutPlayersForArc(players, yourPlayerId) {
  const ordered = centerViewer(players, yourPlayerId);

  const count = ordered.length;
  const radius = 1.8 + count * 0.5;
  const spread = count === 1
    ? 0
    : Math.min(Math.PI * 0.82, 0.48 * (count - 1));

  return ordered.map((player, index) => {
    const t = count === 1 ? 0 : (index / (count - 1) - 0.5) * 2;
    const angle = -t * spread;
    const x = Math.sin(angle) * radius;
    const z = -Math.cos(angle) * radius;

    return {
      player,
      x,
      z,
      rotationY: Math.atan2(-x, -z),
    };
  });
}
