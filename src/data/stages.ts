export type StagePropTheme =
  | 'beach'
  | 'desert'
  | 'canyon'
  | 'snow'
  | 'ice_lake'
  | 'woods_river'
  | 'eastern_town'
  | 'boardwalk'
  | 'manhattan';

export interface StageDef {
  index: number;
  numberLabel: string;
  name: string;
  routeLabel: string;
  canonicalKm: number;
  simLengthMeters: number;
  marathonWeight: number;
  halfWidth: number;
  surfaceDrag: number;
  traction: number;
  staminaDrainMult: number;
  skyHex: number;
  fogHex: number;
  roadHex: number;
  shoulderHex: number;
  accentHex: number;
  propTheme: StagePropTheme;
  devilsPalmCount: number;
  corpseShrineCount: number;
  hazardDensity: number;
  curveIntensity: number;
  elevationScale: number;
  loreNote: string;
}

export const STAGES: StageDef[] = [
  {
    index: 0,
    numberLabel: '1st Stage',
    name: 'San Diego Beach Sprint',
    routeLabel: 'San Diego Beach → Coastal Bluffs',
    canonicalKm: 15,
    simLengthMeters: 1850,
    marathonWeight: 0.08,
    halfWidth: 22,
    surfaceDrag: 0.98,
    traction: 1.0,
    staminaDrainMult: 1.0,
    skyHex: 0x6cd4ff,
    fogHex: 0xb7ecff,
    roadHex: 0xe6cb8f,
    shoulderHex: 0xd3ad68,
    accentHex: 0x1e88e5,
    propTheme: 'beach',
    devilsPalmCount: 1,
    corpseShrineCount: 2,
    hazardDensity: 0.7,
    curveIntensity: 0.75,
    elevationScale: 10,
    loreNote: '3,852 starters thunder out of San Diego Beach toward the desert interior.'
  },
  {
    index: 1,
    numberLabel: '2nd Stage',
    name: "Arizona Desert & Devil's Palm",
    routeLabel: 'Arizona Desert → Monument Valley',
    canonicalKm: 1200,
    simLengthMeters: 2150,
    marathonWeight: 0.13,
    halfWidth: 24,
    surfaceDrag: 0.94,
    traction: 0.92,
    staminaDrainMult: 1.22,
    skyHex: 0xffb36b,
    fogHex: 0xf7cfa0,
    roadHex: 0xd98e54,
    shoulderHex: 0xc26c3a,
    accentHex: 0xd84315,
    propTheme: 'desert',
    devilsPalmCount: 3,
    corpseShrineCount: 3,
    hazardDensity: 1.05,
    curveIntensity: 0.95,
    elevationScale: 14,
    loreNote: "The shifting Devil's Palm awakens Stands while scorching dunes drain mounts."
  },
  {
    index: 2,
    numberLabel: '3rd Stage',
    name: 'Cañon City Gorge',
    routeLabel: 'Monument Valley → Cañon City',
    canonicalKm: 650,
    simLengthMeters: 2050,
    marathonWeight: 0.11,
    halfWidth: 18.5,
    surfaceDrag: 1.0,
    traction: 1.0,
    staminaDrainMult: 1.05,
    skyHex: 0x80c5e8,
    fogHex: 0xd9b391,
    roadHex: 0xb86443,
    shoulderHex: 0x8c3f27,
    accentHex: 0x5d4037,
    propTheme: 'canyon',
    devilsPalmCount: 2,
    corpseShrineCount: 2,
    hazardDensity: 1.2,
    curveIntensity: 1.3,
    elevationScale: 16,
    loreNote: 'Tight red-rock switchbacks where Diego Brando hunts in Scary Monsters territory.'
  },
  {
    index: 3,
    numberLabel: '4th Stage',
    name: 'Rocky Mountains Snowfield',
    routeLabel: 'Colorado Rockies → True Man\'s World',
    canonicalKm: 750,
    simLengthMeters: 2100,
    marathonWeight: 0.12,
    halfWidth: 19.5,
    surfaceDrag: 0.93,
    traction: 0.85,
    staminaDrainMult: 1.15,
    skyHex: 0xcbe5ff,
    fogHex: 0xe6f2ff,
    roadHex: 0xe8eff5,
    shoulderHex: 0xb7cbe0,
    accentHex: 0x3b6e5c,
    propTheme: 'snow',
    devilsPalmCount: 2,
    corpseShrineCount: 3,
    hazardDensity: 1.1,
    curveIntensity: 1.15,
    elevationScale: 24,
    loreNote: 'Blizzard passes demand Golden Rectangle mastery and disciplined drafting.'
  },
  {
    index: 4,
    numberLabel: '5th Stage',
    name: 'Kansas Plains & Lake Michigan',
    routeLabel: 'Kansas City → Frozen Lake Michigan',
    canonicalKm: 780,
    simLengthMeters: 2200,
    marathonWeight: 0.12,
    halfWidth: 23,
    surfaceDrag: 1.04,
    traction: 0.68,
    staminaDrainMult: 1.0,
    skyHex: 0x5c7c9e,
    fogHex: 0x9bb7cf,
    roadHex: 0xaee3f5,
    shoulderHex: 0x6f9d60,
    accentHex: 0x26c6da,
    propTheme: 'ice_lake',
    devilsPalmCount: 2,
    corpseShrineCount: 3,
    hazardDensity: 1.0,
    curveIntensity: 0.85,
    elevationScale: 8,
    loreNote: 'Stormy prairies give way to slick Lake Michigan ice under Catch the Rainbow.'
  },
  {
    index: 5,
    numberLabel: '6th Stage',
    name: 'Mississippi Basin to Gettysburg',
    routeLabel: 'Mississippi Crossing → Gettysburg',
    canonicalKm: 690,
    simLengthMeters: 2100,
    marathonWeight: 0.11,
    halfWidth: 20,
    surfaceDrag: 0.96,
    traction: 0.94,
    staminaDrainMult: 1.05,
    skyHex: 0xffc68f,
    fogHex: 0xedd3b4,
    roadHex: 0x8c6d4f,
    shoulderHex: 0x63783b,
    accentHex: 0xb85c2e,
    propTheme: 'woods_river',
    devilsPalmCount: 1,
    corpseShrineCount: 3,
    hazardDensity: 1.15,
    curveIntensity: 1.1,
    elevationScale: 12,
    loreNote: 'Autumn timberland and muddy riverbanks en route to Gettysburg.'
  },
  {
    index: 6,
    numberLabel: '7th Stage',
    name: 'Mackinaw City to Philadelphia',
    routeLabel: 'Lake Erie → Independence Hall',
    canonicalKm: 1300,
    simLengthMeters: 2350,
    marathonWeight: 0.14,
    halfWidth: 21,
    surfaceDrag: 1.01,
    traction: 1.0,
    staminaDrainMult: 1.0,
    skyHex: 0x9bd2f2,
    fogHex: 0xcbe3f0,
    roadHex: 0x9c8c7c,
    shoulderHex: 0x6c7d54,
    accentHex: 0x9e3a2f,
    propTheme: 'eastern_town',
    devilsPalmCount: 2,
    corpseShrineCount: 4,
    hazardDensity: 1.1,
    curveIntensity: 1.0,
    elevationScale: 11,
    loreNote: 'The longest eastern leg converging on Funny Valentine inside Philadelphia.'
  },
  {
    index: 7,
    numberLabel: '8th Stage',
    name: 'Philadelphia to Union Beach',
    routeLabel: 'Delaware Coast → Union Beach',
    canonicalKm: 140,
    simLengthMeters: 1950,
    marathonWeight: 0.09,
    halfWidth: 20.5,
    surfaceDrag: 1.02,
    traction: 0.98,
    staminaDrainMult: 1.0,
    skyHex: 0xf7b2d9,
    fogHex: 0xfbe0ef,
    roadHex: 0xc9a97e,
    shoulderHex: 0x5c89b5,
    accentHex: 0xf5b700,
    propTheme: 'boardwalk',
    devilsPalmCount: 2,
    corpseShrineCount: 3,
    hazardDensity: 1.25,
    curveIntensity: 0.95,
    elevationScale: 9,
    loreNote: 'Golden dimensional light tears across the Atlantic shore as Love Train rises.'
  },
  {
    index: 8,
    numberLabel: '9th Stage',
    name: 'Manhattan Final Sprint',
    routeLabel: 'Brooklyn Crossing → Trinity Church, NYC',
    canonicalKm: 15,
    simLengthMeters: 2100,
    marathonWeight: 0.1,
    halfWidth: 18,
    surfaceDrag: 1.05,
    traction: 1.04,
    staminaDrainMult: 0.95,
    skyHex: 0x5874a8,
    fogHex: 0x91a7cc,
    roadHex: 0x6f737d,
    shoulderHex: 0x9b8f82,
    accentHex: 0xf5b700,
    propTheme: 'manhattan',
    devilsPalmCount: 2,
    corpseShrineCount: 3,
    hazardDensity: 1.3,
    curveIntensity: 0.8,
    elevationScale: 7,
    loreNote: 'Final 15km cobblestone dash through 1890 Manhattan to Trinity Church!'
  }
];

export const MARATHON_TOTAL_METERS = 7200;
