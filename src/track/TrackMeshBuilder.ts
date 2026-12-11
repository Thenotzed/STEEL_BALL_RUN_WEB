import * as THREE from 'three';
import { STAGES } from '../data/stages';
import { TrackFeature, TrackSpline } from './TrackSpline';
import { createToonMaterial } from '../engine/ToonMaterials';

export interface BuiltTrackVisuals {
  root: THREE.Group;
  shrineMeshes: Map<string, THREE.Object3D>;
  palmMeshes: Map<string, THREE.Object3D>;
}

export function buildTrackVisuals(track: TrackSpline): BuiltTrackVisuals {
  const root = new THREE.Group();
  const shrineMeshes = new Map<string, THREE.Object3D>();
  const palmMeshes = new Map<string, THREE.Object3D>();

  buildRoadRibbon(track, root);
  buildBiomeProps(track, root);
  buildFeatures(track.features, track, root, shrineMeshes, palmMeshes);
  buildStageGatesAndTrinityChurch(track, root);

  return { root, shrineMeshes, palmMeshes };
}

function buildRoadRibbon(track: TrackSpline, root: THREE.Group): void {
  const step = 4; // sample every 4th LUT entry -> ~512 segments
  const indices: number[] = [];
  for (let i = 0; i < track.samples.length; i += step) {
    indices.push(i);
  }
  if (indices[indices.length - 1] !== track.samples.length - 1) {
    indices.push(track.samples.length - 1);
  }

  // 6 vertices per cross-section: [leftBankTop, leftShoulder, leftRoad, rightRoad, rightShoulder, rightBankTop]
  const cols = 6;
  const rows = indices.length;
  const positions = new Float32Array(rows * cols * 3);
  const colors = new Float32Array(rows * cols * 3);
  const meshIndices: number[] = [];

  const cRoad = new THREE.Color();
  const cShoulder = new THREE.Color();
  const cAccent = new THREE.Color();

  for (let r = 0; r < rows; r++) {
    const sample = track.samples[indices[r]!]!;
    const stage = STAGES[sample.stageIndex]!;
    cRoad.setHex(stage.roadHex);
    cShoulder.setHex(stage.shoulderHex);
    cAccent.setHex(stage.accentHex);

    const hw = sample.halfWidth;
    const offsets = [-hw - 26, -hw - 4.5, -hw, hw, hw + 4.5, hw + 26];
    const bankHeight = stage.propTheme === 'canyon' ? 14 : stage.propTheme === 'snow' ? 9 : 3.5;
    const yOffsets = [bankHeight, 0.35, 0, 0, 0.35, bankHeight];

    for (let c = 0; c < cols; c++) {
      const vIdx = (r * cols + c) * 3;
      const lat = offsets[c]!;
      positions[vIdx] = sample.position.x + sample.binormal.x * lat;
      positions[vIdx + 1] = sample.position.y + yOffsets[c]!;
      positions[vIdx + 2] = sample.position.z + sample.binormal.z * lat;

      const stripe = (r % 4 === 0 && (c === 2 || c === 3)) ? 0.92 : 1.0;
      const col = c === 2 || c === 3 ? cRoad : c === 1 || c === 4 ? cShoulder : cAccent;
      colors[vIdx] = col.r * stripe;
      colors[vIdx + 1] = col.g * stripe;
      colors[vIdx + 2] = col.b * stripe;
    }

    if (r < rows - 1) {
      for (let c = 0; c < cols - 1; c++) {
        const a = r * cols + c;
        const b = a + 1;
        const d = (r + 1) * cols + c;
        const e = d + 1;
        // Counter-clockwise winding when viewed from +Y above
        meshIndices.push(a, b, d, b, e, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(meshIndices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  root.add(mesh);
}

function buildBiomeProps(track: TrackSpline, root: THREE.Group): void {
  const pillarGeo = new THREE.BoxGeometry(2.2, 7.5, 2.2);
  const pineGeo = new THREE.ConeGeometry(2.6, 8.5, 6);
  const buildingGeo = new THREE.BoxGeometry(7.5, 18, 7.5);

  const cactusMat = createToonMaterial(0x3a8f49);
  const pineMat = createToonMaterial(0x285943);
  const rockMat = createToonMaterial(0x8d5b4c);
  const cityMat = createToonMaterial(0x8c7b70);

  const cactiTransforms: THREE.Matrix4[] = [];
  const pineTransforms: THREE.Matrix4[] = [];
  const rockTransforms: THREE.Matrix4[] = [];
  const cityTransforms: THREE.Matrix4[] = [];

  const dummy = new THREE.Object3D();

  for (let i = 10; i < track.samples.length - 10; i += 14) {
    const sample = track.samples[i]!;
    const theme = STAGES[sample.stageIndex]!.propTheme;

    for (const side of [-1, 1]) {
      const dist = sample.halfWidth + 7 + ((i * 17 + (side > 0 ? 5 : 11)) % 14);
      dummy.position.set(
        sample.position.x + sample.binormal.x * side * dist,
        sample.position.y + 0.5,
        sample.position.z + sample.binormal.z * side * dist
      );
      dummy.rotation.set(0, (i * 0.7) % Math.PI, 0);
      const scale = 0.8 + ((i * 13) % 7) * 0.12;
      dummy.scale.set(scale, scale, scale);
      dummy.updateMatrix();

      if (theme === 'desert' || theme === 'beach') {
        if (theme === 'desert') {
          cactiTransforms.push(dummy.matrix.clone());
        } else {
          rockTransforms.push(dummy.matrix.clone());
        }
      } else if (theme === 'snow' || theme === 'woods_river' || theme === 'ice_lake') {
        pineTransforms.push(dummy.matrix.clone());
      } else if (theme === 'canyon') {
        dummy.scale.set(1.8, 1.9, 1.8);
        dummy.updateMatrix();
        rockTransforms.push(dummy.matrix.clone());
      } else {
        dummy.position.y += 6;
        dummy.scale.set(1, 0.8 + ((i * 3) % 5) * 0.25, 1);
        dummy.updateMatrix();
        cityTransforms.push(dummy.matrix.clone());
      }
    }
  }

  addInstanced(root, pillarGeo, cactusMat, cactiTransforms);
  addInstanced(root, pineGeo, pineMat, pineTransforms);
  addInstanced(root, pillarGeo, rockMat, rockTransforms);
  addInstanced(root, buildingGeo, cityMat, cityTransforms);
}

function addInstanced(
  root: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  matrices: THREE.Matrix4[]
): void {
  if (matrices.length === 0) return;
  const inst = new THREE.InstancedMesh(geo, mat, matrices.length);
  for (let i = 0; i < matrices.length; i++) {
    inst.setMatrixAt(i, matrices[i]!);
  }
  inst.instanceMatrix.needsUpdate = true;
  root.add(inst);
}

function buildFeatures(
  features: TrackFeature[],
  track: TrackSpline,
  root: THREE.Group,
  shrineMeshes: Map<string, THREE.Object3D>,
  palmMeshes: Map<string, THREE.Object3D>
): void {
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();

  const hazardGeo = new THREE.DodecahedronGeometry(1.75, 0);
  const hazardMat = createToonMaterial(0x5b463c);

  const boostGeo = new THREE.PlaneGeometry(3.4, 11);
  boostGeo.rotateX(-Math.PI / 2);
  const boostMat = new THREE.MeshBasicMaterial({
    color: 0xf5b700,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide
  });

  const shrineGeo = new THREE.OctahedronGeometry(1.45, 0);
  const shrineMat = createToonMaterial(0xffe169, { emissive: 0xb87400, emissiveIntensity: 0.45 });

  const palmGeo = new THREE.RingGeometry(2.6, 5.2, 24);
  palmGeo.rotateX(-Math.PI / 2);
  const palmMat = new THREE.MeshBasicMaterial({
    color: 0xe01a7a,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });

  for (const feat of features) {
    track.sampleInto(feat.s, feat.lateral, pos, tan);
    const yaw = Math.atan2(tan.x, tan.z);

    if (feat.kind === 'hazard') {
      const m = new THREE.Mesh(hazardGeo, hazardMat);
      m.position.copy(pos).setY(pos.y + 1.15);
      m.rotation.y = yaw;
      root.add(m);
    } else if (feat.kind === 'boost_ribbon') {
      const m = new THREE.Mesh(boostGeo, boostMat);
      m.position.copy(pos).setY(pos.y + 0.14);
      m.rotation.y = yaw;
      root.add(m);
    } else if (feat.kind === 'corpse_shrine') {
      const group = new THREE.Group();
      group.position.copy(pos).setY(pos.y + 2.2);
      const crystal = new THREE.Mesh(shrineGeo, shrineMat);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.85, 0.12, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffe169 })
      );
      group.add(crystal, halo);
      root.add(group);
      shrineMeshes.set(feat.id, group);
    } else if (feat.kind === 'devils_palm') {
      const group = new THREE.Group();
      group.position.copy(pos).setY(pos.y + 0.16);
      const ring = new THREE.Mesh(palmGeo, palmMat);
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 2.2, 11, 12, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x18c2b8,
          transparent: true,
          opacity: 0.35,
          side: THREE.DoubleSide
        })
      );
      pillar.position.y = 5.4;
      group.add(ring, pillar);
      root.add(group);
      palmMeshes.set(feat.id, group);
    }
  }
}

function buildStageGatesAndTrinityChurch(track: TrackSpline, root: THREE.Group): void {
  const pos = new THREE.Vector3();
  const tan = new THREE.Vector3();

  // Start Line Gate + Stage Checkpoints
  for (let i = 0; i < track.boundaries.length; i++) {
    const b = track.boundaries[i]!;
    track.sampleInto(b.startS + 6, 0, pos, tan);
    const gate = createBannerArch(b.stage.halfWidth * 1.9, i === 0 ? 0xf5b700 : 0x18c2b8);
    gate.position.copy(pos);
    gate.rotation.y = Math.atan2(tan.x, tan.z);
    root.add(gate);
  }

  // Grand Finish Arch / Trinity Church Spire
  track.sampleInto(track.totalLength - 4, 0, pos, tan);
  const finishGate = createBannerArch(28, 0xe01a7a);
  finishGate.position.copy(pos);
  finishGate.rotation.y = Math.atan2(tan.x, tan.z);

  const spireMat = createToonMaterial(0x52463d);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(4.5, 26, 4), spireMat);
  spire.position.set(0, 21, -18);
  finishGate.add(spire);
  root.add(finishGate);
}

function createBannerArch(width: number, bannerColor: number): THREE.Group {
  const g = new THREE.Group();
  const postMat = createToonMaterial(0x4a3525);
  const bannerMat = createToonMaterial(bannerColor, { emissive: bannerColor, emissiveIntensity: 0.2 });

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11, 1.1), postMat);
  leftPost.position.set(-width * 0.5, 5.5, 0);
  const rightPost = new THREE.Mesh(new THREE.BoxGeometry(1.1, 11, 1.1), postMat);
  rightPost.position.set(width * 0.5, 5.5, 0);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 1.5, 2.2, 1.2), bannerMat);
  beam.position.set(0, 10.5, 0);

  g.add(leftPost, rightPost, beam);
  return g;
}
