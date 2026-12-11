import { getTierDef, PlayableCharacterDef, RiderStats } from './characters';

export type UpgradeCategory = 'evolution' | 'corpse' | 'stat';

export interface UpgradeChoice {
  id: string;
  category: UpgradeCategory;
  title: string;
  badge: string;
  description: string;
  nextTier?: 2 | 3 | 4;
  corpsePartId?: string;
  statDelta?: Partial<RiderStats> & {
    spinRateBonus?: number;
    draftBonus?: number;
    cooldownReduction?: number;
  };
}

export interface CorpseRelicDef {
  id: string;
  name: string;
  description: string;
  statDelta: Partial<RiderStats> & {
    spinRateBonus?: number;
    draftBonus?: number;
    cooldownReduction?: number;
  };
}

export const SAINT_CORPSE_PARTS: CorpseRelicDef[] = [
  {
    id: 'corpse_spine',
    name: "Saint's Spine",
    description: '+28% Spin & Awakening charge speed + 1.0 m/s Top Speed.',
    statDelta: { spinRateBonus: 0.28, topSpeed: 1.0 }
  },
  {
    id: 'corpse_left_eye',
    name: "Saint's Left Eye (Scan)",
    description: '+15% Slipstream drafting speed & +0.12 Handling.',
    statDelta: { draftBonus: 0.15, handling: 0.12 }
  },
  {
    id: 'corpse_right_eye',
    name: "Saint's Right Eye",
    description: '+1.6 m/s Top Speed & +15% Ability Cooldown speed.',
    statDelta: { topSpeed: 1.6, cooldownReduction: 0.15 }
  },
  {
    id: 'corpse_heart',
    name: "Saint's Heart",
    description: '+24 Max Stamina & +0.25 Hazard Grit resistance.',
    statDelta: { stamina: 24, grit: 0.25 }
  },
  {
    id: 'corpse_left_arm',
    name: "Saint's Left Arm",
    description: '+2.2 m/s² Acceleration & +12% Spin gauge gain.',
    statDelta: { acceleration: 2.2, spinRateBonus: 0.12 }
  },
  {
    id: 'corpse_right_arm',
    name: "Saint's Right Arm",
    description: '+20% faster Stand cooldowns & +1.2 m/s Top Speed.',
    statDelta: { cooldownReduction: 0.2, topSpeed: 1.2 }
  },
  {
    id: 'corpse_legs',
    name: "Saint's Legs",
    description: '+1.8 m/s Top Speed & +0.16 Off-road Handling.',
    statDelta: { topSpeed: 1.8, handling: 0.16 }
  },
  {
    id: 'corpse_ears',
    name: "Saint's Ears",
    description: '+20% Draft bonus & +16 Max Stamina.',
    statDelta: { draftBonus: 0.2, stamina: 16 }
  },
  {
    id: 'corpse_skull',
    name: "Saint's Skull",
    description: 'All-around blessing: +1.5 Top Speed, +15 Stamina, +0.2 Grit.',
    statDelta: { topSpeed: 1.5, stamina: 15, grit: 0.2 }
  }
];

const STAT_CARDS: UpgradeChoice[] = [
  {
    id: 'stat_stride',
    category: 'stat',
    title: 'Thoroughbred Stride',
    badge: 'MOUNT STAT • SPEED',
    description: '+1.8 m/s Top Gallop Speed & +1.0 Acceleration.',
    statDelta: { topSpeed: 1.8, acceleration: 1.0 }
  },
  {
    id: 'stat_lungs',
    category: 'stat',
    title: 'Iron Horse Lungs',
    badge: 'MOUNT STAT • STAMINA',
    description: '+22 Max Stamina & instant 40% stamina recovery.',
    statDelta: { stamina: 22 }
  },
  {
    id: 'stat_agility',
    category: 'stat',
    title: 'Mustang Agility',
    badge: 'MOUNT STAT • HANDLING',
    description: '+0.18 Lateral Steering & +1.8 Acceleration.',
    statDelta: { handling: 0.18, acceleration: 1.8 }
  },
  {
    id: 'stat_golden_spin',
    category: 'stat',
    title: 'Golden Ratio Stirrups',
    badge: 'SPIN TECHNIQUE',
    description: '+25% faster Ability Cooldowns & +22% Awakening Charge.',
    statDelta: { cooldownReduction: 0.25, spinRateBonus: 0.22 }
  },
  {
    id: 'stat_draft',
    category: 'stat',
    title: 'Peloton Slipstream',
    badge: 'RACECRAFT',
    description: '+25% Slipstream Drafting speed & +0.18 Grit.',
    statDelta: { draftBonus: 0.25, grit: 0.18 }
  },
  {
    id: 'stat_grit',
    category: 'stat',
    title: 'True Man\'s Grit',
    badge: 'RESOLVE',
    description: '+0.30 Hazard Impact Resistance & +1.2 m/s Top Speed.',
    statDelta: { grit: 0.3, topSpeed: 1.2 }
  }
];

export function generateDraftChoices(
  character: PlayableCharacterDef,
  currentTier: 1 | 2 | 3 | 4,
  ownedCorpseIds: Set<string>,
  source: 'devils_palm' | 'corpse_shrine' | 'awakening',
  rng: () => number = Math.random
): UpgradeChoice[] {
  const choices: UpgradeChoice[] = [];

  // Offer Stand Evolution whenever below Tier 4
  if (currentTier < 4) {
    const nextTier = (currentTier + 1) as 2 | 3 | 4;
    const tierDef = getTierDef(character, nextTier);
    const ultText = tierDef.ultimateUnlocked && tierDef.ultimateName
      ? ` Unlocks Ultimate [Q]: ${tierDef.ultimateName}!`
      : '';
    choices.push({
      id: `evo_${character.id}_t${nextTier}`,
      category: 'evolution',
      title: `${tierDef.standName} (Act ${nextTier})`,
      badge: source === 'devils_palm' ? "DEVIL'S PALM EVOLUTION" : 'STAND EVOLUTION',
      description: `${tierDef.primaryDesc}${ultText}`,
      nextTier
    });
  }

  // Offer an uncollected Saint's Corpse Part
  const availableCorpse = SAINT_CORPSE_PARTS.filter((part) => !ownedCorpseIds.has(part.id));
  if (availableCorpse.length > 0) {
    const pick = availableCorpse[Math.floor(rng() * availableCorpse.length)]!;
    choices.push({
      id: pick.id,
      category: 'corpse',
      title: pick.name,
      badge: "SAINT'S CORPSE RELIC",
      description: pick.description,
      corpsePartId: pick.id,
      statDelta: pick.statDelta
    });
  }

  // Fill remaining slots up to 3 from shuffled stat cards
  const pool = [...STAT_CARDS].sort(() => rng() - 0.5);
  for (const card of pool) {
    if (choices.length >= 3) break;
    if (!choices.some((c) => c.id === card.id)) {
      choices.push(card);
    }
  }

  return choices.slice(0, 3);
}
