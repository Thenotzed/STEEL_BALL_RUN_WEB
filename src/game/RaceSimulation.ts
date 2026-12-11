import { getTierDef } from '../data/characters';
import { generateDraftChoices, UpgradeChoice } from '../data/upgrades';
import { TrackSpline } from '../track/TrackSpline';
import { AbilityEvent, AbilitySystem } from './AbilitySystem';
import { applyUpgradeChoice, CampaignState, createRaceRoster, RacerState } from './RacerState';

export interface PlayerInputState {
  steer: number; // -1 (left) to +1 (right)
  spur: boolean;
  rein: boolean;
  usePrimary: boolean;
  useUltimate: boolean;
  spurTapPulse: boolean;
}

export interface DraftTrigger {
  source: 'devils_palm' | 'corpse_shrine' | 'awakening';
  choices: UpgradeChoice[];
}

export interface SimulationCallbacks {
  onDraftTriggered?: (draft: DraftTrigger) => void;
  onAbilityEvent?: (event: AbilityEvent) => void;
  onStageChanged?: (stageIndex: number) => void;
  onPlayerFinished?: (placement: number, timeSeconds: number) => void;
  onPlayerSlipstream?: (active: boolean) => void;
}

export class RaceSimulation {
  public readonly track: TrackSpline;
  public readonly racers: RacerState[];
  public readonly sortedOrder: RacerState[];
  public readonly abilities: AbilitySystem;
  public readonly campaign: CampaignState;

  public elapsed = 0;
  public paused = false;
  public raceComplete = false;

  private playerIndex = 0;
  private lastStageIndex = -1;
  private wasDrafting = false;
  private pendingEvents: AbilityEvent[] = [];
  private callbacks: SimulationCallbacks;

  constructor(campaign: CampaignState, track: TrackSpline, callbacks: SimulationCallbacks = {}) {
    this.campaign = campaign;
    this.track = track;
    this.callbacks = callbacks;
    this.racers = createRaceRoster(campaign);
    this.sortedOrder = [...this.racers];
    this.abilities = new AbilitySystem();
    this.playerIndex = this.racers.findIndex((r) => r.isPlayer);
    this.lastStageIndex = track.getStageAtS(this.getPlayer().s).index;
  }

  public getPlayer(): RacerState {
    return this.racers[this.playerIndex]!;
  }

  public step(dt: number, input: PlayerInputState): void {
    if (this.paused || this.raceComplete) return;

    this.elapsed += dt;
    this.pendingEvents.length = 0;

    // 1. Process ability inputs for player and AI rival Stand bosses
    const player = this.getPlayer();
    if (!player.finished) {
      if (input.usePrimary) {
        this.abilities.tryUsePrimary(player, this.racers, this.pendingEvents);
      }
      if (input.useUltimate) {
        this.abilities.tryUseUltimate(player, this.racers, this.pendingEvents);
      }
    }

    // 2. Sort racers by track progress `s` for O(N) neighbor window checks
    this.sortedOrder.sort((a, b) => b.s - a.s);
    for (let i = 0; i < this.sortedOrder.length; i++) {
      this.sortedOrder[i]!.rank = i + 1;
    }

    // 3. Evaluate drafting & soft horse-to-horse body separation in sorted window [i-8..i+8]
    for (let i = 0; i < this.sortedOrder.length; i++) {
      const r = this.sortedOrder[i]!;
      r.drafting = false;
      r.draftTargetIndex = -1;
      if (r.finished) continue;

      const minJ = Math.max(0, i - 8);
      const maxJ = Math.min(this.sortedOrder.length - 1, i + 8);

      for (let j = minJ; j <= maxJ; j++) {
        if (i === j) continue;
        const other = this.sortedOrder[j]!;
        if (other.finished) continue;

        const ds = other.s - r.s;
        const dLat = other.lateral - r.lateral;

        // Slipstream behind an ahead rider
        if (ds > 1.8 && ds < 14.5 && Math.abs(dLat) < 2.3) {
          r.drafting = true;
          r.draftTargetIndex = other.index;
        }

        // Soft horse/rider collision separation
        if (Math.abs(ds) < 2.2 && Math.abs(dLat) < 1.85 && r.mistPhaseTimer <= 0 && other.mistPhaseTimer <= 0) {
          const pushDir = r.lateral >= other.lateral ? 1 : -1;
          const overlap = 1.85 - Math.abs(dLat);
          r.lateral += pushDir * overlap * 0.28;
          r.lateralVel += pushDir * 2.5;
        }
      }
    }

    if (player.drafting !== this.wasDrafting) {
      this.wasDrafting = player.drafting;
      this.callbacks.onPlayerSlipstream?.(player.drafting);
    }

    // 4. Advance all 50 racers
    for (const r of this.racers) {
      this.stepRacer(r, dt, r.isPlayer ? input : null);
    }

    // 5. Update active Stand projectiles & global time stop
    this.abilities.update(dt, this.racers, this.pendingEvents);

    // 6. Check stage transitions for player (Marathon mode biome announcements)
    const curStage = this.track.getStageAtS(player.s).index;
    if (curStage !== this.lastStageIndex) {
      this.lastStageIndex = curStage;
      this.callbacks.onStageChanged?.(curStage);
    }

    // 7. Dispatch ability events
    for (const ev of this.pendingEvents) {
      this.callbacks.onAbilityEvent?.(ev);
    }

    // 8. Check if player finished (compute remaining bots deterministically if needed)
    if (player.finished) {
      this.finalizeAllFinishTimes();
      this.raceComplete = true;
      this.callbacks.onPlayerFinished?.(player.rank, player.finishTime);
    }
  }

  private stepRacer(r: RacerState, dt: number, playerInput: PlayerInputState | null): void {
    if (r.finished) return;

    // Cooldowns & timers tick down
    r.primaryCooldown = Math.max(0, r.primaryCooldown - dt);
    r.ultimateCooldown = Math.max(0, r.ultimateCooldown - dt);
    r.boostTimer = Math.max(0, r.boostTimer - dt);
    r.slowTimer = Math.max(0, r.slowTimer - dt);
    r.stunTimer = Math.max(0, r.stunTimer - dt);
    r.invulnTimer = Math.max(0, r.invulnTimer - dt);
    r.raptorTimer = Math.max(0, r.raptorTimer - dt);
    r.loveTrainTimer = Math.max(0, r.loveTrainTimer - dt);
    r.mistPhaseTimer = Math.max(0, r.mistPhaseTimer - dt);
    r.ignoreTerrainTimer = Math.max(0, r.ignoreTerrainTimer - dt);

    // Check global THE WORLD freeze
    if (this.abilities.timeStopTimer > 0 && this.abilities.timeStopOwnerIndex !== r.index && r.timeStopImmuneTimer <= 0) {
      r.speed *= 0.82;
      return;
    }

    const sample = this.track.sampleAt(r.s);
    let steerInput = 0;
    let spurring = false;
    let reining = false;

    if (playerInput) {
      steerInput = playerInput.steer;
      spurring = playerInput.spur;
      reining = playerInput.rein;
      if (playerInput.spurTapPulse && !r.exhausted) {
        r.awakeningXp += 2.2 * (1 + r.modifiers.spinRateBonus);
      }
    } else {
      const aiCmd = this.computeAiCommand(r, sample.halfWidth, dt);
      steerInput = aiCmd.steer;
      spurring = aiCmd.spur;
      reining = aiCmd.rein;

      // AI rival Stand bosses use abilities & evolve over the course
      if (r.playableDef) {
        const progress = r.s / this.track.totalLength;
        const targetTier: 1 | 2 | 3 | 4 =
          progress > 0.72 ? 4 : progress > 0.45 ? 3 : progress > 0.2 ? 2 : 1;
        if (targetTier > r.tier) {
          r.tier = targetTier;
          const bonus = getTierDef(r.playableDef, targetTier).statBonuses;
          if (bonus?.topSpeed) r.stats.topSpeed += bonus.topSpeed * 0.55;
        }
        if (r.primaryCooldown <= 0 && r.rank <= 22 && Math.random() < 0.03) {
          this.abilities.tryUsePrimary(r, this.racers, this.pendingEvents);
        }
        if (r.ultimateCooldown <= 0 && r.tier >= 3 && r.rank <= 15 && Math.random() < 0.015) {
          this.abilities.tryUseUltimate(r, this.racers, this.pendingEvents);
        }
      }
    }

    // Stamina logic
    if (spurring && !r.exhausted && r.stunTimer <= 0) {
      const drainMult = r.drafting ? 0.45 : 1.0;
      r.stamina -= 15.5 * sample.staminaDrainMult * drainMult * dt;
      if (r.stamina <= 0) {
        r.stamina = 0;
        r.exhausted = true;
      }
    } else {
      const regenRate = reining ? 21 : r.drafting ? 15 : 10.5;
      r.stamina = Math.min(r.maxStamina, r.stamina + regenRate * dt);
      if (r.exhausted && r.stamina >= r.maxStamina * 0.28) {
        r.exhausted = false;
      }
    }

    // Target forward speed calculation
    let targetSpeed = r.stats.topSpeed;
    if (r.ignoreTerrainTimer <= 0) {
      targetSpeed *= sample.surfaceDrag;
    }

    if (r.stunTimer > 0) {
      targetSpeed *= 0.25;
    } else if (r.exhausted) {
      targetSpeed *= 0.72;
    } else if (spurring) {
      targetSpeed *= 1.24;
    } else if (reining) {
      targetSpeed *= 0.76;
    }

    if (r.drafting) {
      targetSpeed *= 1.1 + r.modifiers.draftBonus * 0.35;
      r.awakeningXp += 8.5 * (1 + r.modifiers.spinRateBonus) * dt;
    }

    if (r.boostTimer > 0) {
      targetSpeed *= 1 + r.boostStrength;
    }
    if (r.slowTimer > 0) {
      targetSpeed *= 0.64;
    }

    // Uphill/downhill subtle effect
    targetSpeed -= sample.slope * 5.2;

    // Gentle pack competitiveness for non-player bots so the 50-rider pack stays lively
    if (!r.isPlayer) {
      const player = this.getPlayer();
      const gapToPlayer = r.s - player.s;
      if (gapToPlayer > 170) targetSpeed *= 0.94;
      else if (gapToPlayer < -190) targetSpeed *= 1.06;
    }

    const accel = r.speed < targetSpeed ? r.stats.acceleration : r.stats.acceleration * 1.35;
    if (r.speed < targetSpeed) {
      r.speed = Math.min(targetSpeed, r.speed + accel * dt);
    } else {
      r.speed = Math.max(targetSpeed, r.speed - accel * dt);
    }

    // Lateral steering (accounting for ice traction)
    const steerPower = 24 * r.stats.handling * (r.ignoreTerrainTimer > 0 ? 1.15 : sample.traction);
    const targetLatVel = steerInput * 13.5 * r.stats.handling;
    r.lateralVel += (targetLatVel - r.lateralVel) * Math.min(1, steerPower * 0.12 * dt * 10);
    r.lateral += r.lateralVel * dt;

    // Track boundary enforcement
    const maxLat = sample.halfWidth - 1.2;
    if (r.lateral > maxLat) {
      r.lateral = maxLat;
      r.lateralVel = Math.min(0, r.lateralVel * -0.3);
      r.speed *= 0.985;
    } else if (r.lateral < -maxLat) {
      r.lateral = -maxLat;
      r.lateralVel = Math.max(0, r.lateralVel * -0.3);
      r.speed *= 0.985;
    }

    const prevS = r.s;
    r.s += Math.max(0, r.speed) * dt;
    r.gallopPhase += Math.max(4, r.speed * 0.45) * dt;

    // Passive awakening resonance over distance
    if (r.isPlayer) {
      r.awakeningXp += (r.speed * 0.14 + 2.0) * (1 + r.modifiers.spinRateBonus) * dt;
      if (r.awakeningXp >= r.nextAwakeningXp && !this.paused) {
        r.awakeningXp -= r.nextAwakeningXp;
        r.nextAwakeningXp = Math.round(r.nextAwakeningXp * 1.25);
        this.triggerPlayerDraft('awakening');
      }
    }

    // Feature interactions (Devil's Palms, Saint's Corpse Shrines, Boosts, Hazards)
    this.checkTrackFeatures(r, prevS);

    // Finish line check
    if (r.s >= this.track.totalLength) {
      r.s = this.track.totalLength;
      r.finished = true;
      r.finishTime = this.elapsed;
    }
  }

  private computeAiCommand(r: RacerState, halfWidth: number, dt: number): { steer: number; spur: boolean; rein: boolean } {
    r.aiDecisionTimer -= dt;
    if (r.aiDecisionTimer <= 0) {
      r.aiDecisionTimer = 0.35 + Math.random() * 0.45;
      let desiredLat = r.aiTargetLateral;

      // Steer toward boost ribbons or away from nearby hazards ahead
      for (const f of this.track.features) {
        const ds = f.s - r.s;
        if (ds < 4 || ds > 34) continue;
        if (f.kind === 'hazard' && Math.abs(f.lateral - r.lateral) < 3.4) {
          desiredLat = r.lateral + (r.lateral > 0 ? -5.5 : 5.5);
          break;
        }
        if ((f.kind === 'boost_ribbon' || f.kind === 'corpse_shrine') && Math.abs(f.lateral - r.lateral) < 7) {
          desiredLat = f.lateral;
          break;
        }
      }

      // Slight random weaving for natural peloton motion
      if (Math.random() < 0.25) {
        desiredLat += (Math.random() - 0.5) * 6;
      }
      r.aiTargetLateral = Math.max(-halfWidth + 2.5, Math.min(halfWidth - 2.5, desiredLat));
    }

    const latDiff = r.aiTargetLateral - r.lateral;
    const steer = Math.max(-1, Math.min(1, latDiff * 0.42));

    const progress = r.s / this.track.totalLength;
    let spur = false;
    if (!r.exhausted) {
      if (r.archetype === 'Front-Runner') spur = r.stamina > r.maxStamina * 0.32;
      else if (r.archetype === 'Closer') spur = progress > 0.55 && r.stamina > r.maxStamina * 0.2;
      else spur = r.drafting || r.stamina > r.maxStamina * 0.62;
    }

    return { steer, spur, rein: false };
  }

  private checkTrackFeatures(r: RacerState, prevS: number): void {
    for (const f of this.track.features) {
      if (f.s < prevS - 4) continue;
      if (f.s > r.s + 4) break;
      if (Math.abs(f.lateral - r.lateral) > f.radius + 1.0) continue;

      if (f.kind === 'boost_ribbon') {
        r.boostTimer = Math.max(r.boostTimer, 1.3);
        r.boostStrength = Math.max(r.boostStrength, 0.22);
      } else if (f.kind === 'hazard') {
        if (r.invulnTimer > 0 || r.mistPhaseTimer > 0 || r.loveTrainTimer > 0) {
          continue;
        }
        r.speed *= 0.62 + 0.14 * r.stats.grit;
        r.slowTimer = Math.max(r.slowTimer, 1.0 / r.stats.grit);
        r.invulnTimer = 0.85; // brief grace window so same boulder doesn't double-hit
        if (r.isPlayer) {
          this.pendingEvents.push({
            type: 'hit',
            ownerIndex: r.index,
            text: 'Hazard impact! Steer clear of track obstacles.',
            onomatopoeia: 'CRASH!',
            color: 0xe03c31
          });
        }
      } else if (r.isPlayer && !f.triggeredByPlayer) {
        if (f.kind === 'devils_palm' || f.kind === 'corpse_shrine') {
          f.triggeredByPlayer = true;
          this.triggerPlayerDraft(f.kind);
        }
      }
    }
  }

  private triggerPlayerDraft(source: 'devils_palm' | 'corpse_shrine' | 'awakening'): void {
    const player = this.getPlayer();
    if (!player.playableDef || this.paused) return;

    const choices = generateDraftChoices(
      player.playableDef,
      player.tier,
      player.ownedCorpseIds,
      source
    );

    if (this.callbacks.onDraftTriggered) {
      this.paused = true;
      this.callbacks.onDraftTriggered({ source, choices });
    } else if (choices[0]) {
      // Headless fallback auto-selects first card
      this.applyPlayerDraftChoice(choices[0]);
    }
  }

  public applyPlayerDraftChoice(choice: UpgradeChoice): void {
    const player = this.getPlayer();
    const prevTier = player.tier;
    applyUpgradeChoice(player, choice);

    // Sync to campaign state for multi-stage Championship persistence
    this.campaign.playerTier = player.tier;
    this.campaign.playerStats = { ...player.stats };
    this.campaign.playerModifiers = { ...player.modifiers };
    this.campaign.ownedCorpseIds = new Set(player.ownedCorpseIds);

    if (player.tier > prevTier && player.playableDef) {
      const tierDef = getTierDef(player.playableDef, player.tier);
      this.callbacks.onAbilityEvent?.({
        type: 'evolution',
        ownerIndex: player.index,
        text: `${player.name} awakened ${tierDef.standName}!`,
        onomatopoeia: tierDef.onomatopoeia,
        color: player.auraColor
      });
    }

    this.paused = false;
  }

  private finalizeAllFinishTimes(): void {
    this.sortedOrder.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.s - a.s;
    });

    for (let i = 0; i < this.sortedOrder.length; i++) {
      const r = this.sortedOrder[i]!;
      r.rank = i + 1;
      if (!r.finished) {
        const remaining = Math.max(1, this.track.totalLength - r.s);
        const estSpeed = Math.max(20, r.stats.topSpeed * 0.96);
        r.finishTime = this.elapsed + remaining / estSpeed;
        r.finished = true;
      }
    }
  }
}
