using System.Collections.Generic;
using SteelBallRun.Data;
using Unity.Mathematics;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Splines;

namespace SteelBallRun.Track
{
    public enum TrackFeatureKind
    {
        DevilsPalm,
        CorpseShrine,
        BoostRibbon,
        Hazard
    }

    public class TrackFeatureNode
    {
        public TrackFeatureKind Kind;
        public float S;
        public float Lateral;
        public float Radius;
        public bool ConsumedByPlayer;
        public GameObject Visual;
    }

    [RequireComponent(typeof(SplineContainer))]
    public class SBRTrackSpline : MonoBehaviour
    {
        public float TotalLength { get; private set; } = 1400f;
        public StageInfo ActiveStage { get; private set; }
        public List<TrackFeatureNode> Features { get; } = new List<TrackFeatureNode>();

        private SplineContainer _splineContainer;
        private GameObject _generatedRoot;

        public void BuildStage(int stageIndex, bool marathonMode)
        {
            if (_splineContainer == null)
            {
                _splineContainer = GetComponent<SplineContainer>();
            }
            if (_generatedRoot != null)
            {
                Destroy(_generatedRoot);
            }

            ActiveStage = SBRCatalog.Stages[Mathf.Clamp(stageIndex, 0, SBRCatalog.Stages.Length - 1)];
            TotalLength = marathonMode ? 4800f : ActiveStage.simLengthMeters;

            _generatedRoot = new GameObject("GeneratedTrackVisuals");
            _generatedRoot.transform.SetParent(transform, false);
            Features.Clear();

            BuildSplineKnots(stageIndex, marathonMode);
            BuildRoadMesh();
            SpawnFeatures(stageIndex, marathonMode);
        }

        private void BuildSplineKnots(int stageIndex, bool marathonMode)
        {
            var spline = _splineContainer.Spline;
            spline.Clear();

            var rng = new System.Random(marathonMode ? 189007 : 189000 + stageIndex * 73);
            int knotCount = marathonMode ? 48 : 22;
            float step = TotalLength / (knotCount - 1);

            float x = 0f, y = 0f, z = 0f, heading = 0f;
            for (int i = 0; i < knotCount; i++)
            {
                spline.Add(new BezierKnot(new float3(x, y, z)), TangentMode.AutoSmooth);
                float turn = (i < 2 || i > knotCount - 3) ? 0f : (Mathf.Sin(i * 0.65f + stageIndex) * 0.25f + ((float)rng.NextDouble() - 0.5f) * 0.22f);
                heading = Mathf.Clamp(heading * 0.65f + turn, -0.75f, 0.75f);
                float grade = (i < 2 || i > knotCount - 3) ? 0f : Mathf.Sin(i * 0.7f) * 2.5f;

                x += Mathf.Sin(heading) * step;
                z += Mathf.Cos(heading) * step;
                y = Mathf.Clamp(y * 0.75f + grade, -2f, 22f);
            }
            TotalLength = Mathf.Max(400f, spline.GetLength());
        }

        public void SamplePoint(float distance, float lateral, out Vector3 worldPos, out Vector3 forward, out Vector3 right, out float halfWidth)
        {
            float t = Mathf.Clamp01(distance / Mathf.Max(1f, TotalLength));
            _splineContainer.Spline.Evaluate(t, out float3 pos, out float3 tan, out float3 up);

            forward = Vector3.Normalize((Vector3)tan);
            if (forward.sqrMagnitude < 0.001f) forward = Vector3.forward;
            right = Vector3.Cross(Vector3.up, forward).normalized;
            worldPos = (Vector3)pos + right * lateral;
            halfWidth = ActiveStage != null ? ActiveStage.halfWidth : 20f;
        }

        private void BuildRoadMesh()
        {
            int rows = 180;
            int cols = 4; // leftBank, leftRoad, rightRoad, rightBank
            var verts = new Vector3[rows * cols];
            var colors = new Color[rows * cols];
            var tris = new List<int>((rows - 1) * (cols - 1) * 6);

            float hw = ActiveStage.halfWidth;
            float[] offsets = { -hw - 18f, -hw, hw, hw + 18f };
            float[] yOffsets = { 4.2f, 0f, 0f, 4.2f };

            for (int r = 0; r < rows; r++)
            {
                float s = (r / (float)(rows - 1)) * TotalLength;
                SamplePoint(s, 0f, out Vector3 center, out _, out Vector3 right, out _);

                for (int c = 0; c < cols; c++)
                {
                    int idx = r * cols + c;
                    verts[idx] = center + right * offsets[c] + Vector3.up * yOffsets[c];
                    colors[idx] = (c == 1 || c == 2) ? ActiveStage.roadColor : ActiveStage.shoulderColor;
                }

                if (r < rows - 1)
                {
                    for (int c = 0; c < cols - 1; c++)
                    {
                        int a = r * cols + c;
                        int b = a + 1;
                        int d = (r + 1) * cols + c;
                        int e = d + 1;
                        // Upward-facing winding (+Y normal)
                        tris.Add(a); tris.Add(d); tris.Add(b);
                        tris.Add(b); tris.Add(d); tris.Add(e);
                    }
                }
            }

            var mesh = new Mesh { name = "SBR_TrackRibbon" };
            mesh.vertices = verts;
            mesh.colors = colors;
            mesh.triangles = tris.ToArray();
            mesh.RecalculateNormals();

            var roadObj = new GameObject("TrackRibbon");
            roadObj.transform.SetParent(_generatedRoot.transform, false);
            var mf = roadObj.AddComponent<MeshFilter>();
            mf.sharedMesh = mesh;
            var mr = roadObj.AddComponent<MeshRenderer>();
            mr.sharedMaterial = CreateUrpMaterial(ActiveStage.roadColor);
        }

        private void SpawnFeatures(int stageIndex, bool marathonMode)
        {
            var rng = new System.Random(7700 + stageIndex * 31);
            int shrineCount = marathonMode ? 10 : 4;
            int palmCount = marathonMode ? 6 : 2;
            int hazardCount = marathonMode ? 48 : 20;

            var shrineMat = CreateUrpMaterial(new Color(1f, 0.85f, 0.25f));
            var palmMat = CreateUrpMaterial(new Color(0.88f, 0.12f, 0.52f));
            var hazardMat = CreateUrpMaterial(new Color(0.38f, 0.28f, 0.22f));

            for (int i = 0; i < palmCount; i++)
            {
                float s = Mathf.Lerp(180f, TotalLength - 180f, (i + 0.5f) / palmCount);
                float lat = ((float)rng.NextDouble() - 0.5f) * ActiveStage.halfWidth * 1.1f;
                SpawnFeatureNode(TrackFeatureKind.DevilsPalm, s, lat, 5.2f, PrimitiveType.Cylinder, new Vector3(8.5f, 0.15f, 8.5f), palmMat);
            }

            for (int i = 0; i < shrineCount; i++)
            {
                float s = Mathf.Lerp(140f, TotalLength - 140f, (i + 0.35f) / shrineCount);
                float lat = ((float)rng.NextDouble() - 0.5f) * ActiveStage.halfWidth * 1.3f;
                SpawnFeatureNode(TrackFeatureKind.CorpseShrine, s, lat, 3.2f, PrimitiveType.Cube, new Vector3(1.8f, 3.2f, 1.8f), shrineMat);
            }

            for (int i = 0; i < hazardCount; i++)
            {
                float s = Mathf.Lerp(120f, TotalLength - 120f, (i + (float)rng.NextDouble() * 0.7f) / hazardCount);
                float lat = ((float)rng.NextDouble() - 0.5f) * ActiveStage.halfWidth * 1.55f;
                SpawnFeatureNode(TrackFeatureKind.Hazard, s, lat, 2.2f, PrimitiveType.Sphere, new Vector3(2.8f, 2.2f, 2.8f), hazardMat);
            }

            // Finish Arch
            SamplePoint(TotalLength - 6f, 0f, out Vector3 finishPos, out Vector3 fwd, out _, out float hw);
            var arch = GameObject.CreatePrimitive(PrimitiveType.Cube);
            arch.name = "FinishArch";
            arch.transform.SetParent(_generatedRoot.transform, false);
            arch.transform.position = finishPos + Vector3.up * 9f;
            arch.transform.rotation = Quaternion.LookRotation(fwd, Vector3.up);
            arch.transform.localScale = new Vector3(hw * 2f, 2.2f, 1.4f);
            arch.GetComponent<Renderer>().sharedMaterial = palmMat;
            Destroy(arch.GetComponent<Collider>());
        }

        private void SpawnFeatureNode(TrackFeatureKind kind, float s, float lateral, float radius, PrimitiveType prim, Vector3 scale, Material mat)
        {
            SamplePoint(s, lateral, out Vector3 pos, out Vector3 fwd, out _, out _);
            var go = GameObject.CreatePrimitive(prim);
            go.name = $"{kind}_{Mathf.RoundToInt(s)}";
            go.transform.SetParent(_generatedRoot.transform, false);
            go.transform.position = pos + Vector3.up * (scale.y * 0.5f);
            go.transform.rotation = Quaternion.LookRotation(fwd, Vector3.up);
            go.transform.localScale = scale;
            go.GetComponent<Renderer>().sharedMaterial = mat;
            Destroy(go.GetComponent<Collider>());

            Features.Add(new TrackFeatureNode
            {
                Kind = kind,
                S = s,
                Lateral = lateral,
                Radius = radius,
                Visual = go
            });
        }

        public static Material CreateUrpMaterial(Color color)
        {
            var toonShader = Shader.Find("SBR/ToonLit");
            if (toonShader != null)
            {
                var toonMat = new Material(toonShader);
                toonMat.SetColor("_BaseColor", color);
                toonMat.enableInstancing = true;
                return toonMat;
            }

            var baseMat = GraphicsSettings.currentRenderPipeline != null
                ? GraphicsSettings.currentRenderPipeline.defaultMaterial
                : null;
            var mat = baseMat != null ? new Material(baseMat) : new Material(Shader.Find("Universal Render Pipeline/Lit"));
            mat.color = color;
            mat.enableInstancing = true;
            return mat;
        }
    }
}
