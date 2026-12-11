import * as THREE from 'three';
import { MARATHON_TOTAL_METERS, STAGES, StageDef } from '../data/stages';

export type TrackFeatureKind = 'devils_palm' | 'corpse_shrine' | 'boost_ribbon' | 'hazard';

export interface TrackFeature {
  id: string;
  kind: TrackFeatureKind;
  s: number;
  lateral: number;
  radius: number;
  stageIndex: number;
  triggeredByPlayer: boolean;
}

export interface TrackSample {
  s: number;
  position: THREE.Vector3;
  tangent: THREE.Vector3;
  binormal: THREE.Vector3;
  halfWidth: number;
  stageIndex: number;
  surfaceDrag: number;
  traction: number;
  staminaDrainMult: number;
  slope: number;
}

export interface StageBoundary {
  stage: StageDef;
  startS: number;
  endS: number;
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export class TrackSpline {
  public readonly mode: 'stage' | 'marathon';
  public readonly totalLength: number;
  public readonly boundaries: StageBoundary[];
  public readonly samples: TrackSample[];
  public readonly features: TrackFeature[];
  public readonly curve: THREE.CatmullRomCurve3;

  private readonly upVec = new THREE.Vector3(0, 1, 0);

  constructor(mode: 'stage' | 'marathon', stageIndex = 0, sampleCount = 2048) {
    this.mode = mode;

    if (mode === 'stage') {
      const stage = STAGES[Math.max(0, Math.min(STAGES.length - 1, stageIndex))]!;
      this.totalLength = stage.simLengthMeters;
      this.boundaries = [{ stage, startS: 0, endS: this.totalLength }];
    } else {
      this.totalLength = MARATHON_TOTAL_METERS;
      let cursor = 0;
      this.boundaries = STAGES.map((stage, idx) => {
        const len =
          idx === STAGES.length - 1
            ? this.totalLength - cursor
            : Math.round(this.totalLength * stage.marathonWeight);
        const entry: StageBoundary = { stage, startS: cursor, endS: cursor + len };
        cursor += len;
        return entry;
      });
    }

    const rng = mulberry32(mode === 'marathon' ? 189007 : 189000 + stageIndex * 97);
    const controlPoints = this.buildControlPoints(rng);
    this.curve = new THREE.CatmullRomCurve3(controlPoints, false, 'centripetal', 0.45);
    this.samples = this.buildLookupTable(sampleCount);
    this.features = this.populateFeatures(rng);
  }

  private buildControlPoints(rng: () => number): THREE.Vector3[] {
    const numPoints = this.mode === 'marathon' ? 96 : 36;
    const stepLen = this.totalLength / (numPoints - 1);
    const pts: THREE.Vector3[] = [];
    let x = 0;
    let y = 0;
    let z = 0;
    let heading = 0;

    for (let i = 0; i < numPoints; i++) {
      const approxS = i * stepLen;
      const stage = this.getStageAtS(approxS);
      pts.push(new THREE.Vector3(x, y, z));

      const turnBias =
        i < 3 || i > numPoints - 4
          ? 0
          : (Math.sin(i * 0.47 + stage.index) * 0.24 + (rng() - 0.5) * 0.26) * stage.curveIntensity;
      heading = Math.max(-0.85, Math.min(0.85, heading * 0.65 + turnBias));

      const grade =
        i < 2 || i > numPoints - 3
          ? 0
          : Math.sin(i * 0.62) * stage.elevationScale * 0.22;

      x += Math.sin(heading) * stepLen;
      z -= Math.cos(heading) * stepLen;
      y = Math.max(-4, Math.min(36, y * 0.72 + grade));
    }
    return pts;
  }

  private buildLookupTable(sampleCount: number): TrackSample[] {
    const out: TrackSample[] = [];
    const lutLen = sampleCount;

    for (let i = 0; i < lutLen; i++) {
      const u = i / (lutLen - 1);
      const s = u * this.totalLength;
      const position = this.curve.getPointAt(u);
      const tangent = this.curve.getTangentAt(u).normalize();
      const binormal = new THREE.Vector3().crossVectors(tangent, this.upVec).normalize();

      const boundary = this.getBoundaryAtS(s);
      const stage = boundary.stage;

      // Smoothly blend width & surface parameters near stage boundaries in marathon mode
      let halfWidth = stage.halfWidth;
      let surfaceDrag = stage.surfaceDrag;
      let traction = stage.traction;
      let staminaDrainMult = stage.staminaDrainMult;

      const nextBoundary = this.boundaries[stage.index + 1];
      if (this.mode === 'marathon' && nextBoundary) {
        const distToEnd = boundary.endS - s;
        if (distToEnd < 160) {
          const blend = 1 - Math.max(0, distToEnd) / 160;
          halfWidth = THREE.MathUtils.lerp(stage.halfWidth, nextBoundary.stage.halfWidth, blend);
          surfaceDrag = THREE.MathUtils.lerp(stage.surfaceDrag, nextBoundary.stage.surfaceDrag, blend);
          traction = THREE.MathUtils.lerp(stage.traction, nextBoundary.stage.traction, blend);
          staminaDrainMult = THREE.MathUtils.lerp(
            stage.staminaDrainMult,
            nextBoundary.stage.staminaDrainMult,
            blend
          );
        }
      }

      out.push({
        s,
        position,
        tangent,
        binormal,
        halfWidth,
        stageIndex: stage.index,
        surfaceDrag,
        traction,
        staminaDrainMult,
        slope: tangent.y
      });
    }
    return out;
  }

  private populateFeatures(rng: () => number): TrackFeature[] {
    const items: TrackFeature[] = [];
    let featId = 0;

    for (const boundary of this.boundaries) {
      const { stage, startS, endS } = boundary;
      const span = endS - startS;
      const safeStart = startS + Math.min(180, span * 0.14);
      const safeEnd = endS - Math.min(140, span * 0.1);
      if (safeEnd <= safeStart) continue;

      // Devil's Palm zones (Stand evolution triggers)
      const palmCount = this.mode === 'marathon' ? 1 : stage.devilsPalmCount;
      for (let i = 0; i < palmCount; i++) {
        const t = (i + 0.45) / palmCount;
        const s = THREE.MathUtils.lerp(safeStart, safeEnd, t);
        const halfW = this.sampleAt(s).halfWidth;
        items.push({
          id: `feat_${featId++}`,
          kind: 'devils_palm',
          s,
          lateral: (rng() - 0.5) * halfW * 1.1,
          radius: 5.2,
          stageIndex: stage.index,
          triggeredByPlayer: false
        });
      }

      // Saint's Corpse Part shrines
      const shrineCount = this.mode === 'marathon' ? 2 : stage.corpseShrineCount;
      for (let i = 0; i < shrineCount; i++) {
        const t = (i + 0.25 + rng() * 0.3) / shrineCount;
        const s = THREE.MathUtils.lerp(safeStart, safeEnd, Math.min(0.95, t));
        const halfW = this.sampleAt(s).halfWidth;
        items.push({
          id: `feat_${featId++}`,
          kind: 'corpse_shrine',
          s,
          lateral: (rng() - 0.5) * halfW * 1.35,
          radius: 3.1,
          stageIndex: stage.index,
          triggeredByPlayer: false
        });
      }

      // Golden Spin Boost Ribbons
      const boostCount = Math.max(4, Math.round(span / 260));
      for (let i = 0; i < boostCount; i++) {
        const s = THREE.MathUtils.lerp(safeStart, safeEnd, (i + 0.5) / boostCount);
        const halfW = this.sampleAt(s).halfWidth;
        items.push({
          id: `feat_${featId++}`,
          kind: 'boost_ribbon',
          s,
          lateral: (rng() - 0.5) * halfW * 1.4,
          radius: 2.8,
          stageIndex: stage.index,
          triggeredByPlayer: false
        });
      }

      // Biome Hazards (Boulders, Cacti, Snowdrifts, Ice Cracks, Carriages)
      const hazardCount = Math.round((span / 70) * stage.hazardDensity);
      for (let i = 0; i < hazardCount; i++) {
        const s = THREE.MathUtils.lerp(safeStart, safeEnd, (i + rng() * 0.8) / hazardCount);
        const halfW = this.sampleAt(s).halfWidth;
        items.push({
          id: `feat_${featId++}`,
          kind: 'hazard',
          s,
          lateral: (rng() - 0.5) * halfW * 1.6,
          radius: 2.2,
          stageIndex: stage.index,
          triggeredByPlayer: false
        });
      }
    }

    items.sort((a, b) => a.s - b.s);
    return items;
  }

  public getBoundaryAtS(s: number): StageBoundary {
    const clamped = Math.max(0, Math.min(this.totalLength, s));
    for (let i = 0; i < this.boundaries.length; i++) {
      const b = this.boundaries[i]!;
      if (clamped <= b.endS || i === this.boundaries.length - 1) {
        return b;
      }
    }
    return this.boundaries[0]!;
  }

  public getStageAtS(s: number): StageDef {
    return this.getBoundaryAtS(s).stage;
  }

  public sampleAt(s: number): TrackSample {
    const clamped = Math.max(0, Math.min(this.totalLength, s));
    const ratio = clamped / this.totalLength;
    const idx = Math.min(this.samples.length - 1, Math.max(0, Math.round(ratio * (this.samples.length - 1))));
    return this.samples[idx]!;
  }

  public sampleInto(
    s: number,
    lateral: number,
    outPos: THREE.Vector3,
    outTangent?: THREE.Vector3,
    outBinormal?: THREE.Vector3
  ): TrackSample {
    const clamped = Math.max(0, Math.min(this.totalLength, s));
    const exactIdx = (clamped / this.totalLength) * (this.samples.length - 1);
    const i0 = Math.min(this.samples.length - 2, Math.max(0, Math.floor(exactIdx)));
    const i1 = i0 + 1;
    const alpha = exactIdx - i0;

    const a = this.samples[i0]!;
    const b = this.samples[i1]!;

    outPos.lerpVectors(a.position, b.position, alpha);
    const bx = THREE.MathUtils.lerp(a.binormal.x, b.binormal.x, alpha);
    const by = THREE.MathUtils.lerp(a.binormal.y, b.binormal.y, alpha);
    const bz = THREE.MathUtils.lerp(a.binormal.z, b.binormal.z, alpha);
    outPos.x += bx * lateral;
    outPos.y += by * lateral;
    outPos.z += bz * lateral;

    if (outTangent) {
      outTangent.lerpVectors(a.tangent, b.tangent, alpha).normalize();
    }
    if (outBinormal) {
      outBinormal.set(bx, by, bz).normalize();
    }

    return alpha < 0.5 ? a : b;
  }
}
