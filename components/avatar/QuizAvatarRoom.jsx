"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import { CSS2DRenderer } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import getLayer from "./libs/getLayer.js";
import { createPlayerNameLabel } from "./libs/createPlayerNameLabel.js";
import {
  createQuizPedestal,
  setPedestalScreen,
  tickPedestalScreen,
} from "./libs/createQuizPedestal.js";
import { layoutPlayersForArc } from "./libs/playerArcLayout.js";
import { createContestantStage } from "./libs/contestantStage.js";
import { podiumPose } from "@/lib/quiz/podium";
import { skinUrl, animationUrl } from "@/lib/quiz/avatarAssets";
import { DEFAULT_ANIMATION, DEFAULT_VICTORY_ANIMATION } from "@/lib/quiz/animations";
import { DEFAULT_SKIN, getSkin, getSkinScale } from "@/lib/quiz/cosmetics";
import {
  detectMixamoPrefix,
  remapMixamoClip,
} from "@/lib/quiz/mixamoClip";
import { createSkinMaterial, skinUsesMatcap } from "@/lib/quiz/skinMaterial";
import styles from "./AvatarScene.module.css";

function prepareCharacter(root, material, scale) {
  const character = root;
  character.scale.setScalar(scale);
  character.position.set(0, 0, -0.4);
  character.traverse((child) => {
    if (child.isMesh) {
      if (material) {
        child.material = material;
      }
      child.castShadow = true;
    }
  });
  return character;
}

function loadFbx(loader, url) {
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, undefined, reject);
  });
}

export default function QuizAvatarRoom({
  players,
  yourPlayerId,
  className = "",
  /** "studio" = dark room; "stage" = live desks; "podium" = awards cast */
  backdrop = "studio",
  onReady,
  showLoadingOverlay = true,
  /** Pedestal chrome: gold | neon | wood | chrome */
  pulpitKit = "gold",
  podiumTime = 0,
}) {
  const podium = backdrop === "podium";
  const stageBackdrop = backdrop !== "studio";
  const drawPodium = useRef(null);
  const timeRef = useRef(podiumTime);
  const playersRef = useRef(players);
  const onReadyRef = useRef(onReady);
  useLayoutEffect(() => {
    playersRef.current = players;
    onReadyRef.current = onReady;
  }, [players, onReady]);
  useLayoutEffect(() => {
    timeRef.current = podiumTime;
    drawPodium.current?.();
  }, [podiumTime]);
  const mountRef = useRef(null);
  const controllersRef = useRef(new Map());
  const clipCacheRef = useRef(new Map());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Answer changes update the existing mixers; only a different cast needs new models.
  const castKey = JSON.stringify(players.map((p) => [
    p.id, p.name, p.skinKey, podium && p.animation, p.rank,
  ]));

  useEffect(() => {
    if (podium) return;
    for (const player of players) {
      const controller = controllersRef.current.get(player.id);
      if (!controller) continue;

      const nextAnimation = player.animation ?? DEFAULT_ANIMATION;
      controller.playAnimation(nextAnimation);
      const outcome =
        player.answerOutcome ??
        (player.answered ? "pending" : "idle");
      setPedestalScreen(controller.screenMaterial, outcome);
    }
  }, [players, podium]);

  useEffect(() => {
    const players = playersRef.current;
    const mount = mountRef.current;
    if (!mount || !players.length) return undefined;

    setLoading(true);
    setLoadError(null);

    let active = true;
    let animationId = null;
    let resizeObserver = null;
    let renderer = null;
    let labelRenderer = null;
    const mixers = [];
    const loader = new FBXLoader();
    const clock = new THREE.Clock();
    const controllers = new Map();

    const width = mount.clientWidth || 400;
    const height = mount.clientHeight || 300;
    const playerCount = players.length;

    const scene = new THREE.Scene();
    const camera = stageBackdrop
      ? new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100)
      : new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    const arrangeStage = stageBackdrop && !podium
      ? createContestantStage(scene, camera, players, yourPlayerId)
      : null;
    if (!stageBackdrop) {
      camera.position.set(0, 0.45, 5.5 + Math.max(0, playerCount - 2) * 0.4);
    }

    const compact = podium && width < 640;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !compact,
        alpha: true,
        premultipliedAlpha: false,
      });
    } catch {
      setLoading(false);
      setLoadError("Could not load avatar.");
      onReadyRef.current?.(false);
      return;
    }
    const handleLoss = () => onReadyRef.current?.(false);
    if (podium) {
      onReadyRef.current?.(null);
      renderer.domElement.addEventListener("webglcontextlost", handleLoss);
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, compact ? 1.25 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !podium;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.background = "transparent";
    mount.appendChild(renderer.domElement);

    if (!podium) {
      labelRenderer = new CSS2DRenderer();
      labelRenderer.setSize(width, height);
      labelRenderer.domElement.style.position = "absolute";
      labelRenderer.domElement.style.inset = "0";
      labelRenderer.domElement.style.pointerEvents = "none";
      mount.appendChild(labelRenderer.domElement);
    }

    const textureLoader = new THREE.TextureLoader();
    let matcapTexture = null;

    if (!stageBackdrop) {
      const plane = new THREE.Mesh(
        new THREE.CircleGeometry(18, 64),
        new THREE.MeshStandardMaterial({
          color: 0x0a1628,
          metalness: 0.35,
          roughness: 0.55,
        })
      );
      plane.rotation.x = Math.PI * -0.5;
      plane.receiveShadow = true;
      plane.position.y = -1.5;
      scene.add(plane);
    }

    const sunLight = new THREE.DirectionalLight(
      0xfff1c9,
      stageBackdrop ? 4.4 : 5.8
    );
    sunLight.position.set(2.2, arrangeStage ? 14 : 6, 5);
    sunLight.castShadow = true;
    if (stageBackdrop) {
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 24;
      sunLight.shadow.camera.left = -13;
      sunLight.shadow.camera.right = 13;
      sunLight.shadow.camera.top = 13;
      sunLight.shadow.camera.bottom = -13;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(
      stageBackdrop ? 0xbae6fd : 0x7dd3fc,
      stageBackdrop ? 1.35 : 1.8
    );
    fillLight.position.set(-3.5, 2.2, 2.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfbbf24, stageBackdrop ? 1.8 : 1.35);
    rimLight.position.set(0, 3.5, -4);
    scene.add(rimLight);

    const studioGlow = new THREE.AmbientLight(
      stageBackdrop ? 0x334155 : 0x1e293b,
      stageBackdrop ? 0.75 : 0.55
    );
    scene.add(studioGlow);
    if (stageBackdrop) {
      scene.add(new THREE.HemisphereLight(0xffedd4, 0x718cd3, 1.25));
    }

    if (!stageBackdrop) {
      scene.add(
        getLayer({
          hue: 0.12,
          numSprites: 10,
          opacity: 0.16,
          radius: 12,
          size: 22,
          z: -9.5,
        })
      );
      scene.add(
        getLayer({
          hue: 0.58,
          numSprites: 12,
          opacity: 0.2,
          radius: 14,
          size: 28,
          z: -11,
        })
      );
    }

    const roomScaleFactor = !stageBackdrop && playerCount > 4 ? 0.85 : 1;
    const slots = stageBackdrop
      ? players.map((player) => ({ player, x: 0, z: 0, rotationY: 0 }))
      : layoutPlayersForArc(players, yourPlayerId);

    function startClip(controller, clip) {
      const remapped = remapMixamoClip(clip, controller.mixamoPrefix);
      const playerClip = remapped.clone();
      const nextAction = controller.mixer.clipAction(playerClip);
      const previous = controller.currentActionRef.current;

      nextAction.reset();
      if (previous) {
        previous.fadeOut(0.35);
        nextAction.fadeIn(0.35);
      } else {
        nextAction.setEffectiveWeight(1);
      }
      nextAction.play();
      controller.currentActionRef.current = nextAction;
      return nextAction;
    }

    function playAnimationForPlayer(playerId, name) {
      const controller = controllers.get(playerId);
      if (!controller || !active || controller.requested === name) return;
      controller.requested = name;

      const cached = clipCacheRef.current.get(name);
      if (cached) {
        startClip(controller, cached);
        return;
      }

      loader.load(
        animationUrl(name),
        (fbx) => {
          if (!active) return;
          const clip = fbx.animations[0];
          if (!clip) return;
          clip.name = name;
          clipCacheRef.current.set(name, clip);

          const liveController = controllers.get(playerId);
          if (liveController?.requested !== name) return;
          startClip(liveController, clip);
        },
        undefined,
        () => {
          if (!active) return;
          console.error("Avatar animation failed to load:", name);
        }
      );
    }

    const uniqueSkinKeys = [
      ...new Set(
        slots.map((slot) => slot.player.skinKey ?? DEFAULT_SKIN)
      ),
    ];

    (async () => {
      try {
        const templates = new Map();
        const files = new Set(uniqueSkinKeys.map((key) => getSkin(key).file));
        const clips = new Map();
        const clipNames = new Set(
          podium
            ? players.map((p) => p.animation || DEFAULT_VICTORY_ANIMATION)
            : players.map((p) => p.animation ?? DEFAULT_ANIMATION)
        );
        await Promise.all([
          ...Array.from(files, async (file) => {
            const fbx = await loadFbx(loader, skinUrl(file));
            templates.set(file, fbx);
          }),
          ...Array.from(clipNames, async (name) => {
            const fbx = await loadFbx(loader, animationUrl(name));
            clips.set(name, fbx.animations[0]);
          }),
        ]);
        if (!active) return;
        for (const [name, clip] of clips) clipCacheRef.current.set(name, clip);

        if (uniqueSkinKeys.some((key) => skinUsesMatcap(key))) {
          matcapTexture = await textureLoader.loadAsync("/assets/animation/fire-edge-blue.jpg");
          if (!active) {
            matcapTexture.dispose();
            return;
          }
          matcapTexture.colorSpace = THREE.SRGBColorSpace;
        }

        for (const slot of slots) {
          const player = playersRef.current.find((p) => p.id === slot.player.id) ?? slot.player;
          const slotGroup = new THREE.Group();
          slotGroup.position.set(slot.x, -1.5, slot.z);
          slotGroup.rotation.y = slot.rotationY;

          if (arrangeStage) {
            const contact = new THREE.Mesh(
              new THREE.CircleGeometry(0.72, 28),
              new THREE.MeshBasicMaterial({
                color: 0x000000,
                transparent: true,
                opacity: 0.42,
                depthWrite: false,
              })
            );
            contact.rotation.x = -Math.PI / 2;
            contact.position.set(0, 0.015, 1.15);
            slotGroup.add(contact);
            const feet = contact.clone();
            feet.position.z = -0.4;
            slotGroup.add(feet);
          }

          const skinKey = slot.player.skinKey ?? DEFAULT_SKIN;
          const template = templates.get(getSkin(skinKey).file);
          const material = skinUsesMatcap(skinKey)
            ? createSkinMaterial(matcapTexture, skinKey)
            : null;
          const character = prepareCharacter(
            cloneSkeleton(template),
            material,
            getSkinScale(skinKey) * roomScaleFactor * (stageBackdrop ? 0.92 : 1)
          );
          const mixer = new THREE.AnimationMixer(character);
          mixers.push(mixer);
          slotGroup.add(character);
          scene.add(slotGroup);

          if (podium) {
            const prefix = detectMixamoPrefix(character);
            const clipName = slot.player.animation || DEFAULT_VICTORY_ANIMATION;
            const celebration = mixer.clipAction(
              remapMixamoClip(clips.get(clipName), prefix)
            );
            celebration.play();
            mixer.update(0);
            controllers.set(slot.player.id, {
              group: slotGroup, mixer, rank: slot.player.rank, celebration,
            });
            continue;
          }

          const { group: pedestal, screenMaterial } = createQuizPedestal({
            kit: pulpitKit,
          });
          setPedestalScreen(
            screenMaterial,
            player.answerOutcome ?? (player.answered ? "pending" : "idle")
          );
          slotGroup.add(pedestal);

          const nameLabel = createPlayerNameLabel(slot.player.name, {
            isYou: slot.player.id === yourPlayerId,
            labelClass: styles.playerName,
            youClass: styles.playerNameYou,
          });
          slotGroup.add(nameLabel);

          const currentActionRef = { current: null };
          const controller = {
            group: slotGroup,
            label: nameLabel,
            mixer,
            currentActionRef,
            mixamoPrefix: detectMixamoPrefix(character),
            screenMaterial,
            playAnimation: (animationName) =>
              playAnimationForPlayer(slot.player.id, animationName),
          };
          controllers.set(slot.player.id, controller);
          controller.playAnimation(player.animation ?? DEFAULT_ANIMATION);
          mixer.update(0);
        }

        controllersRef.current = controllers;
        handleResize();
        setLoadError(null);
        setLoading(false);
        onReadyRef.current?.(true);
      } catch (error) {
        if (!active) return;
        console.error("Avatar model failed to load:", error);
        setLoadError("Could not load avatar.");
        setLoading(false);
        onReadyRef.current?.(false);
      }
    })();

    const reduceMotion = () =>
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function animate() {
      if (!active) return;
      animationId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      if (podium) {
        renderPodium(delta);
        return;
      }
      for (const mixer of mixers) mixer.update(delta);
      for (const controller of controllersRef.current.values()) {
        tickPedestalScreen(controller.screenMaterial, delta);
      }
      renderer.render(scene, camera);
      labelRenderer?.render(scene, camera);
    }

    // Ceremony clock still places the cast; celebrations keep playing on their own.
    function renderPodium(delta = 0) {
      const freeze = reduceMotion();
      for (const controller of controllers.values()) {
        const { group, rank, mixer, celebration } = controller;
        const pose = podiumPose(rank, playerCount, timeRef.current);
        group.visible = pose.visible;
        if (!pose.visible) {
          controller.celebrating = false;
          continue;
        }
        group.position.set((pose.x - 0.5) * camera.right * 2, pose.height * camera.top, 0);
        group.scale.setScalar(Math.min(1, camera.right / 5.3) * pose.progress);
        if (!controller.celebrating) {
          celebration.reset();
          celebration.setEffectiveWeight(1);
          celebration.play();
          controller.celebrating = true;
          mixer.update(freeze ? 0.7 : 0);
        } else if (!freeze) {
          mixer.update(delta);
        }
      }
      renderer.render(scene, camera);
    }

    function handleResize() {
      const nextWidth = mount.clientWidth;
      const nextHeight = mount.clientHeight;
      if (!nextWidth || !nextHeight || !renderer) return;
      if (podium) {
        camera.position.z = 12;
        camera.top = 7.8;
        camera.bottom = 0;
        camera.right = camera.top * nextWidth / nextHeight / 2;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
      } else if (arrangeStage) {
        arrangeStage(nextWidth, nextHeight, controllers);
      } else {
        camera.aspect = nextWidth / nextHeight;
        camera.updateProjectionMatrix();
      }
      renderer.setSize(nextWidth, nextHeight);
      labelRenderer?.setSize(nextWidth, nextHeight);
      if (podium) renderPodium();
    }

    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(mount);
    handleResize();
    if (podium) drawPodium.current = () => renderPodium(0);
    animate();

    return () => {
      active = false;
      controllersRef.current = new Map();
      drawPodium.current = null;
      matcapTexture?.dispose();
      resizeObserver?.disconnect();
      if (animationId) cancelAnimationFrame(animationId);

      if (renderer) {
        renderer.domElement.removeEventListener("webglcontextlost", handleLoss);
        if (mount.contains(renderer.domElement)) {
          mount.removeChild(renderer.domElement);
        }
        renderer.dispose();
        renderer.forceContextLoss?.();
      }

      if (labelRenderer && mount.contains(labelRenderer.domElement)) {
        mount.removeChild(labelRenderer.domElement);
      }

      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.geometry?.dispose();
          const { material } = object;
          if (!material) return;
          if (Array.isArray(material)) {
            material.forEach((mat) => mat.dispose());
          } else {
            material.dispose();
          }
        }
      });
    };
  }, [castKey, yourPlayerId, stageBackdrop, pulpitKit, podium]);

  return (
    <div
      ref={mountRef}
      className={`${styles.mount} ${stageBackdrop ? styles.mountStage : ""} ${className}`.trim()}
    >
      {loading && showLoadingOverlay ? (
        <div
          className={`${styles.loading} ${stageBackdrop ? styles.loadingStage : ""}`}
          aria-busy="true"
          aria-live="polite"
        >
          <span className={styles.loadingSpinner} aria-hidden="true" />
          <span className={styles.loadingLabel}>Loading avatars…</span>
        </div>
      ) : null}
      {loadError && !podium ? (
        <p className={styles.error} role="alert">
          {loadError}
        </p>
      ) : null}
    </div>
  );
}
