import * as THREE from 'three';
import { STAGES } from '../data/stages';
import { ActiveProjectile } from '../game/AbilitySystem';
import { RaceSimulation } from '../game/RaceSimulation';
import { buildTrackVisuals, BuiltTrackVisuals } from '../track/TrackMeshBuilder';
import { TrackSpline } from '../track/TrackSpline';
import { animateRacerRig, createRacerRig, RacerRig } from './RacerMeshFactory';
import { createToonMaterial } from './ToonMaterials';

export class RaceRenderer {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;

  private trackGroup: THREE.Group | null = null;
  private trackVisuals: BuiltTrackVisuals | null = null;
  private racerRigs: RacerRig[] = [];
  private projectileMeshes = new Map<number, THREE.Mesh>();

  private readonly sunLight: THREE.DirectionalLight;
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly skyColor = new THREE.Color(0x6cd4ff);
  private readonly fogColor = new THREE.Color(0xb7ecff);

  // Reusable scratch objects (zero per-frame allocations)
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpTan = new THREE.Vector3();
  private readonly tmpBin = new THREE.Vector3();
  private readonly tmpCamTarget = new THREE.Vector3();
  private readonly tmpLookTarget = new THREE.Vector3();

  private readonly projGeo = new THREE.SphereGeometry(0.65, 8, 8);
  private shakeTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.scene = new THREE.Scene();
    this.scene.background = this.skyColor.clone();
    this.scene.fog = new THREE.FogExp2(0xb7ecff, 0.0038);

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.5, 420);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.hemiLight = new THREE.HemisphereLight(0xfff6e0, 0x6b4c35, 1.15);
    this.sunLight = new THREE.DirectionalLight(0xfff5d6, 1.45);
    this.sunLight.position.set(45, 80, 35);
    this.scene.add(this.hemiLight, this.sunLight);
  }

  public resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  public triggerShake(duration = 0.25): void {
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  public mountSimulation(sim: RaceSimulation): void {
    // Clean up previous meshes
    if (this.trackGroup) {
      this.scene.remove(this.trackGroup);
    }
    for (const rig of this.racerRigs) {
      this.scene.remove(rig.root);
    }
    for (const pm of this.projectileMeshes.values()) {
      this.scene.remove(pm);
    }
    this.racerRigs = [];
    this.projectileMeshes.clear();

    // Build Track
    this.trackVisuals = buildTrackVisuals(sim.track);
    this.trackGroup = this.trackVisuals.root;
    this.scene.add(this.trackGroup);

    // Build all 50 racer rigs
    for (const racer of sim.racers) {
      const rig = createRacerRig(racer);
      this.racerRigs.push(rig);
      this.scene.add(rig.root);
    }

    const startStage = sim.track.getStageAtS(sim.getPlayer().s);
    this.skyColor.setHex(startStage.skyHex);
    this.fogColor.setHex(startStage.fogHex);
    (this.scene.background as THREE.Color).copy(this.skyColor);
    (this.scene.fog as THREE.FogExp2).color.copy(this.fogColor);

    this.syncTransforms(sim, 0);
  }

  public renderShowcaseBackdrop(time: number): void {
    this.camera.position.set(Math.sin(time * 0.2) * 18, 9, Math.cos(time * 0.2) * 18);
    this.camera.lookAt(0, 2, -20);
    this.renderer.render(this.scene, this.camera);
  }

  public render(sim: RaceSimulation, dt: number): void {
    this.shakeTime = Math.max(0, this.shakeTime - dt);
    this.syncTransforms(sim, sim.elapsed);
    this.syncProjectiles(sim.track, sim.abilities.projectiles);
    this.updateBiomeAtmosphere(sim, dt);
    this.updateChaseCamera(sim, dt);
    this.renderer.render(this.scene, this.camera);
  }

  private syncTransforms(sim: RaceSimulation, time: number): void {
    for (let i = 0; i < sim.racers.length; i++) {
      const racer = sim.racers[i]!;
      const rig = this.racerRigs[i];
      if (!rig) continue;

      sim.track.sampleInto(racer.s, racer.lateral, this.tmpPos, this.tmpTan, this.tmpBin);
      rig.root.position.copy(this.tmpPos);
      const yaw = Math.atan2(this.tmpTan.x, this.tmpTan.z);
      rig.root.rotation.set(0, yaw, -racer.lateralVel * 0.015);
      animateRacerRig(rig, racer, time);
    }

    // Rotate floating Corpse Shrines & hide triggered ones
    if (this.trackVisuals) {
      for (const feat of sim.track.features) {
        if (feat.kind === 'corpse_shrine') {
          const obj = this.trackVisuals.shrineMeshes.get(feat.id);
          if (obj) {
            obj.visible = !feat.triggeredByPlayer;
            obj.rotation.y = time * 2.1;
          }
        } else if (feat.kind === 'devils_palm') {
          const obj = this.trackVisuals.palmMeshes.get(feat.id);
          if (obj) {
            obj.rotation.y = -time * 1.4;
          }
        }
      }
    }
  }

  private syncProjectiles(track: TrackSpline, projectiles: ActiveProjectile[]): void {
    const activeIds = new Set<number>();
    for (const p of projectiles) {
      activeIds.add(p.id);
      let mesh = this.projectileMeshes.get(p.id);
      if (!mesh) {
        mesh = new THREE.Mesh(
          this.projGeo,
          createToonMaterial(p.color, { emissive: p.color, emissiveIntensity: 0.6 })
        );
        mesh.scale.setScalar(p.kind === 'ball_breaker' ? 2.2 : 1.0);
        this.projectileMeshes.set(p.id, mesh);
        this.scene.add(mesh);
      }
      track.sampleInto(p.s, p.lateral, this.tmpPos);
      mesh.position.copy(this.tmpPos).setY(this.tmpPos.y + 1.55);
      mesh.rotation.y += 0.25;
    }

    for (const [id, mesh] of this.projectileMeshes.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(mesh);
        this.projectileMeshes.delete(id);
      }
    }
  }

  private updateBiomeAtmosphere(sim: RaceSimulation, dt: number): void {
    const player = sim.getPlayer();
    const stage = STAGES[sim.track.getStageAtS(player.s).index]!;
    this.skyColor.setHex(stage.skyHex);
    this.fogColor.setHex(stage.fogHex);

    const bg = this.scene.background as THREE.Color;
    const fog = this.scene.fog as THREE.FogExp2;
    const lerpT = Math.min(1, dt * 1.8);
    bg.lerp(this.skyColor, lerpT);
    fog.color.lerp(this.fogColor, lerpT);
  }

  private updateChaseCamera(sim: RaceSimulation, dt: number): void {
    const player = sim.getPlayer();
    sim.track.sampleInto(player.s, player.lateral, this.tmpPos, this.tmpTan, this.tmpBin);

    const camBack = 9.8 + (player.boostTimer > 0 ? 1.5 : 0);
    const camUp = 4.6;
    this.tmpCamTarget.copy(this.tmpPos)
      .addScaledVector(this.tmpTan, -camBack)
      .setY(this.tmpPos.y + camUp);

    if (this.shakeTime > 0) {
      this.tmpCamTarget.x += (Math.random() - 0.5) * 0.55;
      this.tmpCamTarget.y += (Math.random() - 0.5) * 0.45;
    }

    this.camera.position.lerp(this.tmpCamTarget, Math.min(1, dt * 10));

    this.tmpLookTarget.copy(this.tmpPos)
      .addScaledVector(this.tmpTan, 16)
      .setY(this.tmpPos.y + 2.1);
    this.camera.lookAt(this.tmpLookTarget);

    const targetFov = 60 + Math.min(16, Math.max(0, player.speed - 25) * 0.85) + (player.boostTimer > 0 ? 5 : 0);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, dt * 6));
    this.camera.updateProjectionMatrix();
  }
}
