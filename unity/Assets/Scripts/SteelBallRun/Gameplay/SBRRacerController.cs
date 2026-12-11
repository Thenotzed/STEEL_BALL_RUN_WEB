using SteelBallRun.Data;
using SteelBallRun.Track;
using SteelBallRun.Visuals;
using UnityEngine;

namespace SteelBallRun.Gameplay
{
    public class SBRRacerController : MonoBehaviour
    {
        [Header("Drop-In 3D Horse / Character Rig Hooks")]
        public Animator mountAnimator;
        public SBRHorseRig proceduralRig;

        public int Index { get; private set; }
        public string RacerId { get; private set; }
        public string DisplayName { get; private set; }
        public string MountName { get; private set; }
        public bool IsPlayer { get; private set; }
        public bool RunsOnFoot { get; private set; }
        public RiderProfile PlayableProfile { get; private set; }

        // Live Race Kinematics
        public float S;
        public float Lateral;
        public float Speed;
        public float LateralVel;
        public float Stamina;
        public float MaxStamina;
        public bool Exhausted;
        public bool Drafting;
        public int Rank;
        public bool Finished;
        public float FinishTime;

        // Stand Progression
        public int Tier = 1;
        public float AwakeningXp;
        public float NextAwakeningXp = 100f;
        public float PrimaryCooldown;
        public float UltimateCooldown;
        public float TopSpeed;
        public float Handling;

        // Status Timers
        public float BoostTimer;
        public float BoostStrength;
        public float SlowTimer;
        public float InvulnTimer;
        public float RaptorTimer;

        private float _aiTargetLateral;
        private float _aiDecisionTimer;

        public void Initialize(
            int index,
            string id,
            string displayName,
            string mountName,
            bool isPlayer,
            RiderProfile profile,
            Color coat,
            Color primary,
            Color secondary,
            Color aura,
            float startS,
            float startLat,
            GameObject customHorsePrefab = null)
        {
            Index = index;
            RacerId = id;
            DisplayName = displayName;
            MountName = mountName;
            IsPlayer = isPlayer;
            PlayableProfile = profile;
            RunsOnFoot = profile != null && profile.runsOnFoot;

            TopSpeed = profile != null ? profile.baseTopSpeed : Random.Range(29.5f, 32.2f);
            MaxStamina = profile != null ? profile.baseStamina : Random.Range(100f, 118f);
            Handling = profile != null ? profile.baseHandling : 1.0f;
            Stamina = MaxStamina;

            S = startS;
            Lateral = startLat;
            Speed = 12f;
            _aiTargetLateral = startLat;
            _aiDecisionTimer = 0.35f + (index % 6) * 0.15f;
            Rank = index + 1;

            if (customHorsePrefab != null && !RunsOnFoot)
            {
                var inst = Instantiate(customHorsePrefab, transform);
                inst.transform.localPosition = Vector3.zero;
                inst.transform.localRotation = Quaternion.identity;
                mountAnimator = inst.GetComponentInChildren<Animator>();
            }
            else
            {
                proceduralRig = gameObject.AddComponent<SBRHorseRig>();
                proceduralRig.Build(RunsOnFoot, profile, coat, primary, secondary, aura, isPlayer || profile != null);
            }
        }

        public void NotifyCastAbility()
        {
            if (proceduralRig != null) proceduralRig.TriggerCastPose();
            if (mountAnimator != null) mountAnimator.SetTrigger("CastStand");
        }

        public void SetBiomeDustColor(Color roadColor)
        {
            if (proceduralRig != null) proceduralRig.SetDustColor(roadColor);
        }

        public void StepSimulation(float dt, SBRTrackSpline track, float steer, bool spur, bool rein, bool timeStoppedForOthers, float playerS)
        {
            if (Finished) return;

            PrimaryCooldown = Mathf.Max(0f, PrimaryCooldown - dt);
            UltimateCooldown = Mathf.Max(0f, UltimateCooldown - dt);
            BoostTimer = Mathf.Max(0f, BoostTimer - dt);
            SlowTimer = Mathf.Max(0f, SlowTimer - dt);
            InvulnTimer = Mathf.Max(0f, InvulnTimer - dt);
            RaptorTimer = Mathf.Max(0f, RaptorTimer - dt);

            if (timeStoppedForOthers)
            {
                Speed *= 0.85f;
                return;
            }

            if (!IsPlayer)
            {
                ComputeAiSteering(dt, track, out steer, out spur);
            }

            // Stamina
            if (spur && !Exhausted)
            {
                float drain = Drafting ? 7.5f : 15f;
                Stamina -= drain * dt;
                if (Stamina <= 0f)
                {
                    Stamina = 0f;
                    Exhausted = true;
                }
            }
            else
            {
                Stamina = Mathf.Min(MaxStamina, Stamina + (rein ? 22f : Drafting ? 15f : 10.5f) * dt);
                if (Exhausted && Stamina >= MaxStamina * 0.28f) Exhausted = false;
            }

            float targetSpeed = TopSpeed * (track.ActiveStage != null ? track.ActiveStage.surfaceDrag : 1f);
            if (Exhausted) targetSpeed *= 0.72f;
            else if (spur) targetSpeed *= 1.24f;
            else if (rein) targetSpeed *= 0.76f;

            if (Drafting)
            {
                targetSpeed *= 1.10f;
                AwakeningXp += 9f * dt;
            }
            if (BoostTimer > 0f) targetSpeed *= (1f + BoostStrength);
            if (SlowTimer > 0f) targetSpeed *= 0.65f;

            if (!IsPlayer)
            {
                float gap = S - playerS;
                if (gap > 140f) targetSpeed *= 0.94f;
                else if (gap < -160f) targetSpeed *= 1.06f;
            }

            Speed = Mathf.MoveTowards(Speed, targetSpeed, 18f * dt);
            float targetLatVel = steer * 13.5f * Handling;
            LateralVel = Mathf.Lerp(LateralVel, targetLatVel, Mathf.Clamp01(dt * 9f));
            Lateral += LateralVel * dt;

            track.SamplePoint(S, Lateral, out _, out _, out _, out float hw);
            Lateral = Mathf.Clamp(Lateral, -hw + 1.4f, hw - 1.4f);

            S += Speed * dt;
            if (IsPlayer) AwakeningXp += (Speed * 0.14f + 2f) * dt;

            UpdateVisualTransform(dt, track);
        }

        private void ComputeAiSteering(float dt, SBRTrackSpline track, out float steer, out bool spur)
        {
            _aiDecisionTimer -= dt;
            if (_aiDecisionTimer <= 0f)
            {
                _aiDecisionTimer = Random.Range(0.35f, 0.8f);
                float hw = track.ActiveStage != null ? track.ActiveStage.halfWidth : 20f;
                _aiTargetLateral = Mathf.Clamp(_aiTargetLateral + Random.Range(-5f, 5f), -hw + 2.5f, hw - 2.5f);

                for (int i = 0; i < track.Features.Count; i++)
                {
                    var f = track.Features[i];
                    if (f.Kind == TrackFeatureKind.Hazard && f.S > S + 3f && f.S < S + 30f && Mathf.Abs(f.Lateral - Lateral) < 3.4f)
                    {
                        _aiTargetLateral = Lateral + (Lateral > 0f ? -5f : 5f);
                        break;
                    }
                }
            }

            steer = Mathf.Clamp((_aiTargetLateral - Lateral) * 0.45f, -1f, 1f);
            spur = !Exhausted && (Drafting || Stamina > MaxStamina * 0.55f);
        }

        public void UpdateVisualTransform(float dt, SBRTrackSpline track)
        {
            track.SamplePoint(S, Lateral, out Vector3 worldPos, out Vector3 fwd, out _, out _);
            transform.position = worldPos;
            transform.rotation = Quaternion.LookRotation(fwd, Vector3.up) * Quaternion.Euler(0f, 0f, -LateralVel * 0.7f);

            if (mountAnimator != null)
            {
                mountAnimator.SetFloat("Speed", Speed);
                mountAnimator.SetBool("IsGalloping", Speed > 18f);
                mountAnimator.SetFloat("Turn", LateralVel * 0.1f);
            }
            else if (proceduralRig != null)
            {
                proceduralRig.Animate(dt, Speed, LateralVel, Tier, RaptorTimer > 0f);
            }
        }
    }
}
