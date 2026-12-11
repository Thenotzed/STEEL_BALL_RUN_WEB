using System;
using System.Collections.Generic;
using SteelBallRun.Data;
using SteelBallRun.Track;
using UnityEngine;
using UnityEngine.InputSystem;

namespace SteelBallRun.Gameplay
{
    public class SBRRaceManager : MonoBehaviour
    {
        public SBRTrackSpline track;
        public Camera chaseCamera;

        [Header("Drop-In Custom 3D Horse Prefab (Optional)")]
        [Tooltip("Assign any rigged 3D Horse FBX/Prefab with an Animator (Speed, IsGalloping, Turn) to replace the procedural articulated horse rig.")]
        public GameObject customHorsePrefab;

        public List<SBRRacerController> Racers { get; } = new List<SBRRacerController>();
        public SBRRacerController PlayerRacer { get; private set; }
        public int CurrentStageIndex { get; private set; }
        public bool MarathonMode { get; private set; }
        public bool IsRacing { get; private set; }
        public bool IsPausedForDraft { get; private set; }
        public float Elapsed { get; private set; }
        public float TimeStopTimer { get; private set; }
        public int TimeStopOwnerIndex { get; private set; } = -1;

        public event Action<string, List<UpgradeCard>> OnDraftRequested;
        public event Action<string> OnRaceEvent;
        public event Action<int, int> OnPlayerFinished;

        private GameObject _racersRoot;
        private readonly List<SBRRacerController> _sorted = new List<SBRRacerController>(50);

        public void StartRace(string selectedCharacterId, int stageIndex, bool marathonMode)
        {
            CurrentStageIndex = Mathf.Clamp(stageIndex, 0, SBRCatalog.Stages.Length - 1);
            MarathonMode = marathonMode;
            Elapsed = 0f;
            TimeStopTimer = 0f;
            TimeStopOwnerIndex = -1;
            IsPausedForDraft = false;

            if (track == null) track = FindAnyObjectByType<SBRTrackSpline>();
            if (chaseCamera == null) chaseCamera = Camera.main;

            track.BuildStage(CurrentStageIndex, marathonMode);
            Spawn50Racers(selectedCharacterId);
            IsRacing = true;
            OnRaceEvent?.Invoke($"50 riders depart {track.ActiveStage.stageName}!");
        }

        private void Spawn50Racers(string selectedCharacterId)
        {
            if (_racersRoot != null) Destroy(_racersRoot);
            _racersRoot = new GameObject("Racers_50");
            Racers.Clear();
            _sorted.Clear();

            var selected = Array.Find(SBRCatalog.PlayableRiders, r => r.id == selectedCharacterId) ?? SBRCatalog.PlayableRiders[0];
            int idx = 0;

            // 1. Player
            PlayerRacer = CreateRacer(idx++, selected.id, selected.riderName, selected.mountName, true, selected, selected.horseCoat, selected.primaryColor, selected.secondaryColor, selected.auraColor);

            // 2. Remaining 7 Iconic Stand Rivals
            foreach (var rival in SBRCatalog.PlayableRiders)
            {
                if (rival.id == selected.id) continue;
                CreateRacer(idx++, rival.id, rival.riderName, rival.mountName, false, rival, rival.horseCoat, rival.primaryColor, rival.secondaryColor, rival.auraColor);
            }

            // 3. 42 Canonical Manga AI Bots -> Total 50!
            for (int i = 0; i < SBRCatalog.CanonicalBotNames.Length && idx < 50; i++)
            {
                Color coat = Color.HSVToRGB((i * 0.13f) % 0.14f + 0.04f, 0.45f, 0.35f + (i % 4) * 0.15f);
                Color primary = Color.HSVToRGB((i * 0.19f) % 1f, 0.65f, 0.78f);
                CreateRacer(idx++, $"bot_{i}", SBRCatalog.CanonicalBotNames[i], "Mustang", false, null, coat, primary, new Color(0.95f, 0.90f, 0.78f), primary);
            }
        }

        private SBRRacerController CreateRacer(int index, string id, string displayName, string mountName, bool isPlayer, RiderProfile profile, Color coat, Color primary, Color secondary, Color aura)
        {
            var go = new GameObject($"Racer_{index:00}_{displayName}");
            go.transform.SetParent(_racersRoot.transform, false);
            var ctrl = go.AddComponent<SBRRacerController>();

            int row = index / 5;
            int col = index % 5;
            float startS = Mathf.Max(2f, 34f - row * 3.4f);
            float startLat = (col - 2) * 3.6f;

            ctrl.Initialize(index, id, displayName, mountName, isPlayer, profile, coat, primary, secondary, aura, startS, startLat, customHorsePrefab);
            if (track.ActiveStage != null) ctrl.SetBiomeDustColor(track.ActiveStage.roadColor);
            ctrl.UpdateVisualTransform(0f, track);
            Racers.Add(ctrl);
            _sorted.Add(ctrl);
            return ctrl;
        }

        private void Update()
        {
            if (!IsRacing || IsPausedForDraft || PlayerRacer == null) return;

            float dt = Mathf.Min(0.05f, Time.deltaTime);
            Elapsed += dt;
            if (TimeStopTimer > 0f) TimeStopTimer = Mathf.Max(0f, TimeStopTimer - dt);

            ReadPlayerInput(out float steer, out bool spur, out bool rein, out bool primaryPressed, out bool ultPressed);

            if (primaryPressed) TryCastPrimary(PlayerRacer);
            if (ultPressed) TryCastUltimate(PlayerRacer);

            // Sort 50 racers by S descending for live ranks & neighbor slipstream/separation
            _sorted.Sort((a, b) => b.S.CompareTo(a.S));
            for (int i = 0; i < _sorted.Count; i++) _sorted[i].Rank = i + 1;

            for (int i = 0; i < _sorted.Count; i++)
            {
                var r = _sorted[i];
                r.Drafting = false;
                if (r.Finished) continue;

                int minJ = Mathf.Max(0, i - 8);
                int maxJ = Mathf.Min(_sorted.Count - 1, i + 8);
                for (int j = minJ; j <= maxJ; j++)
                {
                    if (i == j) continue;
                    var other = _sorted[j];
                    float ds = other.S - r.S;
                    float dLat = other.Lateral - r.Lateral;

                    if (ds > 1.8f && ds < 14f && Mathf.Abs(dLat) < 2.3f) r.Drafting = true;
                    if (Mathf.Abs(ds) < 2.2f && Mathf.Abs(dLat) < 1.8f)
                    {
                        r.Lateral += (r.Lateral >= other.Lateral ? 1f : -1f) * (1.8f - Mathf.Abs(dLat)) * 0.25f;
                    }
                }
            }

            for (int i = 0; i < Racers.Count; i++)
            {
                var r = Racers[i];
                bool frozen = TimeStopTimer > 0f && TimeStopOwnerIndex != r.Index;
                r.StepSimulation(dt, track, r.IsPlayer ? steer : 0f, r.IsPlayer && spur, r.IsPlayer && rein, frozen, PlayerRacer.S);

                if (!r.Finished && r.S >= track.TotalLength)
                {
                    r.Finished = true;
                    r.FinishTime = Elapsed;
                    if (r.IsPlayer)
                    {
                        IsRacing = false;
                        OnPlayerFinished?.Invoke(r.Rank, SBRCatalog.GetPointsForRank(r.Rank));
                        return;
                    }
                }
            }

            CheckPlayerFeaturesAndAwakening();
            UpdateChaseCamera(dt);
        }

        private void ReadPlayerInput(out float steer, out bool spur, out bool rein, out bool primary, out bool ult)
        {
            steer = 0f;
            spur = false;
            rein = false;
            primary = false;
            ult = false;

            var kb = Keyboard.current;
            if (kb == null) return;

            if (kb.aKey.isPressed || kb.leftArrowKey.isPressed) steer -= 1f;
            if (kb.dKey.isPressed || kb.rightArrowKey.isPressed) steer += 1f;
            spur = kb.wKey.isPressed || kb.upArrowKey.isPressed || kb.spaceKey.isPressed;
            rein = kb.sKey.isPressed || kb.downArrowKey.isPressed;
            primary = kb.eKey.wasPressedThisFrame;
            ult = kb.qKey.wasPressedThisFrame;
        }

        public void TryCastPrimary(SBRRacerController caster)
        {
            if (caster.PlayableProfile == null || caster.PrimaryCooldown > 0f) return;
            var tierInfo = caster.PlayableProfile.tiers[Mathf.Clamp(caster.Tier - 1, 0, 3)];
            caster.PrimaryCooldown = 4.2f;
            caster.BoostTimer = Mathf.Max(caster.BoostTimer, 2.0f);
            caster.BoostStrength = Mathf.Max(caster.BoostStrength, 0.22f);
            caster.NotifyCastAbility();

            if (caster.PlayableProfile.id == "diego" && caster.Tier >= 2)
            {
                caster.RaptorTimer = 4.5f;
            }

            // Disrupt nearest rival ahead
            for (int i = 0; i < Racers.Count; i++)
            {
                var r = Racers[i];
                if (r.Index == caster.Index) continue;
                if (r.S > caster.S && r.S - caster.S < 28f && Mathf.Abs(r.Lateral - caster.Lateral) < 4.5f)
                {
                    r.SlowTimer = Mathf.Max(r.SlowTimer, 1.8f);
                }
            }
            OnRaceEvent?.Invoke($"{caster.DisplayName}: {tierInfo.primaryName}!");
        }

        public void TryCastUltimate(SBRRacerController caster)
        {
            if (caster.PlayableProfile == null || caster.Tier < 3 || caster.UltimateCooldown > 0f) return;
            var tierInfo = caster.PlayableProfile.tiers[Mathf.Clamp(caster.Tier - 1, 0, 3)];
            caster.UltimateCooldown = 11.5f;

            if (caster.PlayableProfile.id == "diego" && caster.Tier == 4)
            {
                TimeStopTimer = 3.0f;
                TimeStopOwnerIndex = caster.Index;
                OnRaceEvent?.Invoke("THE WORLD! Time stopped for all 49 rivals!");
            }
            else
            {
                caster.InvulnTimer = Mathf.Max(caster.InvulnTimer, 4.0f);
                caster.BoostTimer = Mathf.Max(caster.BoostTimer, 4.0f);
                caster.BoostStrength = Mathf.Max(caster.BoostStrength, 0.35f);
                caster.Stamina = Mathf.Min(caster.MaxStamina, caster.Stamina + caster.MaxStamina * 0.35f);
                OnRaceEvent?.Invoke($"{caster.DisplayName}: {tierInfo.ultimateName}!");
            }
        }

        private void CheckPlayerFeaturesAndAwakening()
        {
            if (PlayerRacer.AwakeningXp >= PlayerRacer.NextAwakeningXp)
            {
                PlayerRacer.AwakeningXp -= PlayerRacer.NextAwakeningXp;
                PlayerRacer.NextAwakeningXp *= 1.25f;
                TriggerDraft("SPIN & STAMINA AWAKENING");
                return;
            }

            for (int i = 0; i < track.Features.Count; i++)
            {
                var f = track.Features[i];
                if (Mathf.Abs(f.S - PlayerRacer.S) > f.Radius + 1.5f || Mathf.Abs(f.Lateral - PlayerRacer.Lateral) > f.Radius + 1.2f)
                    continue;

                if (f.Kind == TrackFeatureKind.Hazard && PlayerRacer.InvulnTimer <= 0f)
                {
                    PlayerRacer.Speed *= 0.65f;
                    PlayerRacer.SlowTimer = 1.0f;
                    PlayerRacer.InvulnTimer = 0.85f;
                    OnRaceEvent?.Invoke("Obstacle impact! Weave through hazards.");
                }
                else if (!f.ConsumedByPlayer && (f.Kind == TrackFeatureKind.DevilsPalm || f.Kind == TrackFeatureKind.CorpseShrine))
                {
                    f.ConsumedByPlayer = true;
                    if (f.Visual != null) f.Visual.SetActive(false);
                    TriggerDraft(f.Kind == TrackFeatureKind.DevilsPalm ? "DEVIL'S PALM AWAKENING" : "SAINT'S CORPSE PART CLAIMED");
                    return;
                }
            }
        }

        private void TriggerDraft(string sourceTitle)
        {
            var cards = new List<UpgradeCard>(3);
            if (PlayerRacer.Tier < 4 && PlayerRacer.PlayableProfile != null)
            {
                int next = PlayerRacer.Tier + 1;
                var tierInfo = PlayerRacer.PlayableProfile.tiers[next - 1];
                cards.Add(new UpgradeCard
                {
                    id = $"evo_{next}",
                    isEvolution = true,
                    badge = "STAND EVOLUTION",
                    title = $"{tierInfo.standName} (Act {next})",
                    description = tierInfo.description,
                    nextTier = next,
                    speedDelta = tierInfo.speedBonus,
                    staminaDelta = tierInfo.staminaBonus
                });
            }

            cards.Add(new UpgradeCard
            {
                id = "corpse_legs",
                isCorpseRelic = true,
                badge = "SAINT'S CORPSE RELIC",
                title = "Saint's Corpse Blessing",
                description = "+2.0 m/s Top Gallop Speed & +0.15 Handling.",
                speedDelta = 2.0f,
                handlingDelta = 0.15f
            });

            cards.Add(new UpgradeCard
            {
                id = "mount_lungs",
                badge = "MOUNT UPGRADE",
                title = "Thoroughbred Iron Lungs",
                description = "+24 Max Stamina & instant 45% stamina recovery.",
                staminaDelta = 24f
            });

            IsPausedForDraft = true;
            OnDraftRequested?.Invoke(sourceTitle, cards);
        }

        public void ApplyDraftCard(UpgradeCard card)
        {
            if (card.isEvolution && card.nextTier > PlayerRacer.Tier)
            {
                PlayerRacer.Tier = card.nextTier;
                OnRaceEvent?.Invoke($"{PlayerRacer.DisplayName} evolved to {card.title}!");
            }

            PlayerRacer.TopSpeed += card.speedDelta;
            PlayerRacer.Handling += card.handlingDelta;
            if (card.staminaDelta > 0f)
            {
                PlayerRacer.MaxStamina += card.staminaDelta;
                PlayerRacer.Stamina = Mathf.Min(PlayerRacer.MaxStamina, PlayerRacer.Stamina + PlayerRacer.MaxStamina * 0.45f);
                PlayerRacer.Exhausted = false;
            }
            IsPausedForDraft = false;
        }

        private void UpdateChaseCamera(float dt)
        {
            if (chaseCamera == null || PlayerRacer == null) return;
            track.SamplePoint(PlayerRacer.S, PlayerRacer.Lateral, out Vector3 pos, out Vector3 fwd, out _, out _);
            Vector3 desiredPos = pos - fwd * 10.5f + Vector3.up * 4.8f;
            chaseCamera.transform.position = Vector3.Lerp(chaseCamera.transform.position, desiredPos, Mathf.Clamp01(dt * 10f));
            chaseCamera.transform.LookAt(pos + fwd * 14f + Vector3.up * 2.0f);
        }
    }
}
