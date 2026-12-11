import { getTierDef } from '../data/characters';
import { RacerState } from './RacerState';

export type ProjectileKind = 'nail' | 'steel_ball' | 'sound_mine' | 'sound_blade' | 'knife' | 'ball_breaker';

export interface ActiveProjectile {
  id: number;
  ownerIndex: number;
  kind: ProjectileKind;
  s: number;
  lateral: number;
  speedS: number;
  speedLat: number;
  radius: number;
  ttl: number;
  homing: boolean;
  piercing: boolean;
  color: number;
  hitIds: Set<number>;
}

export interface AbilityEvent {
  type: 'cast' | 'hit' | 'timestop' | 'evolution';
  ownerIndex: number;
  text: string;
  onomatopoeia?: string;
  color: number;
}

export class AbilitySystem {
  public projectiles: ActiveProjectile[] = [];
  public timeStopTimer = 0;
  public timeStopOwnerIndex = -1;
  private nextProjectileId = 1;

  public reset(): void {
    this.projectiles.length = 0;
    this.timeStopTimer = 0;
    this.timeStopOwnerIndex = -1;
  }

  public tryUsePrimary(caster: RacerState, racers: RacerState[], events: AbilityEvent[]): boolean {
    if (!caster.playableDef || caster.primaryCooldown > 0 || caster.stunTimer > 0) {
      return false;
    }

    const tierDef = getTierDef(caster.playableDef, caster.tier);
    const cdScale = 1 - caster.modifiers.cooldownReduction;
    caster.primaryCooldown = tierDef.primaryCooldown * cdScale;

    const charId = caster.playableDef.id;
    const aura = caster.auraColor;

    events.push({
      type: 'cast',
      ownerIndex: caster.index,
      text: `${caster.name}: ${tierDef.primaryName}!`,
      onomatopoeia: tierDef.onomatopoeia,
      color: aura
    });

    if (charId === 'johnny') {
      const count = caster.tier >= 4 ? 5 : 3;
      const homing = caster.tier >= 2;
      const piercing = caster.tier >= 4;
      for (let i = 0; i < count; i++) {
        const spread = (i - (count - 1) / 2) * 1.4;
        this.spawnProjectile(caster, 'nail', spread * 1.5, 62, homing, piercing, aura, 2.2);
      }
      if (caster.tier >= 2) {
        applyBoost(caster, 1.8, 0.16);
      }
    } else if (charId === 'gyro') {
      const count = caster.tier >= 2 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const latSpeed = count === 1 ? 0 : (i === 0 ? -3.5 : 3.5);
        this.spawnProjectile(caster, 'steel_ball', latSpeed, 58, true, caster.tier >= 3, 0x2bc46c, 2.6);
      }
      if (caster.tier >= 2) {
        applyBoost(caster, 2.0, 0.18);
      }
    } else if (charId === 'diego') {
      if (caster.tier >= 2) {
        caster.raptorTimer = 4.2;
        caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 4.2);
        applyBoost(caster, 3.0, 0.22);
      } else {
        applyBoost(caster, 2.2, 0.2);
      }
      if (caster.tier >= 4) {
        for (let i = -1; i <= 1; i++) {
          this.spawnProjectile(caster, 'knife', i * 3.0, 66, false, false, 0xffe169, 1.8);
        }
      }
      // Stamina siphon from nearby rivals
      for (const r of racers) {
        if (r.index !== caster.index && Math.abs(r.s - caster.s) < 9 && Math.abs(r.lateral - caster.lateral) < 5) {
          r.slowTimer = Math.max(r.slowTimer, 1.4);
          caster.stamina = Math.min(caster.maxStamina, caster.stamina + 14);
        }
      }
    } else if (charId === 'valentine') {
      if (caster.tier >= 2) {
        caster.s += 14 + caster.tier * 2;
        caster.invulnTimer = Math.max(caster.invulnTimer, 1.8);
      }
      caster.stamina = Math.min(caster.maxStamina, caster.stamina + 18);
      applyBoost(caster, 2.0, 0.18);
      for (const r of racers) {
        if (r.index !== caster.index && Math.abs(r.s - caster.s) < 11 && Math.abs(r.lateral - caster.lateral) < 6) {
          r.lateralVel += (r.lateral >= caster.lateral ? 1 : -1) * 14;
          r.slowTimer = Math.max(r.slowTimer, 1.2);
        }
      }
    } else if (charId === 'hotpants') {
      if (caster.tier >= 2) {
        caster.stamina = Math.min(caster.maxStamina, caster.stamina + caster.maxStamina * 0.28);
        caster.slowTimer = 0;
        caster.exhausted = false;
      }
      applyBoost(caster, 2.2, 0.16);
      for (const r of racers) {
        if (r.index !== caster.index && r.s > caster.s - 2 && r.s < caster.s + 18 && Math.abs(r.lateral - caster.lateral) < 5.5) {
          r.slowTimer = Math.max(r.slowTimer, 2.0);
        }
      }
    } else if (charId === 'pocoloco') {
      applyBoost(caster, 2.6 + caster.tier * 0.3, 0.22 + caster.tier * 0.03);
      caster.stamina = Math.min(caster.maxStamina, caster.stamina + 18);
      caster.invulnTimer = Math.max(caster.invulnTimer, 2.4);
      if (caster.tier >= 2) {
        caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 3.0);
      }
    } else if (charId === 'mountaintim') {
      // Lasso nearest ahead rival within 36m
      const target = findNearestAheadRival(caster, racers, 36);
      if (target) {
        target.slowTimer = Math.max(target.slowTimer, 1.8);
        caster.s += Math.min(12, Math.max(4, (target.s - caster.s) * 0.45));
      }
      applyBoost(caster, 2.2, 0.2);
    } else if (charId === 'sandman') {
      applyBoost(caster, 2.1, 0.2);
      if (caster.tier >= 2) {
        this.spawnProjectile(caster, 'sound_mine', 0, -4, false, false, 0xff7043, 6.0);
      }
      if (caster.tier >= 3) {
        const blades = caster.tier >= 4 ? 3 : 1;
        for (let i = 0; i < blades; i++) {
          const latSpd = (i - (blades - 1) / 2) * 3.2;
          this.spawnProjectile(caster, 'sound_blade', latSpd, 64, false, true, 0xff7043, 2.0);
        }
      }
    }

    return true;
  }

  public tryUseUltimate(caster: RacerState, racers: RacerState[], events: AbilityEvent[]): boolean {
    if (!caster.playableDef || caster.ultimateCooldown > 0 || caster.stunTimer > 0) {
      return false;
    }

    const tierDef = getTierDef(caster.playableDef, caster.tier);
    if (!tierDef.ultimateUnlocked || !tierDef.ultimateName) {
      return false;
    }

    const cdScale = 1 - caster.modifiers.cooldownReduction;
    caster.ultimateCooldown = (tierDef.ultimateCooldown ?? 11) * cdScale;

    const charId = caster.playableDef.id;
    const aura = caster.auraColor;

    events.push({
      type: 'cast',
      ownerIndex: caster.index,
      text: `${caster.name}: ${tierDef.ultimateName}!`,
      onomatopoeia: tierDef.onomatopoeia,
      color: aura
    });

    if (charId === 'johnny') {
      if (caster.tier === 3) {
        caster.s += 28;
        caster.invulnTimer = Math.max(caster.invulnTimer, 2.0);
        applyBoost(caster, 2.5, 0.25);
      } else {
        // Tusk Act 4 Infinite Rotation Overdrive
        caster.invulnTimer = Math.max(caster.invulnTimer, 4.5);
        caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 4.5);
        applyBoost(caster, 4.5, 0.36);
        this.spawnProjectile(caster, 'ball_breaker', 0, 74, true, true, 0xff69b4, 2.4);
      }
    } else if (charId === 'gyro') {
      if (caster.tier === 3) {
        caster.stamina = Math.min(caster.maxStamina, caster.stamina + caster.maxStamina * 0.35);
        caster.exhausted = false;
        applyBoost(caster, 3.8, 0.32);
      } else {
        // Ball Breaker
        applyBoost(caster, 3.4, 0.3);
        this.spawnProjectile(caster, 'ball_breaker', 0, 72, true, true, 0x2bc46c, 2.8);
      }
    } else if (charId === 'diego') {
      if (caster.tier === 4) {
        // THE WORLD: freeze all other racers!
        this.timeStopTimer = 3.0;
        this.timeStopOwnerIndex = caster.index;
        caster.timeStopImmuneTimer = 3.2;
        applyBoost(caster, 3.2, 0.24);
        events.push({
          type: 'timestop',
          ownerIndex: caster.index,
          text: 'THE WORLD! Time has stopped!',
          onomatopoeia: 'TOKI WO TOMARE!',
          color: 0xffe169
        });
      } else {
        caster.raptorTimer = 5.0;
        caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 5.0);
        applyBoost(caster, 3.5, 0.3);
      }
    } else if (charId === 'valentine') {
      if (caster.tier === 4) {
        caster.loveTrainTimer = 5.5;
        caster.invulnTimer = Math.max(caster.invulnTimer, 5.5);
        applyBoost(caster, 4.2, 0.3);
      } else {
        caster.invulnTimer = Math.max(caster.invulnTimer, 3.0);
        applyBoost(caster, 3.0, 0.25);
        for (const r of racers) {
          if (r.index !== caster.index && Math.abs(r.s - caster.s) < 16) {
            r.stunTimer = Math.max(r.stunTimer, 0.8);
          }
        }
      }
    } else if (charId === 'hotpants') {
      if (caster.tier === 3) {
        const target = findNearestAheadRival(caster, racers, 45);
        if (target) {
          caster.s = Math.min(target.s + 3, caster.s + 24);
        } else {
          caster.s += 18;
        }
        applyBoost(caster, 2.5, 0.24);
      } else {
        caster.mistPhaseTimer = 4.5;
        caster.invulnTimer = Math.max(caster.invulnTimer, 4.5);
        caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 4.5);
        applyBoost(caster, 4.5, 0.34);
      }
    } else if (charId === 'pocoloco') {
      caster.invulnTimer = Math.max(caster.invulnTimer, 4.5);
      caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 4.5);
      applyBoost(caster, 4.5, 0.38);
      for (const r of racers) {
        if (r.index !== caster.index && Math.abs(r.s - caster.s) < 14) {
          r.slowTimer = Math.max(r.slowTimer, 1.8);
        }
      }
    } else if (charId === 'mountaintim') {
      if (caster.tier === 3) {
        caster.s += 24;
        caster.stamina = Math.min(caster.maxStamina, caster.stamina + 30);
        caster.invulnTimer = Math.max(caster.invulnTimer, 2.2);
      } else {
        let pulled = 0;
        for (const r of racers) {
          if (r.index !== caster.index && r.s > caster.s && r.s - caster.s < 42 && pulled < 4) {
            r.slowTimer = Math.max(r.slowTimer, 2.4);
            r.stunTimer = Math.max(r.stunTimer, 0.5);
            pulled++;
          }
        }
        applyBoost(caster, 4.0, 0.32);
      }
    } else if (charId === 'sandman') {
      caster.ignoreTerrainTimer = Math.max(caster.ignoreTerrainTimer, 5.0);
      applyBoost(caster, 4.5, 0.36);
      for (const r of racers) {
        if (r.index !== caster.index && Math.abs(r.s - caster.s) < 10 && Math.abs(r.lateral - caster.lateral) < 6) {
          r.lateralVel += (r.lateral >= caster.lateral ? 1 : -1) * 16;
        }
      }
    }

    return true;
  }

  public update(dt: number, racers: RacerState[], events: AbilityEvent[]): void {
    if (this.timeStopTimer > 0) {
      this.timeStopTimer = Math.max(0, this.timeStopTimer - dt);
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i]!;
      p.ttl -= dt;
      if (p.ttl <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.homing) {
        const owner = racers[p.ownerIndex];
        if (owner) {
          const target = findNearestAheadRivalFromS(p.s, p.lateral, p.ownerIndex, racers, 38);
          if (target) {
            const dLat = target.lateral - p.lateral;
            p.speedLat = Math.max(-18, Math.min(18, dLat * 4.2));
          }
        }
      }

      p.s += p.speedS * dt;
      p.lateral += p.speedLat * dt;

      // Check collisions against racers
      let consumed = false;
      for (const r of racers) {
        if (r.index === p.ownerIndex || r.finished || p.hitIds.has(r.index)) continue;
        if (Math.abs(r.s - p.s) < p.radius + 1.4 && Math.abs(r.lateral - p.lateral) < p.radius + 1.1) {
          p.hitIds.add(r.index);

          // Love Train deflects attacks onto someone else!
          if (r.loveTrainTimer > 0) {
            const victim = findNearestAheadRivalFromS(r.s - 8, r.lateral, r.index, racers, 25);
            if (victim) {
              victim.slowTimer = Math.max(victim.slowTimer, 2.2);
            }
          } else if (r.invulnTimer <= 0) {
            const slowDuration = p.kind === 'ball_breaker' ? 2.5 : p.kind === 'sound_mine' ? 2.0 : 1.5;
            r.slowTimer = Math.max(r.slowTimer, slowDuration / r.stats.grit);
            if (p.kind === 'ball_breaker' || p.kind === 'steel_ball') {
              r.stunTimer = Math.max(r.stunTimer, 0.45 / r.stats.grit);
            }
            events.push({
              type: 'hit',
              ownerIndex: p.ownerIndex,
              text: `${r.name} struck by ${p.kind.replace('_', ' ')}!`,
              color: p.color
            });
          }

          if (!p.piercing) {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.projectiles.splice(i, 1);
      }
    }
  }

  private spawnProjectile(
    owner: RacerState,
    kind: ProjectileKind,
    speedLat: number,
    speedS: number,
    homing: boolean,
    piercing: boolean,
    color: number,
    ttl: number
  ): void {
    this.projectiles.push({
      id: this.nextProjectileId++,
      ownerIndex: owner.index,
      kind,
      s: owner.s + (speedS >= 0 ? 2.2 : -2.2),
      lateral: owner.lateral,
      speedS,
      speedLat,
      radius: kind === 'ball_breaker' ? 2.4 : kind === 'sound_mine' ? 2.0 : 1.4,
      ttl,
      homing,
      piercing,
      color,
      hitIds: new Set<number>()
    });
  }
}

function applyBoost(racer: RacerState, duration: number, strength: number): void {
  racer.boostTimer = Math.max(racer.boostTimer, duration);
  racer.boostStrength = Math.max(racer.boostStrength, strength);
}

function findNearestAheadRival(caster: RacerState, racers: RacerState[], maxDist: number): RacerState | null {
  return findNearestAheadRivalFromS(caster.s, caster.lateral, caster.index, racers, maxDist);
}

function findNearestAheadRivalFromS(
  s: number,
  lateral: number,
  excludeIndex: number,
  racers: RacerState[],
  maxDist: number
): RacerState | null {
  let best: RacerState | null = null;
  let bestScore = Infinity;
  for (const r of racers) {
    if (r.index === excludeIndex || r.finished) continue;
    const ds = r.s - s;
    if (ds > 1 && ds < maxDist) {
      const score = ds + Math.abs(r.lateral - lateral) * 0.9;
      if (score < bestScore) {
        bestScore = score;
        best = r;
      }
    }
  }
  return best;
}
