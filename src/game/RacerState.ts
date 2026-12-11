import {
  getTierDef,
  MANGA_BOT_ROSTER,
  PLAYABLE_CHARACTERS,
  PlayableCharacterDef,
  RiderArchetype,
  RiderStats
} from '../data/characters';
import { ChampionshipEntry } from '../data/scoring';
import { UpgradeChoice } from '../data/upgrades';

export interface RacerModifiers {
  spinRateBonus: number;
  draftBonus: number;
  cooldownReduction: number;
}

export interface RacerState {
  index: number;
  id: string;
  name: string;
  mountName: string;
  isPlayer: boolean;
  runsOnFoot: boolean;
  archetype: RiderArchetype;
  playableDef: PlayableCharacterDef | null;
  horseCoat: number;
  primaryColor: number;
  secondaryColor: number;
  auraColor: number;

  // Dynamic race state
  s: number;
  lateral: number;
  speed: number;
  lateralVel: number;
  stamina: number;
  maxStamina: number;
  exhausted: boolean;
  drafting: boolean;
  draftTargetIndex: number;

  // Progression & combat
  tier: 1 | 2 | 3 | 4;
  awakeningXp: number;
  nextAwakeningXp: number;
  primaryCooldown: number;
  ultimateCooldown: number;
  stats: RiderStats;
  modifiers: RacerModifiers;
  ownedCorpseIds: Set<string>;

  // Status timers (seconds)
  boostTimer: number;
  boostStrength: number;
  slowTimer: number;
  stunTimer: number;
  invulnTimer: number;
  raptorTimer: number;
  loveTrainTimer: number;
  mistPhaseTimer: number;
  ignoreTerrainTimer: number;
  timeStopImmuneTimer: number;

  // AI parameters
  aiSkill: number;
  aiTargetLateral: number;
  aiDecisionTimer: number;
  gallopPhase: number;

  // Finish & rankings
  rank: number;
  finished: boolean;
  finishTime: number;
}

export interface CampaignState {
  mode: 'championship' | 'marathon';
  playerCharacterId: string;
  currentStageIndex: number;
  playerTier: 1 | 2 | 3 | 4;
  playerStats: RiderStats;
  playerModifiers: RacerModifiers;
  ownedCorpseIds: Set<string>;
  standings: Map<string, ChampionshipEntry>;
}

export function createInitialCampaignState(
  mode: 'championship' | 'marathon',
  playerCharacterId: string
): CampaignState {
  const playerChar =
    PLAYABLE_CHARACTERS.find((c) => c.id === playerCharacterId) ?? PLAYABLE_CHARACTERS[0]!;

  const standings = new Map<string, ChampionshipEntry>();
  const allEntries = buildRosterDefinitions(playerChar.id);
  for (const r of allEntries) {
    standings.set(r.id, {
      racerId: r.id,
      name: r.name,
      mountName: r.mountName,
      isPlayer: r.isPlayer,
      totalPoints: 0,
      totalCash: 0,
      stageWins: 0,
      bestPlacement: 50,
      lastPlacement: 50
    });
  }

  return {
    mode,
    playerCharacterId: playerChar.id,
    currentStageIndex: 0,
    playerTier: 1,
    playerStats: { ...playerChar.baseStats },
    playerModifiers: { spinRateBonus: 0, draftBonus: 0, cooldownReduction: 0 },
    ownedCorpseIds: new Set<string>(),
    standings
  };
}

interface RosterSeed {
  id: string;
  name: string;
  mountName: string;
  isPlayer: boolean;
  runsOnFoot: boolean;
  archetype: RiderArchetype;
  playableDef: PlayableCharacterDef | null;
  horseCoat: number;
  primaryColor: number;
  secondaryColor: number;
  auraColor: number;
  stats: RiderStats;
  skill: number;
}

export function buildRosterDefinitions(playerCharacterId: string): RosterSeed[] {
  const selected =
    PLAYABLE_CHARACTERS.find((c) => c.id === playerCharacterId) ?? PLAYABLE_CHARACTERS[0]!;

  const seeds: RosterSeed[] = [
    {
      id: selected.id,
      name: selected.name,
      mountName: selected.mountName,
      isPlayer: true,
      runsOnFoot: Boolean(selected.runsOnFoot),
      archetype: selected.archetype,
      playableDef: selected,
      horseCoat: selected.palette.horseCoat,
      primaryColor: selected.palette.primary,
      secondaryColor: selected.palette.secondary,
      auraColor: selected.palette.aura,
      stats: { ...selected.baseStats },
      skill: 1.0
    }
  ];

  // Add the other 7 iconic Stand users as AI rival bosses
  for (const rival of PLAYABLE_CHARACTERS) {
    if (rival.id === selected.id) continue;
    seeds.push({
      id: rival.id,
      name: rival.name,
      mountName: rival.mountName,
      isPlayer: false,
      runsOnFoot: Boolean(rival.runsOnFoot),
      archetype: rival.archetype,
      playableDef: rival,
      horseCoat: rival.palette.horseCoat,
      primaryColor: rival.palette.primary,
      secondaryColor: rival.palette.secondary,
      auraColor: rival.palette.aura,
      stats: { ...rival.baseStats },
      skill: 1.035
    });
  }

  // Add the 42 canonical manga competitors -> total 50 racers!
  for (const bot of MANGA_BOT_ROSTER) {
    seeds.push({
      id: bot.id,
      name: bot.name,
      mountName: bot.mountName,
      isPlayer: false,
      runsOnFoot: false,
      archetype: bot.archetype,
      playableDef: null,
      horseCoat: bot.horseCoat,
      primaryColor: bot.primaryColor,
      secondaryColor: 0xf6eed9,
      auraColor: bot.primaryColor,
      stats: {
        topSpeed: 29.8 * bot.skill,
        acceleration: 14.5 * bot.skill,
        stamina: 105 * bot.skill,
        handling: 1.0,
        grit: 0.96
      },
      skill: bot.skill
    });
  }

  return seeds.slice(0, 50);
}

export function createRaceRoster(campaign: CampaignState): RacerState[] {
  const seeds = buildRosterDefinitions(campaign.playerCharacterId);

  return seeds.map((seed, index) => {
    const row = Math.floor(index / 5);
    const col = index % 5;
    // Place player mid-pack at start (row 4, center lane) or near front for exciting overtakes
    const startS = Math.max(2, 34 - row * 3.4);
    const startLat = (col - 2) * 3.6 + (row % 2 === 0 ? -0.8 : 0.8);

    const stats: RiderStats = seed.isPlayer ? { ...campaign.playerStats } : { ...seed.stats };
    const modifiers: RacerModifiers = seed.isPlayer
      ? { ...campaign.playerModifiers }
      : { spinRateBonus: 0, draftBonus: 0, cooldownReduction: 0 };
    const tier: 1 | 2 | 3 | 4 = seed.isPlayer ? campaign.playerTier : 1;

    return {
      index,
      id: seed.id,
      name: seed.name,
      mountName: seed.mountName,
      isPlayer: seed.isPlayer,
      runsOnFoot: seed.runsOnFoot,
      archetype: seed.archetype,
      playableDef: seed.playableDef,
      horseCoat: seed.horseCoat,
      primaryColor: seed.primaryColor,
      secondaryColor: seed.secondaryColor,
      auraColor: seed.auraColor,

      s: startS,
      lateral: startLat,
      speed: 10,
      lateralVel: 0,
      stamina: stats.stamina,
      maxStamina: stats.stamina,
      exhausted: false,
      drafting: false,
      draftTargetIndex: -1,

      tier,
      awakeningXp: 0,
      nextAwakeningXp: 100,
      primaryCooldown: 0,
      ultimateCooldown: 0,
      stats,
      modifiers,
      ownedCorpseIds: seed.isPlayer ? new Set(campaign.ownedCorpseIds) : new Set<string>(),

      boostTimer: 0,
      boostStrength: 0,
      slowTimer: 0,
      stunTimer: 0,
      invulnTimer: 0,
      raptorTimer: 0,
      loveTrainTimer: 0,
      mistPhaseTimer: 0,
      ignoreTerrainTimer: 0,
      timeStopImmuneTimer: 0,

      aiSkill: seed.skill,
      aiTargetLateral: startLat,
      aiDecisionTimer: 0.4 + (index % 7) * 0.15,
      gallopPhase: (index * 0.7) % (Math.PI * 2),

      rank: index + 1,
      finished: false,
      finishTime: 0
    };
  });
}

export function applyUpgradeChoice(racer: RacerState, choice: UpgradeChoice): void {
  if (choice.category === 'evolution' && choice.nextTier && racer.playableDef) {
    racer.tier = choice.nextTier;
    const tierDef = getTierDef(racer.playableDef, choice.nextTier);
    if (tierDef.statBonuses) {
      applyStatDelta(racer, tierDef.statBonuses);
    }
    racer.stamina = Math.min(racer.maxStamina, racer.stamina + racer.maxStamina * 0.35);
    racer.exhausted = false;
    return;
  }

  if (choice.corpsePartId) {
    racer.ownedCorpseIds.add(choice.corpsePartId);
  }

  if (choice.statDelta) {
    applyStatDelta(racer, choice.statDelta);
  }
}

function applyStatDelta(
  racer: RacerState,
  delta: Partial<RiderStats> & {
    spinRateBonus?: number;
    draftBonus?: number;
    cooldownReduction?: number;
  }
): void {
  if (delta.topSpeed) racer.stats.topSpeed += delta.topSpeed;
  if (delta.acceleration) racer.stats.acceleration += delta.acceleration;
  if (delta.stamina) {
    racer.stats.stamina += delta.stamina;
    racer.maxStamina = racer.stats.stamina;
    racer.stamina = Math.min(racer.maxStamina, racer.stamina + delta.stamina * 1.4 + 25);
    racer.exhausted = false;
  }
  if (delta.handling) racer.stats.handling += delta.handling;
  if (delta.grit) racer.stats.grit += delta.grit;
  if (delta.spinRateBonus) racer.modifiers.spinRateBonus += delta.spinRateBonus;
  if (delta.draftBonus) racer.modifiers.draftBonus += delta.draftBonus;
  if (delta.cooldownReduction) {
    racer.modifiers.cooldownReduction = Math.min(0.55, racer.modifiers.cooldownReduction + delta.cooldownReduction);
  }
}
