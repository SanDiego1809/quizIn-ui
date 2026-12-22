import * as THREE from "three";
import { layoutContestants } from "./playerArcLayout.js";

function createDeck(scene) {
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshStandardMaterial({ color: 0x152443, roughness: 0.38 })
  );
  deck.receiveShadow = true;
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ color: 0xf4cb80 })
  );
  scene.add(deck, trim);
  return (width, depth, height, y, z) => {
    deck.visible = trim.visible = height > 0;
    if (!height) return;
    deck.scale.set(width, height, depth);
    deck.position.set(0, y - height / 2, z);
    trim.scale.set(width, 0.042, 0.02);
    trim.position.set(0, y - 0.08, z + depth / 2);
  };
}

export function createContestantStage(scene, camera, players, yourPlayerId) {
  const base = createDeck(scene);
  const riser = createDeck(scene);
  return (width, height, controllers) => {
    const layout = layoutContestants(players, yourPlayerId, width, height);
    const { slots, deckWidth, rise, depth, unit, labelWidth } = layout;
    base(deckWidth, rise ? depth * 2 : depth, 0.24, 0, 0.3 - (rise ? depth / 2 : 0));
    riser(deckWidth, depth, rise, rise, 0.3 - depth);

    // Parallel projection keeps the rear row the same size as the front.
    camera.position.set(0, 4, 28);
    camera.lookAt(0, 0, 0);
    camera.left = -width / (2 * unit);
    camera.right = -camera.left;
    camera.bottom = -0.68;
    camera.top = camera.bottom + height / unit;
    camera.updateProjectionMatrix();

    for (const { player, x, y, z } of slots) {
      const seat = controllers.get(player.id);
      if (!seat) continue;
      seat.group.position.set(x, y, z);
      seat.label.element.style.maxWidth = `${labelWidth}px`;
      seat.label.element.title = player.name;
    }
  };
}
