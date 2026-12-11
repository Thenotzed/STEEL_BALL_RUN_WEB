using System;
using UnityEngine;

namespace SteelBallRun.Data
{
    [Serializable]
    public struct EvolutionTierInfo
    {
        public int tier;
        public string standName;
        public string primaryName;
        public string ultimateName;
        public string description;
        public float speedBonus;
        public float staminaBonus;
    }

    [Serializable]
    public class RiderProfile
    {
        public string id;
        public string riderName;
        public string mountName;
        public bool runsOnFoot;
        public Color primaryColor;
        public Color secondaryColor;
        public Color horseCoat;
        public Color auraColor;
        public float baseTopSpeed;
        public float baseStamina;
        public float baseHandling;
        public EvolutionTierInfo[] tiers;
    }

    [Serializable]
    public class StageInfo
    {
        public int index;
        public string numberLabel;
        public string stageName;
        public float canonicalKm;
        public float simLengthMeters;
        public float halfWidth;
        public float surfaceDrag;
        public Color roadColor;
        public Color shoulderColor;
        public Color skyTint;
    }

    [Serializable]
    public class UpgradeCard
    {
        public string id;
        public bool isEvolution;
        public bool isCorpseRelic;
        public string badge;
        public string title;
        public string description;
        public int nextTier;
        public float speedDelta;
        public float staminaDelta;
        public float handlingDelta;
    }

    public static class SBRCatalog
    {
        public static readonly int[] OfficialStagePoints =
        {
            100, 50, 40, 35, 30, 25, 20, 15, 13, 12,
            11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1
        };

        public static int GetPointsForRank(int rank)
        {
            if (rank < 1 || rank > OfficialStagePoints.Length) return 0;
            return OfficialStagePoints[rank - 1];
        }

        public static readonly StageInfo[] Stages =
        {
            new StageInfo { index = 0, numberLabel = "1st Stage", stageName = "San Diego Beach Sprint", canonicalKm = 15f, simLengthMeters = 1400f, halfWidth = 22f, surfaceDrag = 0.99f, roadColor = new Color(0.90f, 0.80f, 0.56f), shoulderColor = new Color(0.82f, 0.67f, 0.40f), skyTint = new Color(0.45f, 0.82f, 1.0f) },
            new StageInfo { index = 1, numberLabel = "2nd Stage", stageName = "Arizona Desert & Devil's Palm", canonicalKm = 1200f, simLengthMeters = 1650f, halfWidth = 24f, surfaceDrag = 0.94f, roadColor = new Color(0.85f, 0.55f, 0.33f), shoulderColor = new Color(0.75f, 0.42f, 0.22f), skyTint = new Color(1.0f, 0.72f, 0.44f) },
            new StageInfo { index = 2, numberLabel = "3rd Stage", stageName = "Canon City Gorge", canonicalKm = 650f, simLengthMeters = 1550f, halfWidth = 18.5f, surfaceDrag = 1.0f, roadColor = new Color(0.72f, 0.39f, 0.26f), shoulderColor = new Color(0.55f, 0.25f, 0.16f), skyTint = new Color(0.62f, 0.80f, 0.92f) },
            new StageInfo { index = 3, numberLabel = "4th Stage", stageName = "Rocky Mountains Snowfield", canonicalKm = 750f, simLengthMeters = 1600f, halfWidth = 19.5f, surfaceDrag = 0.92f, roadColor = new Color(0.91f, 0.94f, 0.97f), shoulderColor = new Color(0.70f, 0.80f, 0.88f), skyTint = new Color(0.80f, 0.90f, 1.0f) },
            new StageInfo { index = 4, numberLabel = "5th Stage", stageName = "Kansas Plains & Lake Michigan", canonicalKm = 780f, simLengthMeters = 1650f, halfWidth = 23f, surfaceDrag = 1.04f, roadColor = new Color(0.68f, 0.89f, 0.96f), shoulderColor = new Color(0.44f, 0.62f, 0.38f), skyTint = new Color(0.42f, 0.56f, 0.72f) },
            new StageInfo { index = 5, numberLabel = "6th Stage", stageName = "Mississippi Basin to Gettysburg", canonicalKm = 690f, simLengthMeters = 1550f, halfWidth = 20f, surfaceDrag = 0.96f, roadColor = new Color(0.55f, 0.43f, 0.31f), shoulderColor = new Color(0.39f, 0.48f, 0.24f), skyTint = new Color(0.95f, 0.78f, 0.58f) },
            new StageInfo { index = 6, numberLabel = "7th Stage", stageName = "Mackinaw City to Philadelphia", canonicalKm = 1300f, simLengthMeters = 1750f, halfWidth = 21f, surfaceDrag = 1.01f, roadColor = new Color(0.61f, 0.55f, 0.49f), shoulderColor = new Color(0.44f, 0.50f, 0.34f), skyTint = new Color(0.66f, 0.84f, 0.95f) },
            new StageInfo { index = 7, numberLabel = "8th Stage", stageName = "Philadelphia to Union Beach", canonicalKm = 140f, simLengthMeters = 1500f, halfWidth = 20.5f, surfaceDrag = 1.02f, roadColor = new Color(0.79f, 0.66f, 0.49f), shoulderColor = new Color(0.36f, 0.54f, 0.71f), skyTint = new Color(0.96f, 0.72f, 0.86f) },
            new StageInfo { index = 8, numberLabel = "9th Stage", stageName = "Manhattan Sprint to Trinity Church", canonicalKm = 15f, simLengthMeters = 1600f, halfWidth = 18f, surfaceDrag = 1.05f, roadColor = new Color(0.45f, 0.47f, 0.51f), shoulderColor = new Color(0.60f, 0.56f, 0.51f), skyTint = new Color(0.38f, 0.50f, 0.72f) }
        };

        public static readonly RiderProfile[] PlayableRiders =
        {
            new RiderProfile
            {
                id = "johnny", riderName = "Johnny Joestar", mountName = "Slow Dancer",
                primaryColor = new Color(0.23f, 0.51f, 0.96f), secondaryColor = new Color(0.96f, 0.45f, 0.71f),
                horseCoat = new Color(0.92f, 0.85f, 0.74f), auraColor = new Color(1f, 0.41f, 0.71f),
                baseTopSpeed = 32f, baseStamina = 110f, baseHandling = 1.05f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Tusk Act 1", primaryName = "Spinning Nail", description = "Rapid nail shots slowing rivals ahead." },
                    new EvolutionTierInfo { tier = 2, standName = "Tusk Act 2", primaryName = "Golden Ratio Nail", description = "Homing spatial holes + speed wake.", speedBonus = 1.8f },
                    new EvolutionTierInfo { tier = 3, standName = "Tusk Act 3", primaryName = "Golden Ratio Nail", ultimateName = "Wormhole Blink [Q]", description = "Spatial rift blink 28m forward through packs.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 4, standName = "Tusk Act 4", primaryName = "Golden Nail Barrage", ultimateName = "Infinite Rotation [Q]", description = "Unstoppable Golden Spin overdrive + shockwave!", speedBonus = 2.4f, staminaBonus = 20f }
                }
            },
            new RiderProfile
            {
                id = "gyro", riderName = "Gyro Zeppeli", mountName = "Valkyrie",
                primaryColor = new Color(0.36f, 0.23f, 0.51f), secondaryColor = new Color(0.17f, 0.77f, 0.42f),
                horseCoat = new Color(0.61f, 0.40f, 0.22f), auraColor = new Color(0.17f, 0.77f, 0.42f),
                baseTopSpeed = 32.5f, baseStamina = 115f, baseHandling = 1.12f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Steel Ball Spin", primaryName = "Steel Ball Throw", description = "Ricocheting Steel Ball knocks rivals aside." },
                    new EvolutionTierInfo { tier = 2, standName = "Scan (Saint's Eye)", primaryName = "Twin Steel Balls", description = "Optimal racing line speed boost.", speedBonus = 1.5f },
                    new EvolutionTierInfo { tier = 3, standName = "Golden Rectangle", primaryName = "Golden Steel Ball", ultimateName = "Stirrup Resonance [Q]", description = "Restores 35% stamina + Golden Spin surge.", speedBonus = 1.6f, staminaBonus = 15f },
                    new EvolutionTierInfo { tier = 4, standName = "Ball Breaker", primaryName = "Super Spin Volley", ultimateName = "Ball Breaker [Q]", description = "Dimensional emerald sphere shattering rivals ahead.", speedBonus = 2.2f }
                }
            },
            new RiderProfile
            {
                id = "diego", riderName = "Diego Brando", mountName = "Silver Bullet",
                primaryColor = new Color(0.09f, 0.76f, 0.72f), secondaryColor = new Color(0.96f, 0.72f, 0.0f),
                horseCoat = new Color(0.88f, 0.91f, 0.94f), auraColor = new Color(1.0f, 0.88f, 0.41f),
                baseTopSpeed = 33.2f, baseStamina = 104f, baseHandling = 1.08f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Predator Jockey", primaryName = "Cut-Off Surge", description = "Aggressive gallop burst stealing rival stamina." },
                    new EvolutionTierInfo { tier = 2, standName = "Scary Monsters", primaryName = "Raptor Morph", description = "Transform into Utahraptor with off-road leap.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 3, standName = "Scary Monsters: Pack", primaryName = "Alpha Pounce", ultimateName = "Dino Stampede [Q]", description = "Fossil shockwave & apex burst.", speedBonus = 1.8f },
                    new EvolutionTierInfo { tier = 4, standName = "THE WORLD", primaryName = "Silver Knife Volley", ultimateName = "THE WORLD (Time Stop) [Q]", description = "Freezes all 49 competitors for 3 seconds!", speedBonus = 2.3f }
                }
            },
            new RiderProfile
            {
                id = "valentine", riderName = "Funny Valentine", mountName = "Patriot",
                primaryColor = new Color(0.88f, 0.10f, 0.48f), secondaryColor = new Color(0.96f, 0.93f, 0.85f),
                horseCoat = new Color(0.24f, 0.18f, 0.28f), auraColor = new Color(0.96f, 0.72f, 0.0f),
                baseTopSpeed = 32.0f, baseStamina = 118f, baseHandling = 1.02f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "First Napkin", primaryName = "Presidential Decree", description = "Pushes nearby riders aside & restores stamina." },
                    new EvolutionTierInfo { tier = 2, standName = "D4C", primaryName = "Dimension Swap", description = "Phases 16m ahead past obstacles.", speedBonus = 1.4f },
                    new EvolutionTierInfo { tier = 3, standName = "D4C: Clones", primaryName = "Flag Teleport", ultimateName = "Sponge Convergence [Q]", description = "Staggers nearby riders while shielding Patriot.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 4, standName = "D4C: Love Train", primaryName = "Dimensional Pierce", ultimateName = "Love Train [Q]", description = "Golden barrier redirects all misfortune onto rivals!", speedBonus = 2.1f, staminaBonus = 18f }
                }
            },
            new RiderProfile
            {
                id = "hotpants", riderName = "Hot Pants", mountName = "White Scout",
                primaryColor = new Color(0.96f, 0.45f, 0.71f), secondaryColor = new Color(1.0f, 0.89f, 0.90f),
                horseCoat = new Color(0.96f, 0.96f, 0.97f), auraColor = new Color(1.0f, 0.52f, 0.75f),
                baseTopSpeed = 31.8f, baseStamina = 120f, baseHandling = 1.15f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Cream Starter", primaryName = "Flesh Mist Spray", description = "Pink mist cone slows ahead rivals." },
                    new EvolutionTierInfo { tier = 2, standName = "Cream Starter: Mend", primaryName = "Spray & Mend", description = "Restores 30% mount stamina instantly.", staminaBonus = 16f, speedBonus = 1.3f },
                    new EvolutionTierInfo { tier = 3, standName = "Cream Starter: Tether", primaryName = "Mend Surge", ultimateName = "Extendable Grapple [Q]", description = "Slingshots forward off leading riders.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 4, standName = "Cream Starter: Aerosol", primaryName = "Mist Wave", ultimateName = "Aerosol Phase [Q]", description = "Dissolves into high-speed mist ignoring collisions!", speedBonus = 2.1f }
                }
            },
            new RiderProfile
            {
                id = "pocoloco", riderName = "Pocoloco", mountName = "Hey Ya! Racer",
                primaryColor = new Color(0.96f, 0.72f, 0.0f), secondaryColor = new Color(0.17f, 0.77f, 0.42f),
                horseCoat = new Color(0.49f, 0.29f, 0.15f), auraColor = new Color(1.0f, 0.92f, 0.23f),
                baseTopSpeed = 31.5f, baseStamina = 115f, baseHandling = 1.08f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Hey Ya! Luck", primaryName = "Cheer of Fate", description = "Instant luck burst of speed & stamina." },
                    new EvolutionTierInfo { tier = 2, standName = "1-in-50-Million", primaryName = "Serendipity Surge", description = "Clears terrain drag with invulnerable dodge.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 3, standName = "Hey Ya! Miracle", primaryName = "Golden Horseshoe", ultimateName = "Domino Calamity [Q]", description = "Deflects bad luck onto pursuing rivals.", speedBonus = 1.7f },
                    new EvolutionTierInfo { tier = 4, standName = "Ultimate Fortune", primaryName = "Blessed Stride", ultimateName = "Miracle Overdrive [Q]", description = "Blinding fortune overdrive!", speedBonus = 2.5f }
                }
            },
            new RiderProfile
            {
                id = "mountaintim", riderName = "Mountain Tim", mountName = "Ghost Rider in the Sky",
                primaryColor = new Color(0.85f, 0.47f, 0.03f), secondaryColor = new Color(0.22f, 0.74f, 0.97f),
                horseCoat = new Color(0.76f, 0.58f, 0.36f), auraColor = new Color(0.22f, 0.74f, 0.97f),
                baseTopSpeed = 31.9f, baseStamina = 126f, baseHandling = 1.12f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Oh! Lonesome Me", primaryName = "Lasso Snare", description = "Reels forward off an ahead competitor." },
                    new EvolutionTierInfo { tier = 2, standName = "Segmented Rope", primaryName = "Rope-Slide Grapple", description = "Splits along lasso past obstacles.", speedBonus = 1.4f },
                    new EvolutionTierInfo { tier = 3, standName = "Frontier Vigilance", primaryName = "Deadeye Lasso", ultimateName = "Rope Disassembly [Q]", description = "24m rope arc dash + stamina refill.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 4, standName = "Ghost Rider Stampede", primaryName = "Sheriff Snatch", ultimateName = "Stampede Roundup [Q]", description = "Multi-lasso sweep yanks 4 leaders backward!", speedBonus = 2.2f }
                }
            },
            new RiderProfile
            {
                id = "sandman", riderName = "Sandman (Soundman)", mountName = "On Foot",
                runsOnFoot = true,
                primaryColor = new Color(0.85f, 0.47f, 0.03f), secondaryColor = new Color(0.88f, 0.24f, 0.19f),
                horseCoat = new Color(0.55f, 0.33f, 0.14f), auraColor = new Color(1.0f, 0.44f, 0.26f),
                baseTopSpeed = 32.6f, baseStamina = 122f, baseHandling = 1.3f,
                tiers = new[]
                {
                    new EvolutionTierInfo { tier = 1, standName = "Tribal Footstride", primaryName = "Whisper Step", description = "Runs on foot with razor-sharp lane agility." },
                    new EvolutionTierInfo { tier = 2, standName = "In a Silent Way", primaryName = "Sound-Glyph Trap", description = "Plants exploding DOOM sound glyphs behind you.", speedBonus = 1.6f },
                    new EvolutionTierInfo { tier = 3, standName = "In a Silent Way: Echo", primaryName = "Cutting Soundwave", ultimateName = "Acoustic Gale [Q]", description = "Rides a booming sonic tailwind.", speedBonus = 1.7f },
                    new EvolutionTierInfo { tier = 4, standName = "Continent Resonance", primaryName = "Blade Symphony", ultimateName = "Echo of the Land [Q]", description = "Zero terrain drag + supersonic foot sprint!", speedBonus = 2.4f, staminaBonus = 20f }
                }
            }
        };

        public static readonly string[] CanonicalBotNames =
        {
            "Wekapipo", "Ringo Roadagain", "Blackmore", "Oyecomova", "Norisuke Higashikata I",
            "Benjamin Boom Boom", "Andre Boom Boom", "L.A. Boom Boom", "Mrs. Robinson", "Pork Pie Hat Kid",
            "Magent Magent", "Axl RO", "Mike O.", "Tattoo You! Rider", "Dr. Ferdinand",
            "D-I-S-C-O", "Sloop John B", "Gaucho", "Dot Han", "Baron Roocatugo",
            "David Hagen", "Mark Becker", "Sonny Likir", "Zenyatta Mondatta", "Harryaur",
            "F. von Stroheim Jr.", "Sugar Mountain Scout", "Urmd Avdol", "Mateo Rivera", "Caleb Vance",
            "Wyatt Mercer", "Abilene Brooks", "Marco Bellini", "Arthur Pendelton", "Kenji Takahashi",
            "Henri Moreau", "Diego Morales", "Jack Harlan", "Thomas Hale", "Sammy Gallagher",
            "Clara Benton", "Elias Mercer"
        };
    }
}
