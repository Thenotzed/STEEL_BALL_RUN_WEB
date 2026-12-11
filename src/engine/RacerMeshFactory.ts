import * as THREE from 'three';
import { RacerState } from '../game/RacerState';
import { addInkOutline, createToonMaterial } from './ToonMaterials';

export interface RacerRig {
  root: THREE.Group;
  mountGroup: THREE.Group;
  raptorGroup: THREE.Group;
  legs: THREE.Object3D[];
  headGroup: THREE.Object3D;
  riderTorso: THREE.Object3D;
  standAvatar: THREE.Group;
  auraRing: THREE.Mesh;
}

// Shared geometries for fast instancing across 50 racers
const SHARED_GEO = {
  horseBody: new THREE.BoxGeometry(0.95, 0.88, 2.15),
  horseNeck: new THREE.BoxGeometry(0.45, 0.9, 0.55),
  horseHead: new THREE.BoxGeometry(0.42, 0.42, 0.8),
  horseLeg: new THREE.BoxGeometry(0.22, 0.95, 0.22),
  horseTail: new THREE.BoxGeometry(0.2, 0.78, 0.2),
  riderTorso: new THREE.BoxGeometry(0.62, 0.82, 0.44),
  riderHead: new THREE.SphereGeometry(0.27, 10, 10),
  riderLeg: new THREE.BoxGeometry(0.22, 0.85, 0.22),
  hatBrim: new THREE.CylinderGeometry(0.45, 0.48, 0.08, 12),
  hatCrown: new THREE.CylinderGeometry(0.26, 0.28, 0.34, 10),
  auraRing: new THREE.TorusGeometry(1.5, 0.09, 6, 20),
  standCore: new THREE.OctahedronGeometry(0.46, 0),
  standShoulders: new THREE.BoxGeometry(0.92, 0.58, 0.42)
};

export function createRacerRig(racer: RacerState): RacerRig {
  const root = new THREE.Group();
  const mountGroup = new THREE.Group();
  const raptorGroup = new THREE.Group();
  raptorGroup.visible = false;

  const coatMat = createToonMaterial(racer.horseCoat);
  const riderMat = createToonMaterial(racer.primaryColor);
  const trimMat = createToonMaterial(racer.secondaryColor);
  const skinMat = createToonMaterial(0xf1c27d);
  const standMat = createToonMaterial(racer.auraColor, {
    emissive: racer.auraColor,
    emissiveIntensity: 0.45
  });

  const legs: THREE.Object3D[] = [];
  let headGroup: THREE.Object3D;
  let riderTorso: THREE.Object3D;

  if (racer.runsOnFoot) {
    // Sandman's unique bipedal 3D running rig!
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.35, 0.4), riderMat);
    pelvis.position.y = 1.05;
    mountGroup.add(pelvis);

    const legOffsets = [-0.18, 0.18];
    for (const lx of legOffsets) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 1.0, 0);
      const legMesh = new THREE.Mesh(SHARED_GEO.riderLeg, skinMat);
      legMesh.position.y = -0.45;
      addInkOutline(legMesh, 1.08);
      pivot.add(legMesh);
      mountGroup.add(pivot);
      legs.push(pivot);
    }

    riderTorso = new THREE.Group();
    riderTorso.position.set(0, 1.25, 0);
    const torsoMesh = new THREE.Mesh(SHARED_GEO.riderTorso, riderMat);
    torsoMesh.position.y = 0.42;
    addInkOutline(torsoMesh, 1.08);
    riderTorso.add(torsoMesh);

    const head = new THREE.Mesh(SHARED_GEO.riderHead, skinMat);
    head.position.y = 1.02;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.14, 10), trimMat);
    band.position.y = 1.08;
    const feather = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.12), trimMat);
    feather.position.set(-0.22, 1.25, -0.1);
    feather.rotation.z = 0.4;
    riderTorso.add(head, band, feather);
    headGroup = head;
    mountGroup.add(riderTorso);
  } else {
    // Articulated Horse + Rider Rig
    const body = new THREE.Mesh(SHARED_GEO.horseBody, coatMat);
    body.position.set(0, 1.35, 0);
    if (racer.isPlayer) addInkOutline(body, 1.05);
    mountGroup.add(body);

    const neckPivot = new THREE.Group();
    neckPivot.position.set(0, 1.62, 0.92);
    const neck = new THREE.Mesh(SHARED_GEO.horseNeck, coatMat);
    neck.position.set(0, 0.35, 0.18);
    neck.rotation.x = 0.42;
    const head = new THREE.Mesh(SHARED_GEO.horseHead, coatMat);
    head.position.set(0, 0.78, 0.48);
    head.rotation.x = 0.2;
    neckPivot.add(neck, head);
    mountGroup.add(neckPivot);
    headGroup = neckPivot;

    const tail = new THREE.Mesh(SHARED_GEO.horseTail, trimMat);
    tail.position.set(0, 1.25, -1.2);
    tail.rotation.x = -0.45;
    mountGroup.add(tail);

    const legCoords: [number, number][] = [
      [-0.32, 0.78],
      [0.32, 0.78],
      [-0.32, -0.78],
      [0.32, -0.78]
    ];
    for (const [lx, lz] of legCoords) {
      const pivot = new THREE.Group();
      pivot.position.set(lx, 1.05, lz);
      const legMesh = new THREE.Mesh(SHARED_GEO.horseLeg, coatMat);
      legMesh.position.y = -0.48;
      pivot.add(legMesh);
      mountGroup.add(pivot);
      legs.push(pivot);
    }

    // Rider seated on saddle
    riderTorso = new THREE.Group();
    riderTorso.position.set(0, 1.78, -0.05);

    const torsoMesh = new THREE.Mesh(SHARED_GEO.riderTorso, riderMat);
    torsoMesh.position.y = 0.45;
    if (racer.isPlayer) addInkOutline(torsoMesh, 1.07);
    riderTorso.add(torsoMesh);

    const riderHead = new THREE.Mesh(SHARED_GEO.riderHead, skinMat);
    riderHead.position.y = 1.06;
    riderTorso.add(riderHead);

    addCharacterHeadgear(riderTorso, racer, riderMat, trimMat);
    mountGroup.add(riderTorso);
  }

  // Diego's Scary Monsters Utahraptor Rig
  const dinoMat = createToonMaterial(0x18c2b8);
  const dinoBody = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.9, 2.2), dinoMat);
  dinoBody.position.set(0, 1.45, 0);
  const dinoTail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.8, 6), dinoMat);
  dinoTail.rotation.x = -Math.PI / 2;
  dinoTail.position.set(0, 1.5, -1.8);
  const dinoHead = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 1.0), dinoMat);
  dinoHead.position.set(0, 2.05, 1.25);
  raptorGroup.add(dinoBody, dinoTail, dinoHead);

  // Floating Stand Spirit Avatar (scales up with Tier 1 -> Tier 4!)
  const standAvatar = new THREE.Group();
  standAvatar.position.set(1.15, 2.55, -0.35);
  const standCore = new THREE.Mesh(SHARED_GEO.standCore, standMat);
  const standShoulders = new THREE.Mesh(SHARED_GEO.standShoulders, standMat);
  standShoulders.position.y = 0.28;
  standShoulders.visible = false;
  standAvatar.add(standCore, standShoulders);
  standAvatar.visible = racer.isPlayer || Boolean(racer.playableDef);

  // Ground Aura Ring (visible during boosts / Love Train / Player indicator)
  const auraRing = new THREE.Mesh(
    SHARED_GEO.auraRing,
    new THREE.MeshBasicMaterial({
      color: racer.isPlayer ? 0xffe169 : racer.auraColor,
      transparent: true,
      opacity: racer.isPlayer ? 0.72 : 0,
      side: THREE.DoubleSide
    })
  );
  auraRing.rotation.x = Math.PI / 2;
  auraRing.position.y = 0.14;

  root.add(mountGroup, raptorGroup, standAvatar, auraRing);

  return {
    root,
    mountGroup,
    raptorGroup,
    legs,
    headGroup,
    riderTorso,
    standAvatar,
    auraRing
  };
}

function addCharacterHeadgear(
  riderTorso: THREE.Object3D,
  racer: RacerState,
  primaryMat: THREE.Material,
  secondaryMat: THREE.Material
): void {
  const style = racer.playableDef?.palette.hatStyle;
  if (style === 'beanie') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), primaryMat);
    cap.position.y = 1.15;
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), secondaryMat);
    star.position.set(0, 1.22, 0.25);
    riderTorso.add(cap, star);
  } else if (style === 'cowboy_slotted' || style === 'sheriff') {
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, primaryMat);
    brim.position.y = 1.22;
    const crown = new THREE.Mesh(SHARED_GEO.hatCrown, primaryMat);
    crown.position.y = 1.4;
    riderTorso.add(brim, crown);
    // Gyro's cape
    if (style === 'cowboy_slotted') {
      const cape = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.9, 0.08), secondaryMat);
      cape.position.set(0, 0.45, -0.32);
      cape.rotation.x = 0.35;
      riderTorso.add(cape);
    }
  } else if (style === 'jockey_dio') {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), primaryMat);
    helmet.position.y = 1.16;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.22), secondaryMat);
    visor.position.set(0, 1.12, 0.25);
    riderTorso.add(helmet, visor);
  } else if (style === 'valentine_curls') {
    const hair = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.1, 6, 12), secondaryMat);
    hair.position.y = 1.18;
    hair.rotation.x = Math.PI / 2;
    riderTorso.add(hair);
  } else {
    const brim = new THREE.Mesh(SHARED_GEO.hatBrim, secondaryMat);
    brim.position.y = 1.22;
    riderTorso.add(brim);
  }
}

export function animateRacerRig(rig: RacerRig, racer: RacerState, time: number): void {
  const isRaptor = racer.raptorTimer > 0;
  rig.mountGroup.visible = !isRaptor;
  rig.raptorGroup.visible = isRaptor;

  // Mist phase translucency
  rig.root.scale.setScalar(racer.mistPhaseTimer > 0 ? 0.92 : 1.0);

  const p = racer.gallopPhase;
  const speedRatio = Math.min(1.4, racer.speed / 32);

  if (racer.runsOnFoot) {
    // Bipedal running cycle
    if (rig.legs[0]) rig.legs[0].rotation.x = Math.sin(p) * 0.85 * speedRatio;
    if (rig.legs[1]) rig.legs[1].rotation.x = -Math.sin(p) * 0.85 * speedRatio;
    rig.mountGroup.position.y = Math.abs(Math.sin(p)) * 0.18 * speedRatio;
    rig.riderTorso.rotation.x = 0.26 * speedRatio;
  } else {
    // 4-legged gallop cycle
    if (rig.legs[0]) rig.legs[0].rotation.x = Math.sin(p) * 0.72 * speedRatio;
    if (rig.legs[1]) rig.legs[1].rotation.x = Math.sin(p + 0.7) * 0.72 * speedRatio;
    if (rig.legs[2]) rig.legs[2].rotation.x = -Math.sin(p) * 0.72 * speedRatio;
    if (rig.legs[3]) rig.legs[3].rotation.x = -Math.sin(p + 0.7) * 0.72 * speedRatio;
    rig.headGroup.rotation.x = Math.sin(p * 2) * 0.12 * speedRatio;
    rig.riderTorso.rotation.x = 0.22 * speedRatio;
    rig.mountGroup.position.y = Math.sin(p * 2) * 0.08 * speedRatio;
  }

  // Stand Spirit Evolution Scaling (Act 1 small orb -> Act 4 full shouldered guardian!)
  if (rig.standAvatar.visible) {
    const tierScale = 0.45 + racer.tier * 0.28;
    rig.standAvatar.scale.setScalar(tierScale);
    rig.standAvatar.position.y = 2.4 + Math.sin(time * 3.8 + racer.index) * 0.22;
    rig.standAvatar.rotation.y = time * 1.8;
    const shoulders = rig.standAvatar.children[1];
    if (shoulders) {
      shoulders.visible = racer.tier >= 3;
    }
  }

  // Aura ring feedback for boosts, Love Train, or Player highlight
  const ringMat = rig.auraRing.material as THREE.MeshBasicMaterial;
  if (racer.loveTrainTimer > 0) {
    ringMat.color.setHex(0xffe169);
    ringMat.opacity = 0.92;
    rig.auraRing.scale.setScalar(1.45 + Math.sin(time * 12) * 0.12);
  } else if (racer.boostTimer > 0) {
    ringMat.color.setHex(racer.auraColor);
    ringMat.opacity = 0.85;
    rig.auraRing.scale.setScalar(1.2);
  } else if (racer.isPlayer) {
    ringMat.color.setHex(racer.drafting ? 0x18c2b8 : 0xffe169);
    ringMat.opacity = 0.65;
    rig.auraRing.scale.setScalar(1.0);
  } else {
    ringMat.opacity = 0;
  }
}
