using SteelBallRun.Data;
using SteelBallRun.Track;
using UnityEngine;

namespace SteelBallRun.Visuals
{
    /// <summary>
    /// Anatomically articulated 3D cel-shaded Horse + Rider rig with a true 4-beat gallop cycle
    /// (2-joint legs with knee/hock flexion, spine pitch, neck bob, flowing 3-segment tail,
    /// rider jockey lean, character headgear, Sandman bipedal sprinter, Diego Utahraptor morph,
    /// and biome-reactive hoof dust particles).
    /// </summary>
    public class SBRHorseRig : MonoBehaviour
    {
        private struct ArticulatedLeg
        {
            public Transform Hip;
            public Transform Knee;
            public float PhaseOffset;
            public bool IsFront;
        }

        private Transform _horseRoot;
        private Transform _spinePivot;
        private Transform _neckPivot;
        private Transform _headPivot;
        private Transform[] _tailSegments;
        private ArticulatedLeg[] _legs;

        private Transform _riderPivot;
        private Transform _riderLeftArm;
        private Transform _riderRightArm;
        private Transform _capePivot;

        private Transform _raptorRoot;
        private Transform _standSpirit;
        private Transform _standShoulders;
        private ParticleSystem _hoofDust;

        private bool _runsOnFoot;
        private float _gallopPhase;
        private float _actionSwingTimer;

        public void Build(
            bool runsOnFoot,
            RiderProfile profile,
            Color coatColor,
            Color primaryColor,
            Color secondaryColor,
            Color auraColor,
            bool showStandSpirit)
        {
            _runsOnFoot = runsOnFoot;

            var coatMat = SBRTrackSpline.CreateUrpMaterial(coatColor);
            var darkCoatMat = SBRTrackSpline.CreateUrpMaterial(coatColor * 0.62f);
            var hoofMat = SBRTrackSpline.CreateUrpMaterial(new Color(0.14f, 0.12f, 0.11f));
            var saddleMat = SBRTrackSpline.CreateUrpMaterial(new Color(0.32f, 0.18f, 0.10f));
            var riderMat = SBRTrackSpline.CreateUrpMaterial(primaryColor);
            var trimMat = SBRTrackSpline.CreateUrpMaterial(secondaryColor);
            var skinMat = SBRTrackSpline.CreateUrpMaterial(new Color(0.95f, 0.77f, 0.54f));
            var auraMat = SBRTrackSpline.CreateUrpMaterial(auraColor);

            _horseRoot = new GameObject("MountRig").transform;
            _horseRoot.SetParent(transform, false);

            if (runsOnFoot)
            {
                BuildSandmanRunnerRig(riderMat, trimMat, skinMat);
            }
            else
            {
                BuildArticulatedHorseAndRider(profile, coatMat, darkCoatMat, hoofMat, saddleMat, riderMat, trimMat, skinMat);
            }

            // Diego's Scary Monsters Utahraptor morph
            if (profile != null && profile.id == "diego")
            {
                BuildRaptorMorphRig();
            }

            // Floating Stand Spirit Avatar (scales up from Act 1 -> Act 4)
            if (showStandSpirit)
            {
                BuildStandSpirit(auraMat);
            }

            BuildHoofDustVfx();
        }

        private void BuildArticulatedHorseAndRider(
            RiderProfile profile,
            Material coatMat,
            Material darkCoatMat,
            Material hoofMat,
            Material saddleMat,
            Material riderMat,
            Material trimMat,
            Material skinMat)
        {
            // Spine pivot at horse center of mass (pitches dynamically during gallop)
            _spinePivot = new GameObject("SpinePivot").transform;
            _spinePivot.SetParent(_horseRoot, false);
            _spinePivot.localPosition = new Vector3(0f, 1.38f, 0f);

            // Sculpted barrel + chest + hindquarters
            CreatePrim("Chest", PrimitiveType.Capsule, _spinePivot, new Vector3(0f, 0.04f, 0.52f), Quaternion.Euler(90f, 0f, 0f), new Vector3(0.76f, 0.62f, 0.78f), coatMat);
            CreatePrim("Barrel", PrimitiveType.Capsule, _spinePivot, new Vector3(0f, 0.02f, 0f), Quaternion.Euler(90f, 0f, 0f), new Vector3(0.72f, 0.92f, 0.76f), coatMat);
            CreatePrim("Rump", PrimitiveType.Sphere, _spinePivot, new Vector3(0f, 0.06f, -0.68f), Quaternion.identity, new Vector3(0.78f, 0.78f, 0.88f), coatMat);

            // Saddle blanket + Western saddle + horn
            CreatePrim("SaddleBlanket", PrimitiveType.Cube, _spinePivot, new Vector3(0f, 0.36f, -0.05f), Quaternion.identity, new Vector3(0.78f, 0.08f, 0.78f), trimMat);
            CreatePrim("Saddle", PrimitiveType.Cube, _spinePivot, new Vector3(0f, 0.43f, -0.06f), Quaternion.identity, new Vector3(0.56f, 0.14f, 0.62f), saddleMat);
            CreatePrim("SaddleHorn", PrimitiveType.Cylinder, _spinePivot, new Vector3(0f, 0.54f, 0.16f), Quaternion.Euler(18f, 0f, 0f), new Vector3(0.10f, 0.10f, 0.10f), saddleMat);

            // Arched Neck + Mane + Tapered Head + Ears + Bridle
            _neckPivot = new GameObject("NeckPivot").transform;
            _neckPivot.SetParent(_spinePivot, false);
            _neckPivot.localPosition = new Vector3(0f, 0.22f, 0.78f);

            CreatePrim("NeckLower", PrimitiveType.Capsule, _neckPivot, new Vector3(0f, 0.34f, 0.22f), Quaternion.Euler(36f, 0f, 0f), new Vector3(0.38f, 0.56f, 0.44f), coatMat);
            CreatePrim("Mane", PrimitiveType.Cube, _neckPivot, new Vector3(0f, 0.44f, 0.06f), Quaternion.Euler(36f, 0f, 0f), new Vector3(0.11f, 0.72f, 0.22f), darkCoatMat);

            _headPivot = new GameObject("HeadPivot").transform;
            _headPivot.SetParent(_neckPivot, false);
            _headPivot.localPosition = new Vector3(0f, 0.72f, 0.46f);

            CreatePrim("Skull", PrimitiveType.Sphere, _headPivot, new Vector3(0f, 0.04f, 0.08f), Quaternion.identity, new Vector3(0.34f, 0.34f, 0.42f), coatMat);
            CreatePrim("Muzzle", PrimitiveType.Capsule, _headPivot, new Vector3(0f, -0.10f, 0.32f), Quaternion.Euler(108f, 0f, 0f), new Vector3(0.22f, 0.28f, 0.24f), darkCoatMat);
            CreatePrim("EarL", PrimitiveType.Cube, _headPivot, new Vector3(-0.11f, 0.24f, -0.02f), Quaternion.Euler(15f, 0f, 12f), new Vector3(0.07f, 0.20f, 0.09f), coatMat);
            CreatePrim("EarR", PrimitiveType.Cube, _headPivot, new Vector3(0.11f, 0.24f, -0.02f), Quaternion.Euler(15f, 0f, -12f), new Vector3(0.07f, 0.20f, 0.09f), coatMat);
            CreatePrim("Bridle", PrimitiveType.Cube, _headPivot, new Vector3(0f, -0.06f, 0.26f), Quaternion.Euler(18f, 0f, 0f), new Vector3(0.26f, 0.05f, 0.06f), saddleMat);

            // 3-Segment Flowing Tail
            _tailSegments = new Transform[3];
            Transform tailParent = _spinePivot;
            Vector3 tailPos = new Vector3(0f, 0.18f, -1.04f);
            for (int t = 0; t < 3; t++)
            {
                var seg = new GameObject($"Tail_{t}").transform;
                seg.SetParent(tailParent, false);
                seg.localPosition = tailPos;
                float width = 0.16f - t * 0.03f;
                CreatePrim("TailMesh", PrimitiveType.Capsule, seg, new Vector3(0f, -0.18f, -0.06f), Quaternion.Euler(-22f, 0f, 0f), new Vector3(width, 0.24f, width), darkCoatMat);
                _tailSegments[t] = seg;
                tailParent = seg;
                tailPos = new Vector3(0f, -0.32f, -0.10f);
            }

            // 4 Two-Joint Articulated Legs (True 4-beat gallop phase offsets!)
            // Beat order: Hind-L (0.0) -> Hind-R (0.75) -> Front-L (2.55) -> Front-R (3.35)
            _legs = new[]
            {
                BuildHorseLeg("FrontL", new Vector3(-0.27f, -0.16f, 0.68f), 2.55f, true, coatMat, darkCoatMat, hoofMat),
                BuildHorseLeg("FrontR", new Vector3(0.27f, -0.16f, 0.68f), 3.35f, true, coatMat, darkCoatMat, hoofMat),
                BuildHorseLeg("HindL",  new Vector3(-0.29f, -0.10f, -0.72f), 0.00f, false, coatMat, darkCoatMat, hoofMat),
                BuildHorseLeg("HindR",  new Vector3(0.29f, -0.10f, -0.72f), 0.75f, false, coatMat, darkCoatMat, hoofMat)
            };

            // Seated Jockey Rider
            _riderPivot = new GameObject("RiderPivot").transform;
            _riderPivot.SetParent(_spinePivot, false);
            _riderPivot.localPosition = new Vector3(0f, 0.50f, -0.06f);

            // Jockey legs gripping saddle
            CreatePrim("RiderLegL", PrimitiveType.Capsule, _riderPivot, new Vector3(-0.34f, -0.14f, 0.06f), Quaternion.Euler(28f, 0f, -10f), new Vector3(0.18f, 0.34f, 0.18f), darkCoatMat);
            CreatePrim("RiderLegR", PrimitiveType.Capsule, _riderPivot, new Vector3(0.34f, -0.14f, 0.06f), Quaternion.Euler(28f, 0f, 10f), new Vector3(0.18f, 0.34f, 0.18f), darkCoatMat);

            // Rider torso & head
            CreatePrim("Torso", PrimitiveType.Capsule, _riderPivot, new Vector3(0f, 0.36f, 0f), Quaternion.identity, new Vector3(0.46f, 0.44f, 0.34f), riderMat);
            CreatePrim("Head", PrimitiveType.Sphere, _riderPivot, new Vector3(0f, 0.90f, 0.02f), Quaternion.identity, new Vector3(0.34f, 0.36f, 0.34f), skinMat);

            // Articulated Rider Arms (hold reins / cast Stands)
            _riderLeftArm = new GameObject("ArmL").transform;
            _riderLeftArm.SetParent(_riderPivot, false);
            _riderLeftArm.localPosition = new Vector3(-0.28f, 0.60f, 0.04f);
            CreatePrim("ArmMeshL", PrimitiveType.Capsule, _riderLeftArm, new Vector3(0f, -0.16f, 0.18f), Quaternion.Euler(55f, 0f, 0f), new Vector3(0.14f, 0.28f, 0.14f), riderMat);

            _riderRightArm = new GameObject("ArmR").transform;
            _riderRightArm.SetParent(_riderPivot, false);
            _riderRightArm.localPosition = new Vector3(0.28f, 0.60f, 0.04f);
            CreatePrim("ArmMeshR", PrimitiveType.Capsule, _riderRightArm, new Vector3(0f, -0.16f, 0.18f), Quaternion.Euler(55f, 0f, 0f), new Vector3(0.14f, 0.28f, 0.14f), riderMat);

            AddRiderHeadgearAndCape(profile, riderMat, trimMat);
        }

        private ArticulatedLeg BuildHorseLeg(
            string legName,
            Vector3 hipLocalPos,
            float phaseOffset,
            bool isFront,
            Material upperMat,
            Material lowerMat,
            Material hoofMat)
        {
            var hip = new GameObject($"Leg_{legName}_Hip").transform;
            hip.SetParent(_spinePivot, false);
            hip.localPosition = hipLocalPos;

            float upperThick = isFront ? 0.20f : 0.25f;
            CreatePrim("UpperLeg", PrimitiveType.Capsule, hip, new Vector3(0f, -0.28f, 0f), Quaternion.identity, new Vector3(upperThick, 0.34f, upperThick), upperMat);

            var knee = new GameObject($"Leg_{legName}_Knee").transform;
            knee.SetParent(hip, false);
            knee.localPosition = new Vector3(0f, -0.56f, 0f);

            CreatePrim("LowerLeg", PrimitiveType.Capsule, knee, new Vector3(0f, -0.28f, 0f), Quaternion.identity, new Vector3(0.14f, 0.32f, 0.14f), lowerMat);
            CreatePrim("Hoof", PrimitiveType.Cylinder, knee, new Vector3(0f, -0.58f, 0.03f), Quaternion.identity, new Vector3(0.17f, 0.08f, 0.19f), hoofMat);

            return new ArticulatedLeg
            {
                Hip = hip,
                Knee = knee,
                PhaseOffset = phaseOffset,
                IsFront = isFront
            };
        }

        private void AddRiderHeadgearAndCape(RiderProfile profile, Material primaryMat, Material trimMat)
        {
            string id = profile != null ? profile.id : "";
            if (id == "johnny")
            {
                CreatePrim("Beanie", PrimitiveType.Sphere, _riderPivot, new Vector3(0f, 1.00f, 0.01f), Quaternion.identity, new Vector3(0.38f, 0.28f, 0.38f), primaryMat);
                CreatePrim("StarCrest", PrimitiveType.Cube, _riderPivot, new Vector3(0f, 1.03f, 0.19f), Quaternion.Euler(0f, 0f, 45f), new Vector3(0.12f, 0.12f, 0.06f), trimMat);
            }
            else if (id == "gyro" || id == "mountaintim")
            {
                CreatePrim("HatBrim", PrimitiveType.Cylinder, _riderPivot, new Vector3(0f, 1.05f, 0.01f), Quaternion.identity, new Vector3(0.76f, 0.04f, 0.76f), primaryMat);
                CreatePrim("HatCrown", PrimitiveType.Cylinder, _riderPivot, new Vector3(0f, 1.18f, 0.01f), Quaternion.identity, new Vector3(0.38f, 0.14f, 0.38f), primaryMat);
                if (id == "gyro")
                {
                    _capePivot = new GameObject("CapePivot").transform;
                    _capePivot.SetParent(_riderPivot, false);
                    _capePivot.localPosition = new Vector3(0f, 0.68f, -0.18f);
                    CreatePrim("GyroCape", PrimitiveType.Cube, _capePivot, new Vector3(0f, -0.35f, -0.06f), Quaternion.Euler(18f, 0f, 0f), new Vector3(0.68f, 0.74f, 0.06f), trimMat);
                }
            }
            else if (id == "diego")
            {
                CreatePrim("JockeyHelmet", PrimitiveType.Sphere, _riderPivot, new Vector3(0f, 1.00f, 0.01f), Quaternion.identity, new Vector3(0.38f, 0.26f, 0.38f), primaryMat);
                CreatePrim("Visor", PrimitiveType.Cube, _riderPivot, new Vector3(0f, 0.98f, 0.20f), Quaternion.identity, new Vector3(0.32f, 0.05f, 0.18f), trimMat);
            }
            else if (id == "valentine")
            {
                CreatePrim("Curls", PrimitiveType.Cylinder, _riderPivot, new Vector3(0f, 1.04f, -0.02f), Quaternion.Euler(90f, 0f, 0f), new Vector3(0.46f, 0.16f, 0.46f), trimMat);
                _capePivot = new GameObject("CoatTailPivot").transform;
                _capePivot.SetParent(_riderPivot, false);
                _capePivot.localPosition = new Vector3(0f, 0.45f, -0.18f);
                CreatePrim("CoatTail", PrimitiveType.Cube, _capePivot, new Vector3(0f, -0.28f, -0.06f), Quaternion.Euler(16f, 0f, 0f), new Vector3(0.56f, 0.62f, 0.07f), primaryMat);
            }
            else
            {
                // Classic 1890 Western hat for all other riders
                CreatePrim("WesternBrim", PrimitiveType.Cylinder, _riderPivot, new Vector3(0f, 1.05f, 0.01f), Quaternion.identity, new Vector3(0.68f, 0.04f, 0.68f), trimMat);
                CreatePrim("WesternCrown", PrimitiveType.Cylinder, _riderPivot, new Vector3(0f, 1.15f, 0.01f), Quaternion.identity, new Vector3(0.34f, 0.12f, 0.34f), primaryMat);
            }
        }

        private void BuildSandmanRunnerRig(Material riderMat, Material trimMat, Material skinMat)
        {
            _spinePivot = new GameObject("RunnerPivot").transform;
            _spinePivot.SetParent(_horseRoot, false);
            _spinePivot.localPosition = new Vector3(0f, 1.08f, 0f);

            CreatePrim("Torso", PrimitiveType.Capsule, _spinePivot, new Vector3(0f, 0.38f, 0f), Quaternion.identity, new Vector3(0.46f, 0.46f, 0.32f), riderMat);
            CreatePrim("Head", PrimitiveType.Sphere, _spinePivot, new Vector3(0f, 0.94f, 0.04f), Quaternion.identity, new Vector3(0.34f, 0.36f, 0.34f), skinMat);
            CreatePrim("Headband", PrimitiveType.Cylinder, _spinePivot, new Vector3(0f, 1.02f, 0.04f), Quaternion.identity, new Vector3(0.37f, 0.06f, 0.37f), trimMat);
            CreatePrim("Feather", PrimitiveType.Cube, _spinePivot, new Vector3(-0.18f, 1.18f, -0.06f), Quaternion.Euler(-12f, 0f, 22f), new Vector3(0.06f, 0.34f, 0.10f), trimMat);

            _legs = new[]
            {
                BuildHorseLeg("RunL", new Vector3(-0.16f, -0.02f, 0f), 0f, false, skinMat, riderMat, trimMat),
                BuildHorseLeg("RunR", new Vector3(0.16f, -0.02f, 0f), Mathf.PI, false, skinMat, riderMat, trimMat)
            };
        }

        private void BuildRaptorMorphRig()
        {
            var dinoMat = SBRTrackSpline.CreateUrpMaterial(new Color(0.09f, 0.76f, 0.72f));
            _raptorRoot = new GameObject("ScaryMonstersRaptor").transform;
            _raptorRoot.SetParent(transform, false);
            CreatePrim("DinoBody", PrimitiveType.Capsule, _raptorRoot, new Vector3(0f, 1.45f, 0f), Quaternion.Euler(90f, 0f, 0f), new Vector3(0.75f, 1.0f, 0.78f), dinoMat);
            CreatePrim("DinoTail", PrimitiveType.Capsule, _raptorRoot, new Vector3(0f, 1.50f, -1.55f), Quaternion.Euler(95f, 0f, 0f), new Vector3(0.28f, 1.05f, 0.28f), dinoMat);
            CreatePrim("DinoHead", PrimitiveType.Cube, _raptorRoot, new Vector3(0f, 2.02f, 1.25f), Quaternion.identity, new Vector3(0.46f, 0.44f, 0.92f), dinoMat);
            _raptorRoot.gameObject.SetActive(false);
        }

        private void BuildStandSpirit(Material auraMat)
        {
            _standSpirit = new GameObject("StandSpirit").transform;
            _standSpirit.SetParent(transform, false);
            _standSpirit.localPosition = new Vector3(1.15f, 2.55f, -0.25f);
            CreatePrim("Core", PrimitiveType.Sphere, _standSpirit, Vector3.zero, Quaternion.identity, Vector3.one * 0.52f, auraMat);
            _standShoulders = CreatePrim("Shoulders", PrimitiveType.Cube, _standSpirit, new Vector3(0f, 0.22f, 0f), Quaternion.identity, new Vector3(0.95f, 0.48f, 0.36f), auraMat);
            _standShoulders.gameObject.SetActive(false);
        }

        private void BuildHoofDustVfx()
        {
            var vfxGo = new GameObject("HoofDustVFX");
            vfxGo.transform.SetParent(transform, false);
            vfxGo.transform.localPosition = new Vector3(0f, 0.12f, -0.85f);

            _hoofDust = vfxGo.AddComponent<ParticleSystem>();
            var main = _hoofDust.main;
            main.startLifetime = new ParticleSystem.MinMaxCurve(0.35f, 0.65f);
            main.startSpeed = new ParticleSystem.MinMaxCurve(1.2f, 3.2f);
            main.startSize = new ParticleSystem.MinMaxCurve(0.28f, 0.68f);
            main.startColor = new Color(0.88f, 0.78f, 0.58f, 0.65f);
            main.simulationSpace = ParticleSystemSimulationSpace.World;
            main.maxParticles = 36;

            var emission = _hoofDust.emission;
            emission.rateOverTime = 0f;

            var shape = _hoofDust.shape;
            shape.shapeType = ParticleSystemShapeType.Box;
            shape.scale = new Vector3(0.85f, 0.15f, 1.4f);

            var renderer = vfxGo.GetComponent<ParticleSystemRenderer>();
            renderer.sharedMaterial = SBRTrackSpline.CreateUrpMaterial(new Color(0.90f, 0.80f, 0.62f));
        }

        public void TriggerCastPose()
        {
            _actionSwingTimer = 0.55f;
        }

        public void SetDustColor(Color biomeColor)
        {
            if (_hoofDust == null) return;
            var main = _hoofDust.main;
            main.startColor = new Color(biomeColor.r, biomeColor.g, biomeColor.b, 0.7f);
        }

        public void Animate(float dt, float speed, float lateralVel, int standTier, bool isRaptor)
        {
            if (_raptorRoot != null)
            {
                _raptorRoot.gameObject.SetActive(isRaptor);
                _horseRoot.gameObject.SetActive(!isRaptor);
            }

            float speedNorm = Mathf.Clamp01(speed / 34f);
            _gallopPhase += Mathf.Lerp(3.2f, 15.5f, speedNorm) * dt;
            if (_actionSwingTimer > 0f) _actionSwingTimer = Mathf.Max(0f, _actionSwingTimer - dt);

            if (_spinePivot != null)
            {
                if (_runsOnFoot)
                {
                    _spinePivot.localPosition = new Vector3(0f, 1.08f + Mathf.Abs(Mathf.Sin(_gallopPhase)) * 0.16f * speedNorm, 0f);
                    _spinePivot.localRotation = Quaternion.Euler(14f * speedNorm, 0f, -lateralVel * 1.1f);
                }
                else
                {
                    // Suspension bounce & realistic spine rocking pitch during 4-beat gallop
                    float bounce = Mathf.Sin(_gallopPhase) * 0.13f * speedNorm;
                    float pitch = Mathf.Cos(_gallopPhase) * 7.5f * speedNorm;
                    _spinePivot.localPosition = new Vector3(0f, 1.38f + bounce, 0f);
                    _spinePivot.localRotation = Quaternion.Euler(pitch, 0f, -lateralVel * 0.65f);
                }
            }

            // Neck & head counterweight nod
            if (_neckPivot != null)
            {
                float neckNod = Mathf.Sin(_gallopPhase - 0.6f) * 11f * speedNorm;
                _neckPivot.localRotation = Quaternion.Euler(neckNod, Mathf.Clamp(lateralVel * 1.4f, -18f, 18f), 0f);
            }
            if (_headPivot != null)
            {
                _headPivot.localRotation = Quaternion.Euler(-Mathf.Sin(_gallopPhase - 0.9f) * 8f * speedNorm, 0f, 0f);
            }

            // 2-Joint Articulated Legs
            if (_legs != null)
            {
                for (int i = 0; i < _legs.Length; i++)
                {
                    var leg = _legs[i];
                    float p = _gallopPhase + leg.PhaseOffset;
                    float hipAngle = Mathf.Sin(p) * (leg.IsFront ? 44f : 48f) * speedNorm;
                    // Front knees bend backward (+X), hind hocks flex forward (-X) during lift phase
                    float lift = Mathf.Max(0f, Mathf.Cos(p));
                    float kneeAngle = leg.IsFront ? (lift * 58f * speedNorm) : (-lift * 42f * speedNorm);

                    leg.Hip.localRotation = Quaternion.Euler(hipAngle, 0f, 0f);
                    leg.Knee.localRotation = Quaternion.Euler(kneeAngle, 0f, 0f);
                }
            }

            // Flowing Tail wave
            if (_tailSegments != null)
            {
                for (int t = 0; t < _tailSegments.Length; t++)
                {
                    float lift = 28f * speedNorm + Mathf.Sin(_gallopPhase * 1.4f - t * 0.8f) * 14f;
                    float sway = Mathf.Cos(_gallopPhase * 0.8f - t * 0.6f) * 10f - lateralVel * 1.2f;
                    _tailSegments[t].localRotation = Quaternion.Euler(-lift, sway, 0f);
                }
            }

            // Jockey forward crouch + Stand cast arm raise + cape flutter
            if (_riderPivot != null)
            {
                float jockeyCrouch = 12f + 16f * speedNorm - Mathf.Cos(_gallopPhase) * 5f * speedNorm;
                _riderPivot.localRotation = Quaternion.Euler(jockeyCrouch, 0f, -lateralVel * 0.5f);
            }
            if (_riderRightArm != null)
            {
                float castLift = _actionSwingTimer > 0f ? -75f : 0f;
                _riderRightArm.localRotation = Quaternion.Euler(castLift, 0f, 0f);
            }
            if (_capePivot != null)
            {
                float flutter = 26f * speedNorm + Mathf.Sin(Time.time * 16f) * 12f * speedNorm;
                _capePivot.localRotation = Quaternion.Euler(flutter, 0f, -lateralVel * 1.5f);
            }

            // Stand Spirit Act 1 -> Act 4 evolution growth
            if (_standSpirit != null)
            {
                float scale = 0.45f + standTier * 0.28f;
                _standSpirit.localScale = Vector3.one * scale;
                _standSpirit.localPosition = new Vector3(1.2f, 2.5f + Mathf.Sin(Time.time * 3.8f) * 0.22f, -0.25f);
                _standSpirit.Rotate(Vector3.up, 75f * dt, Space.Self);
                if (_standShoulders != null) _standShoulders.gameObject.SetActive(standTier >= 3);
            }

            // Hoof Dust VFX emission scaled to speed
            if (_hoofDust != null)
            {
                var emission = _hoofDust.emission;
                emission.rateOverTime = speed > 14f ? Mathf.Lerp(6f, 28f, speedNorm) : 0f;
            }
        }

        private static Transform CreatePrim(
            string name,
            PrimitiveType type,
            Transform parent,
            Vector3 localPos,
            Quaternion localRot,
            Vector3 localScale,
            Material mat)
        {
            var go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localRotation = localRot;
            go.transform.localScale = localScale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            Destroy(go.GetComponent<Collider>());
            return go.transform;
        }
    }
}
