export type RiderArchetype = 'Front-Runner' | 'Stalker' | 'Mid-Pack' | 'Closer';

export interface RiderStats {
  topSpeed: number;     // Base cruise speed in m/s (28 - 35)
  acceleration: number; // m/s^2 (12 - 19)
  stamina: number;      // Max horse stamina (90 - 135)
  handling: number;     // Lateral responsiveness (0.85 - 1.3)
  grit: number;         // Hazard/knockback resistance (0.8 - 1.3)
}

export interface EvolutionTierDef {
  tier: 1 | 2 | 3 | 4;
  standName: string;
  primaryName: string;
  primaryDesc: string;
  primaryCooldown: number;
  ultimateUnlocked: boolean;
  ultimateName?: string;
  ultimateDesc?: string;
  ultimateCooldown?: number;
  onomatopoeia: string;
  statBonuses?: Partial<RiderStats>;
}

export interface CharacterPalette {
  primary: number;
  secondary: number;
  horseCoat: number;
  aura: number;
  hatStyle: 'beanie' | 'cowboy_slotted' | 'jockey_dio' | 'valentine_curls' | 'hood' | 'pompadour_cap' | 'sheriff' | 'headband';
}

export interface PlayableCharacterDef {
  id: string;
  name: string;
  mountName: string;
  runsOnFoot?: boolean;
  archetype: RiderArchetype;
  bio: string;
  palette: CharacterPalette;
  baseStats: RiderStats;
  tiers: [EvolutionTierDef, EvolutionTierDef, EvolutionTierDef, EvolutionTierDef];
}

export function getTierDef(char: PlayableCharacterDef, tier: 1 | 2 | 3 | 4): EvolutionTierDef {
  return char.tiers[tier - 1] ?? char.tiers[0];
}

export interface BotRosterDef {
  id: string;
  name: string;
  mountName: string;
  archetype: RiderArchetype;
  horseCoat: number;
  primaryColor: number;
  skill: number; // 0.88 - 1.04
}

export const PLAYABLE_CHARACTERS: PlayableCharacterDef[] = [
  {
    id: 'johnny',
    name: 'Johnny Joestar',
    mountName: 'Slow Dancer',
    archetype: 'Closer',
    bio: 'Former prodigy jockey mastering the Spin to evolve Tusk from fragile nail shots into the Infinite Rotation.',
    palette: {
      primary: 0x3b82f6,
      secondary: 0xf472b6,
      horseCoat: 0xebd9be,
      aura: 0xff69b4,
      hatStyle: 'beanie'
    },
    baseStats: { topSpeed: 31.2, acceleration: 15.0, stamina: 108, handling: 1.05, grit: 0.95 },
    tiers: [
      {
        tier: 1,
        standName: 'Tusk Act 1',
        primaryName: 'Spinning Nail',
        primaryDesc: 'Fires 3 rapid spinning nail bullets forward, slowing struck rivals.',
        primaryCooldown: 4.5,
        ultimateUnlocked: false,
        onomatopoeia: 'CHUMIMIIIN!'
      },
      {
        tier: 2,
        standName: 'Tusk Act 2',
        primaryName: 'Golden Ratio Homing Nail',
        primaryDesc: 'Fires tracking spatial-hole nails that carve a slipstream wake (+top speed).',
        primaryCooldown: 4.0,
        ultimateUnlocked: false,
        onomatopoeia: 'CHUMIMIIIN!',
        statBonuses: { topSpeed: 1.4, acceleration: 1.2 }
      },
      {
        tier: 3,
        standName: 'Tusk Act 3',
        primaryName: 'Golden Ratio Homing Nail',
        primaryDesc: 'Enhanced homing nail volley with wider lock-on.',
        primaryCooldown: 3.6,
        ultimateUnlocked: true,
        ultimateName: 'Spatial Wormhole Dash',
        ultimateDesc: 'Dive into your own spatial hole to blink 28m forward through packs & hazards.',
        ultimateCooldown: 10.5,
        onomatopoeia: 'GYAAAN!',
        statBonuses: { topSpeed: 1.5, handling: 0.14 }
      },
      {
        tier: 4,
        standName: 'Tusk Act 4',
        primaryName: 'Golden Nail Barrage',
        primaryDesc: 'Piercing 5-nail Golden Spin burst ignoring rival shields.',
        primaryCooldown: 3.2,
        ultimateUnlocked: true,
        ultimateName: 'Infinite Rotation Overdrive',
        ultimateDesc: 'Manifest Tusk Act 4! Unleashes a massive golden shockwave & unstoppable gallop overdrive.',
        ultimateCooldown: 12.0,
        onomatopoeia: 'ORA ORA ORA!',
        statBonuses: { topSpeed: 2.2, stamina: 18, grit: 0.25 }
      }
    ]
  },
  {
    id: 'gyro',
    name: 'Gyro Zeppeli',
    mountName: 'Valkyrie',
    archetype: 'Stalker',
    bio: 'Neapolitan executioner wielding Steel Balls and the Golden Rectangle to carve impossible racing lines.',
    palette: {
      primary: 0x5b3a82,
      secondary: 0x2bc46c,
      horseCoat: 0x9c6638,
      aura: 0x2bc46c,
      hatStyle: 'cowboy_slotted'
    },
    baseStats: { topSpeed: 31.8, acceleration: 15.2, stamina: 112, handling: 1.12, grit: 1.02 },
    tiers: [
      {
        tier: 1,
        standName: 'Steel Ball Spin',
        primaryName: 'Steel Ball Throw',
        primaryDesc: 'Hurls a ricocheting Steel Ball that knocks aside up to 3 rivals.',
        primaryCooldown: 4.5,
        ultimateUnlocked: false,
        onomatopoeia: 'GYROOO!'
      },
      {
        tier: 2,
        standName: 'Scan (Saint\'s Eye)',
        primaryName: 'Double Steel Ball',
        primaryDesc: 'Throws twin Steel Balls while Scan reveals optimal speed lanes.',
        primaryCooldown: 4.0,
        ultimateUnlocked: false,
        onomatopoeia: 'ZUBAAA!',
        statBonuses: { topSpeed: 1.2, handling: 0.12 }
      },
      {
        tier: 3,
        standName: 'Golden Rectangle Spin',
        primaryName: 'Golden Steel Ball',
        primaryDesc: 'High-velocity Steel Ball volley that destroys track obstacles.',
        primaryCooldown: 3.6,
        ultimateUnlocked: true,
        ultimateName: 'Stirrup Resonance',
        ultimateDesc: 'Transfers the Golden Rectangle through Valkyrie: +35% stamina & blazing speed burst.',
        ultimateCooldown: 10.0,
        onomatopoeia: 'NYO HO!',
        statBonuses: { topSpeed: 1.5, stamina: 15 }
      },
      {
        tier: 4,
        standName: 'Ball Breaker',
        primaryName: 'Super Spin Volley',
        primaryDesc: 'Twin emerald Steel Balls with wide shockwave impact.',
        primaryCooldown: 3.2,
        ultimateUnlocked: true,
        ultimateName: 'Ball Breaker',
        ultimateDesc: 'Summons Ball Breaker! Fires an emerald dimensional sphere shattering barriers and rivals ahead.',
        ultimateCooldown: 12.0,
        onomatopoeia: 'DOGOOOON!',
        statBonuses: { topSpeed: 2.0, acceleration: 1.6, grit: 0.2 }
      }
    ]
  },
  {
    id: 'diego',
    name: 'Diego Brando',
    mountName: 'Silver Bullet',
    archetype: 'Front-Runner',
    bio: 'British champion jockey driven by pure ambition—morphing into a dinosaur before claiming THE WORLD.',
    palette: {
      primary: 0x18c2b8,
      secondary: 0xf5b700,
      horseCoat: 0xdfe7ef,
      aura: 0xffe169,
      hatStyle: 'jockey_dio'
    },
    baseStats: { topSpeed: 32.5, acceleration: 16.0, stamina: 102, handling: 1.08, grit: 1.0 },
    tiers: [
      {
        tier: 1,
        standName: 'Jockey\'s Ruthlessness',
        primaryName: 'Predator Cut-Off',
        primaryDesc: 'Ferocious spur surge that steals stamina from nearby riders.',
        primaryCooldown: 4.6,
        ultimateUnlocked: false,
        onomatopoeia: 'USHAAA!'
      },
      {
        tier: 2,
        standName: 'Scary Monsters',
        primaryName: 'Utahraptor Morph',
        primaryDesc: 'Transforms into a turquoise Utahraptor for 4.5s, leaping over rough terrain.',
        primaryCooldown: 5.5,
        ultimateUnlocked: false,
        onomatopoeia: 'WRYYY!',
        statBonuses: { topSpeed: 1.4, acceleration: 1.4 }
      },
      {
        tier: 3,
        standName: 'Scary Monsters: Pack',
        primaryName: 'Alpha Raptor Pounce',
        primaryDesc: 'Raptor form + unleashes fossil claw shockwaves that stagger rivals.',
        primaryCooldown: 5.0,
        ultimateUnlocked: true,
        ultimateName: 'Dinosaur Stampede',
        ultimateDesc: 'Fossilizes the lane behind you and blasts forward at apex speed.',
        ultimateCooldown: 11.0,
        onomatopoeia: 'GARRRR!',
        statBonuses: { topSpeed: 1.6, handling: 0.1 }
      },
      {
        tier: 4,
        standName: 'THE WORLD',
        primaryName: 'Knife Volley & Raptor',
        primaryDesc: 'Hurls silver knives across lanes while surging forward.',
        primaryCooldown: 3.8,
        ultimateUnlocked: true,
        ultimateName: 'THE WORLD (Time Stop)',
        ultimateDesc: 'Halts all 49 competitors in frozen golden time for 3.0 seconds while you sprint freely!',
        ultimateCooldown: 14.0,
        onomatopoeia: 'TOKI WO TOMARE!',
        statBonuses: { topSpeed: 2.1, stamina: 14 }
      }
    ]
  },
  {
    id: 'valentine',
    name: 'Funny Valentine',
    mountName: 'Patriot',
    archetype: 'Stalker',
    bio: '23rd U.S. President seeking the Saint\'s Corpse to erect Love Train\'s impenetrable fortune wall.',
    palette: {
      primary: 0xe01a7a,
      secondary: 0xf6eed9,
      horseCoat: 0x3b2d44,
      aura: 0xf5b700,
      hatStyle: 'valentine_curls'
    },
    baseStats: { topSpeed: 31.4, acceleration: 14.6, stamina: 115, handling: 1.0, grit: 1.18 },
    tiers: [
      {
        tier: 1,
        standName: 'First Napkin',
        primaryName: 'Presidential Decree',
        primaryDesc: 'Emits a shockwave pushing nearby rivals aside and restoring stamina.',
        primaryCooldown: 4.8,
        ultimateUnlocked: false,
        onomatopoeia: 'DOJYAAAN!'
      },
      {
        tier: 2,
        standName: 'D4C',
        primaryName: 'Dimension Swap',
        primaryDesc: 'Slips between parallel worlds to phase forward past obstacles & riders.',
        primaryCooldown: 4.5,
        ultimateUnlocked: false,
        onomatopoeia: 'D4C!',
        statBonuses: { topSpeed: 1.3, grit: 0.12 }
      },
      {
        tier: 3,
        standName: 'D4C: Parallel Clones',
        primaryName: 'Flag Teleport',
        primaryDesc: 'Longer dimensional dash leaving a knockback clone behind.',
        primaryCooldown: 4.2,
        ultimateUnlocked: true,
        ultimateName: 'Sponge Convergence',
        ultimateDesc: 'Pulls nearby rivals together in a crushing collision while shielding you.',
        ultimateCooldown: 11.0,
        onomatopoeia: 'BA-BA-BAM!',
        statBonuses: { topSpeed: 1.4, stamina: 16 }
      },
      {
        tier: 4,
        standName: 'D4C: Love Train',
        primaryName: 'Dimensional Pierce',
        primaryDesc: 'Phases ahead and cleanses all terrain drag.',
        primaryCooldown: 3.8,
        ultimateUnlocked: true,
        ultimateName: 'Love Train Barrier',
        ultimateDesc: 'Surrounds Patriot in golden dimensional light: immune to hazards & deflects misfortune onto rivals!',
        ultimateCooldown: 12.5,
        onomatopoeia: 'LOVE TRAIN!',
        statBonuses: { topSpeed: 1.9, grit: 0.35 }
      }
    ]
  },
  {
    id: 'hotpants',
    name: 'Hot Pants',
    mountName: 'White Scout',
    archetype: 'Mid-Pack',
    bio: 'Vatican agent using Cream Starter to mend mount fatigue, slow pursuers, and phase through hazards.',
    palette: {
      primary: 0xf472b6,
      secondary: 0xffe4e6,
      horseCoat: 0xf5f5f7,
      aura: 0xff85c0,
      hatStyle: 'hood'
    },
    baseStats: { topSpeed: 31.1, acceleration: 15.6, stamina: 118, handling: 1.15, grit: 1.0 },
    tiers: [
      {
        tier: 1,
        standName: 'Cream Starter',
        primaryName: 'Flesh Mist Spray',
        primaryDesc: 'Sprays pink flesh-mist ahead, slowing rivals caught in the cloud.',
        primaryCooldown: 4.2,
        ultimateUnlocked: false,
        onomatopoeia: 'PSHAAA!'
      },
      {
        tier: 2,
        standName: 'Cream Starter: Mend',
        primaryName: 'Spray & Mend',
        primaryDesc: 'Sprays rivals while instantly restoring 28% horse stamina.',
        primaryCooldown: 4.0,
        ultimateUnlocked: false,
        onomatopoeia: 'SHUWA!',
        statBonuses: { stamina: 16, topSpeed: 1.2 }
      },
      {
        tier: 3,
        standName: 'Cream Starter: Tether',
        primaryName: 'Flesh-Mend Surge',
        primaryDesc: 'Restores stamina and grants +15% speed burst.',
        primaryCooldown: 3.8,
        ultimateUnlocked: true,
        ultimateName: 'Extendable Grapple',
        ultimateDesc: 'Launches a flesh-stream tether onto the nearest ahead rider to slingshot past them.',
        ultimateCooldown: 9.5,
        onomatopoeia: 'ZUBIII!',
        statBonuses: { topSpeed: 1.5, acceleration: 1.4 }
      },
      {
        tier: 4,
        standName: 'Cream Starter: Aerosol',
        primaryName: 'Crimson Mist Volley',
        primaryDesc: 'Wide flesh-mist wave slowing front-runners and healing stamina.',
        primaryCooldown: 3.5,
        ultimateUnlocked: true,
        ultimateName: 'Aerosol Phase Form',
        ultimateDesc: 'Dissolves rider & mount into pink mist for 4.5s—ignoring mud, snow & collisions!',
        ultimateCooldown: 11.5,
        onomatopoeia: 'FWOOSH!',
        statBonuses: { topSpeed: 1.9, handling: 0.15 }
      }
    ]
  },
  {
    id: 'pocoloco',
    name: 'Pocoloco',
    mountName: 'Hey Ya! Racer',
    archetype: 'Closer',
    bio: 'Blessed by a 1-in-50-million streak of absurd luck, cheered onward by his tiny Stand Hey Ya!',
    palette: {
      primary: 0xf5b700,
      secondary: 0x2bc46c,
      horseCoat: 0x7c4a26,
      aura: 0xffeb3b,
      hatStyle: 'pompadour_cap'
    },
    baseStats: { topSpeed: 30.9, acceleration: 15.1, stamina: 114, handling: 1.06, grit: 1.1 },
    tiers: [
      {
        tier: 1,
        standName: 'Hey Ya! Luck',
        primaryName: 'Cheer of Fate',
        primaryDesc: 'Hey Ya! cheers you on—granting an instant burst of speed & stamina.',
        primaryCooldown: 4.5,
        ultimateUnlocked: false,
        onomatopoeia: 'LUCKY!'
      },
      {
        tier: 2,
        standName: '1-in-50-Million',
        primaryName: 'Serendipity Surge',
        primaryDesc: 'Lucky speed boost + clears terrain drag for 3 seconds.',
        primaryCooldown: 4.1,
        ultimateUnlocked: false,
        onomatopoeia: 'YEAH BABY!',
        statBonuses: { topSpeed: 1.5, stamina: 12 }
      },
      {
        tier: 3,
        standName: 'Hey Ya! Miracle',
        primaryName: 'Golden Horseshoe Boost',
        primaryDesc: 'Rapid cooldown luck surge with invulnerable dodge frame.',
        primaryCooldown: 3.6,
        ultimateUnlocked: true,
        ultimateName: 'Domino Calamity',
        ultimateDesc: 'All hazards near you miraculously ricochet backward into pursuing rivals!',
        ultimateCooldown: 9.5,
        onomatopoeia: 'WHAAAT?!',
        statBonuses: { topSpeed: 1.6, grit: 0.18 }
      },
      {
        tier: 4,
        standName: 'Ultimate Fortune',
        primaryName: 'Blessed Stride',
        primaryDesc: 'Massive luck boost + auto-evades obstacles.',
        primaryCooldown: 3.2,
        ultimateUnlocked: true,
        ultimateName: 'Miracle Overdrive',
        ultimateDesc: 'Pure golden fortune propels you at blinding speed while attracting Corpse resonance!',
        ultimateCooldown: 11.0,
        onomatopoeia: '1 IN 50 MILLION!',
        statBonuses: { topSpeed: 2.3, acceleration: 1.8 }
      }
    ]
  },
  {
    id: 'mountaintim',
    name: 'Mountain Tim',
    mountName: 'Ghost Rider in the Sky',
    archetype: 'Mid-Pack',
    bio: 'Seasoned frontier sheriff who disassembles along his lasso using Oh! Lonesome Me.',
    palette: {
      primary: 0xd97706,
      secondary: 0x38bdf8,
      horseCoat: 0xc2935b,
      aura: 0x38bdf8,
      hatStyle: 'sheriff'
    },
    baseStats: { topSpeed: 31.3, acceleration: 15.0, stamina: 124, handling: 1.1, grit: 1.14 },
    tiers: [
      {
        tier: 1,
        standName: 'Oh! Lonesome Me',
        primaryName: 'Lasso Snare',
        primaryDesc: 'Whips a lasso forward, slowing ahead riders and pulling yourself closer.',
        primaryCooldown: 4.5,
        ultimateUnlocked: false,
        onomatopoeia: 'SNAP!'
      },
      {
        tier: 2,
        standName: 'Segmented Rope',
        primaryName: 'Rope-Slide Grapple',
        primaryDesc: 'Splits body along the lasso to surge past obstacles cleanly.',
        primaryCooldown: 4.0,
        ultimateUnlocked: false,
        onomatopoeia: 'HYAAAH!',
        statBonuses: { topSpeed: 1.3, handling: 0.15 }
      },
      {
        tier: 3,
        standName: 'Frontier Vigilance',
        primaryName: 'Long-Range Lasso',
        primaryDesc: 'Extended lasso snatch with strong forward momentum.',
        primaryCooldown: 3.7,
        ultimateUnlocked: true,
        ultimateName: 'Rope Disassembly Dash',
        ultimateDesc: 'Dissolves across a 24m rope arc, bypassing hazards and refilling stamina.',
        ultimateCooldown: 9.5,
        onomatopoeia: 'WHOOOSH!',
        statBonuses: { topSpeed: 1.5, stamina: 15 }
      },
      {
        tier: 4,
        standName: 'Ghost Rider Stampede',
        primaryName: 'Sheriff\'s Deadeye Lasso',
        primaryDesc: 'Rapid rope snap pulling from any rival in sight.',
        primaryCooldown: 3.2,
        ultimateUnlocked: true,
        ultimateName: 'Stampede Roundup',
        ultimateDesc: 'Multi-lasso sweep yanks up to 4 ahead leaders backward while boosting your speed!',
        ultimateCooldown: 11.5,
        onomatopoeia: 'YEEHAW!',
        statBonuses: { topSpeed: 2.0, grit: 0.22 }
      }
    ]
  },
  {
    id: 'sandman',
    name: 'Sandman (Soundman)',
    mountName: 'On Foot (Native Stride)',
    runsOnFoot: true,
    archetype: 'Front-Runner',
    bio: 'Enters the 6,000 km equestrian race completely on foot, carving deadly sound effects into the air.',
    palette: {
      primary: 0xd97706,
      secondary: 0xe03c31,
      horseCoat: 0x8d5524,
      aura: 0xff7043,
      hatStyle: 'headband'
    },
    baseStats: { topSpeed: 32.0, acceleration: 17.5, stamina: 120, handling: 1.28, grit: 0.96 },
    tiers: [
      {
        tier: 1,
        standName: 'Tribal Footstride',
        primaryName: 'Whisper Step',
        primaryDesc: 'Razor-sharp bipedal dash with tight lane cuts and stamina efficiency.',
        primaryCooldown: 3.8,
        ultimateUnlocked: false,
        onomatopoeia: 'SUUU!'
      },
      {
        tier: 2,
        standName: 'In a Silent Way',
        primaryName: 'Sound-Glyph Trap',
        primaryDesc: 'Carves exploding "DOOM" sound glyphs behind you while surging ahead.',
        primaryCooldown: 3.7,
        ultimateUnlocked: false,
        onomatopoeia: 'DOOOOM!',
        statBonuses: { topSpeed: 1.5, acceleration: 1.6 }
      },
      {
        tier: 3,
        standName: 'In a Silent Way: Echo',
        primaryName: 'Cutting Soundwave',
        primaryDesc: 'Launches piercing "SLASH" sound blades down the track.',
        primaryCooldown: 3.4,
        ultimateUnlocked: true,
        ultimateName: 'Acoustic Gale',
        ultimateDesc: 'Rides a booming sonic tailwind (+35% speed & knocks aside adjacent horses).',
        ultimateCooldown: 9.5,
        onomatopoeia: 'ZAGAAA!',
        statBonuses: { topSpeed: 1.6, handling: 0.15 }
      },
      {
        tier: 4,
        standName: 'Continent Resonance',
        primaryName: 'Symphony of Blades',
        primaryDesc: 'Triple acoustic blade spread + instant dash.',
        primaryCooldown: 3.0,
        ultimateUnlocked: true,
        ultimateName: 'Echo of the Land',
        ultimateDesc: 'Total terrain mastery: zero sand/snow/mud slowdown + supersonic foot sprint!',
        ultimateCooldown: 11.0,
        onomatopoeia: 'RUMBLE!!',
        statBonuses: { topSpeed: 2.2, stamina: 20 }
      }
    ]
  }
];

export const MANGA_BOT_ROSTER: BotRosterDef[] = [
  { id: 'bot_wekapipo', name: 'Wekapipo', mountName: 'Wrecking Ball', archetype: 'Stalker', horseCoat: 0x4b5563, primaryColor: 0x22c55e, skill: 1.03 },
  { id: 'bot_ringo', name: 'Ringo Roadagain', mountName: 'Mandom', archetype: 'Stalker', horseCoat: 0x2b2118, primaryColor: 0xef4444, skill: 1.03 },
  { id: 'bot_blackmore', name: 'Blackmore', mountName: 'Catch the Rainbow', archetype: 'Mid-Pack', horseCoat: 0x1e293b, primaryColor: 0x38bdf8, skill: 1.01 },
  { id: 'bot_oyecomova', name: 'Oyecomova', mountName: 'Boku no Rhythm', archetype: 'Front-Runner', horseCoat: 0x7c2d12, primaryColor: 0xf97316, skill: 1.0 },
  { id: 'bot_norisuke', name: 'Norisuke Higashikata I', mountName: 'King Nothing', archetype: 'Stalker', horseCoat: 0xd6d3d1, primaryColor: 0xa855f7, skill: 1.02 },
  { id: 'bot_benjamin', name: 'Benjamin Boom Boom', mountName: 'Tomb of the Boom', archetype: 'Mid-Pack', horseCoat: 0x57534e, primaryColor: 0x94a3b8, skill: 0.97 },
  { id: 'bot_andre', name: 'Andre Boom Boom', mountName: 'Iron Magnet', archetype: 'Mid-Pack', horseCoat: 0x6b7280, primaryColor: 0x64748b, skill: 0.95 },
  { id: 'bot_la_boomboom', name: 'L.A. Boom Boom', mountName: 'Desert Spur', archetype: 'Closer', horseCoat: 0x78350f, primaryColor: 0x475569, skill: 0.96 },
  { id: 'bot_mrs_robinson', name: 'Mrs. Robinson', mountName: 'Cactus Eye', archetype: 'Front-Runner', horseCoat: 0x92400e, primaryColor: 0x84cc16, skill: 0.98 },
  { id: 'bot_porkpie', name: 'Pork Pie Hat Kid', mountName: 'Wired', archetype: 'Mid-Pack', horseCoat: 0xa16207, primaryColor: 0xeab308, skill: 0.99 },
  { id: 'bot_magent', name: 'Magent Magent', mountName: '20th Century Boy', archetype: 'Closer', horseCoat: 0x3f3f46, primaryColor: 0xec4899, skill: 0.98 },
  { id: 'bot_axl_ro', name: 'Axl RO', mountName: 'Civil War', archetype: 'Mid-Pack', horseCoat: 0x44403c, primaryColor: 0x6366f1, skill: 0.99 },
  { id: 'bot_mike_o', name: 'Mike O.', mountName: 'Tubular Bells', archetype: 'Front-Runner', horseCoat: 0xb45309, primaryColor: 0xf43f5e, skill: 0.98 },
  { id: 'bot_eleven_men', name: 'Tattoo You! Rider', mountName: 'Eleven Men', archetype: 'Stalker', horseCoat: 0x292524, primaryColor: 0xd946ef, skill: 1.0 },
  { id: 'bot_ferdinand', name: 'Dr. Ferdinand', mountName: 'Fossil Crest', archetype: 'Mid-Pack', horseCoat: 0x4d7c0f, primaryColor: 0x10b981, skill: 0.97 },
  { id: 'bot_disco', name: 'D-I-S-C-O', mountName: 'Chocolate Disco', archetype: 'Stalker', horseCoat: 0x312e81, primaryColor: 0x818cf8, skill: 0.99 },
  { id: 'bot_sloop_john', name: 'Sloop John B', mountName: 'Catch a Wave', archetype: 'Front-Runner', horseCoat: 0xe7e5e4, primaryColor: 0x06b6d4, skill: 0.96 },
  { id: 'bot_gaucho', name: 'Gaucho', mountName: 'Pampas Lightning', archetype: 'Front-Runner', horseCoat: 0x713f12, primaryColor: 0xfacc15, skill: 0.97 },
  { id: 'bot_dot_han', name: 'Dot Han', mountName: 'Prairie Wind', archetype: 'Stalker', horseCoat: 0x854d0e, primaryColor: 0x14b8a6, skill: 0.98 },
  { id: 'bot_roocatugo', name: 'Baron Roocatugo', mountName: 'Silver Crown', archetype: 'Mid-Pack', horseCoat: 0xd4d4d8, primaryColor: 0xc084fc, skill: 0.95 },
  { id: 'bot_david_hagen', name: 'David Hagen', mountName: 'Canyon Flash', archetype: 'Closer', horseCoat: 0x9a3412, primaryColor: 0xfb923c, skill: 0.95 },
  { id: 'bot_mark_becker', name: 'Mark Becker', mountName: 'Dust Devil', archetype: 'Mid-Pack', horseCoat: 0x78716c, primaryColor: 0xa3e635, skill: 0.94 },
  { id: 'bot_sonny_likir', name: 'Sonny Likir', mountName: 'Western Star', archetype: 'Stalker', horseCoat: 0x451a03, primaryColor: 0x38bdf8, skill: 0.96 },
  { id: 'bot_zenyatta', name: 'Zenyatta Mondatta', mountName: 'Synchronicity', archetype: 'Closer', horseCoat: 0x52525b, primaryColor: 0xf472b6, skill: 0.94 },
  { id: 'bot_harryaur', name: 'Harryaur', mountName: 'Mustang Blaze', archetype: 'Front-Runner', horseCoat: 0xb91c1c, primaryColor: 0xfde047, skill: 0.95 },
  { id: 'bot_stroheim', name: 'F. von Stroheim Jr.', mountName: 'Iron Kaiser', archetype: 'Front-Runner', horseCoat: 0x1e293b, primaryColor: 0x9ca3af, skill: 0.97 },
  { id: 'bot_sugar_scout', name: 'Sugar Mountain Scout', mountName: 'Gilded Spring', archetype: 'Mid-Pack', horseCoat: 0xfef3c7, primaryColor: 0xf59e0b, skill: 0.95 },
  { id: 'bot_avdol_urmes', name: 'Urmd Avdol', mountName: 'Crossfire Camel', archetype: 'Stalker', horseCoat: 0xd97706, primaryColor: 0xdc2626, skill: 1.01 },
  { id: 'bot_uruguay', name: 'Mateo Rivera', mountName: 'Rio Negro', archetype: 'Closer', horseCoat: 0x1c1917, primaryColor: 0x22d3ee, skill: 0.93 },
  { id: 'bot_oregon', name: 'Caleb Vance', mountName: 'Timberline', archetype: 'Mid-Pack', horseCoat: 0x713f12, primaryColor: 0x4ade80, skill: 0.93 },
  { id: 'bot_texas', name: 'Wyatt Mercer', mountName: 'Alamo Colt', archetype: 'Front-Runner', horseCoat: 0x9a3412, primaryColor: 0xfbbf24, skill: 0.94 },
  { id: 'bot_kansas', name: 'Abilene Brooks', mountName: 'Sunburst Mare', archetype: 'Closer', horseCoat: 0xd97706, primaryColor: 0xfb7185, skill: 0.92 },
  { id: 'bot_naples', name: 'Marco Bellini', mountName: 'Vesuvio', archetype: 'Stalker', horseCoat: 0x44403c, primaryColor: 0x34d399, skill: 0.95 },
  { id: 'bot_london', name: 'Arthur Pendelton', mountName: 'Thames Arrow', archetype: 'Mid-Pack', horseCoat: 0xcbd5e1, primaryColor: 0x60a5fa, skill: 0.93 },
  { id: 'bot_kyoto', name: 'Kenji Takahashi', mountName: 'Kamikaze Bay', archetype: 'Closer', horseCoat: 0x7c2d12, primaryColor: 0xf87171, skill: 0.94 },
  { id: 'bot_paris', name: 'Henri Moreau', mountName: 'Éclair', archetype: 'Front-Runner', horseCoat: 0xe2e8f0, primaryColor: 0xc084fc, skill: 0.92 },
  { id: 'bot_mexico', name: 'Diego Morales', mountName: 'Sonora', archetype: 'Mid-Pack', horseCoat: 0x78350f, primaryColor: 0x2dd4bf, skill: 0.93 },
  { id: 'bot_alberta', name: 'Jack Harlan', mountName: 'Yukon Frost', archetype: 'Stalker', horseCoat: 0xf1f5f9, primaryColor: 0x38bdf8, skill: 0.92 },
  { id: 'bot_boston', name: 'Thomas Hale', mountName: 'Beacon Hill', archetype: 'Closer', horseCoat: 0x57534e, primaryColor: 0xfacc15, skill: 0.91 },
  { id: 'bot_chicago', name: 'Sammy Gallagher', mountName: 'Windy City', archetype: 'Mid-Pack', horseCoat: 0x3f3f46, primaryColor: 0xf472b6, skill: 0.91 },
  { id: 'bot_st_louis', name: 'Clara Benton', mountName: 'Archway Roan', archetype: 'Stalker', horseCoat: 0xa8a29e, primaryColor: 0xa78bfa, skill: 0.92 },
  { id: 'bot_manhattan', name: 'Elias Mercer', mountName: 'Trinity Trotter', archetype: 'Closer', horseCoat: 0x27272a, primaryColor: 0xfbbf24, skill: 0.93 }
];
