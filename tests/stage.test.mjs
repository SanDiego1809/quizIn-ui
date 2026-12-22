import test from "node:test";
import assert from "node:assert/strict";
import { layoutContestants } from "../components/avatar/libs/playerArcLayout.js";
import { ceremonyDuration, finalStandings, podiumPose } from "../lib/quiz/podium.js";

const players = Array.from({ length: 8 }, (_, id) => ({ id }));

test("every desktop formation keeps all contestants and desks in frame", () => {
  for (const [width, height] of [[1216, 480], [760, 340], [665, 265]]) {
    for (let n = 1; n <= 8; n++) {
      const cast = players.slice(0, n);
      const { slots, unit, rise, labelWidth, deckWidth } =
        layoutContestants(cast, n - 1, width, height);
      assert.deepEqual(new Set(slots.map(s => s.player)), new Set(cast));
      assert.equal(slots.find(s => s.player.id === n - 1).y, 0);
      assert.ok(unit * deckWidth <= width + 0.01);
      if (n === 8) {
        assert.equal(slots.filter(s => s.y === 0).length, width >= 896 ? 8 : 4);
      }
      for (const seat of slots) {
        assert.ok(seat.y === 0 || seat.y === rise);
        assert.ok(Math.abs(seat.x) + 0.68 < deckWidth / 2);
        assert.ok((seat.y + 4.15 + 0.68 - seat.z / 7) * unit + 12 <= height);
        for (const other of slots) {
          if (seat === other || seat.y !== other.y) continue;
          assert.ok(Math.abs(other.x - seat.x) * unit > labelWidth);
        }
      }
    }
  }
});

test("the ceremony reveals only occupied places, lowest first, then holds", () => {
  assert.equal(ceremonyDuration(0), 0);
  for (let count = 1; count <= 3; count++) {
    const duration = ceremonyDuration(count);
    for (let rank = count; rank >= 1; rank--) {
      const cue = 450 + (count - rank) * 1200;
      assert.equal(podiumPose(rank, count, cue - 1).visible, false);
      assert.equal(podiumPose(rank, count, cue).visible, true);
      assert.equal(podiumPose(rank, count, duration).progress, 1);
    }
    const positions = Array.from({ length: count }, (_, i) =>
      podiumPose(i + 1, count, duration).x);
    assert.equal(positions.reduce((sum, x) => sum + x, 0), count / 2);
  }
  assert.equal(podiumPose(1, 3, 5050).x, 0.5);
  assert.ok(podiumPose(2, 3, 5050).x < 0.5);
  assert.ok(podiumPose(3, 3, 5050).x > 0.5);
});

test("ties keep server order, and standings include players beyond the podium", () => {
  const rankings = players.map(({ id }) => ({ playerId: id, score: 2 }));
  assert.deepEqual(finalStandings({ rankings }).map(p => p.playerId), players.map(p => p.id));
  assert.equal(finalStandings({ playerRankings: rankings })[7].rank, 8);
  assert.deepEqual(finalStandings(null), []);
});

test("team totals and rosters stay intact; the highest scorer represents each team", () => {
  const members = [1, 5, 5].map((score, playerId) => ({ score, playerId, name: `P${playerId}` }));
  const [team] = finalStandings({
    teamRankings: [{ teamId: "red", score: 11, members }],
    rankings: [{ playerId: 9 }],
  });
  assert.equal(team.playerId, 1);
  assert.equal(team.representative, "P1");
  assert.equal(team.score, 11);
  assert.equal(team.members, members);
});
