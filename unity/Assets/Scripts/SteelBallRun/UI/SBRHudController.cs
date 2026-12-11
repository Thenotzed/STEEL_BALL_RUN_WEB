using System.Collections.Generic;
using SteelBallRun.Data;
using SteelBallRun.Gameplay;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.InputSystem;
using UnityEngine.InputSystem.UI;
using UnityEngine.UI;

namespace SteelBallRun.UI
{
    /// <summary>
    /// Modern uGUI Canvas HUD, 8-Rider Character Selector, Mid-Race Stand Evolution Draft Modal, and Stage Results.
    /// </summary>
    public class SBRHudController : MonoBehaviour
    {
        public SBRRaceManager raceManager;

        private Canvas _canvas;
        private Font _font;

        private GameObject _titlePanel;
        private GameObject _hudPanel;
        private GameObject _draftPanel;
        private GameObject _resultsPanel;

        private Text _rankText;
        private Text _stageText;
        private Text _speedText;
        private Text _standText;
        private Text _staminaText;
        private Text _feedText;
        private Text _draftHeaderText;
        private Text _resultsText;
        private Transform _draftCardsRoot;

        private string _selectedCharId = "johnny";
        private bool _marathonMode;
        private List<UpgradeCard> _activeCards;

        private void Start()
        {
            if (raceManager == null) raceManager = FindAnyObjectByType<SBRRaceManager>();
            _font = Resources.GetBuiltinResource<Font>("LegacyRuntime.ttf");

            EnsureEventSystem();
            BuildCanvas();

            raceManager.OnDraftRequested += HandleDraftRequested;
            raceManager.OnRaceEvent += HandleRaceEvent;
            raceManager.OnPlayerFinished += HandlePlayerFinished;
        }

        private void EnsureEventSystem()
        {
            if (FindAnyObjectByType<EventSystem>() != null) return;
            var es = new GameObject("EventSystem");
            es.AddComponent<EventSystem>();
            es.AddComponent<InputSystemUIInputModule>();
        }

        private void BuildCanvas()
        {
            var go = new GameObject("SBR_Canvas");
            _canvas = go.AddComponent<Canvas>();
            _canvas.renderMode = RenderMode.ScreenSpaceOverlay;
            var scaler = go.AddComponent<CanvasScaler>();
            scaler.uiScaleMode = CanvasScaler.ScaleMode.ScaleWithScreenSize;
            scaler.referenceResolution = new Vector2(1280, 720);
            go.AddComponent<GraphicRaycaster>();

            BuildTitlePanel(go.transform);
            BuildRaceHud(go.transform);
            BuildDraftModal(go.transform);
            BuildResultsModal(go.transform);

            _hudPanel.SetActive(false);
            _draftPanel.SetActive(false);
            _resultsPanel.SetActive(false);
        }

        private void BuildTitlePanel(Transform parent)
        {
            _titlePanel = CreatePanel("TitlePanel", parent, new Color(0.08f, 0.06f, 0.12f, 0.94f), Vector2.zero, Vector2.one);

            CreateLabel(_titlePanel.transform, "STEEL BALL RUN — UNITY 6 (50 RACERS)", 34, new Color(1f, 0.88f, 0.35f), new Vector2(0.05f, 0.84f), new Vector2(0.95f, 0.96f), TextAnchor.MiddleCenter);
            CreateLabel(_titlePanel.transform, "Select a Rider (Act 1 -> Act 4 Evolutions) & Race Mode", 18, Color.white, new Vector2(0.05f, 0.77f), new Vector2(0.95f, 0.84f), TextAnchor.MiddleCenter);

            var selectedLabel = CreateLabel(_titlePanel.transform, "Selected: Johnny Joestar (Tusk Act 1 -> Act 4) | 9-Stage Championship", 18, new Color(0.22f, 0.85f, 0.82f), new Vector2(0.05f, 0.17f), new Vector2(0.95f, 0.24f), TextAnchor.MiddleCenter);

            // 8 Rider Grid (4x2)
            for (int i = 0; i < SBRCatalog.PlayableRiders.Length; i++)
            {
                var rider = SBRCatalog.PlayableRiders[i];
                int col = i % 4;
                int row = i / 4;
                float x0 = 0.05f + col * 0.23f;
                float y0 = row == 0 ? 0.52f : 0.27f;

                CreateButton(
                    _titlePanel.transform,
                    $"{rider.riderName}\n({rider.mountName})\n{rider.tiers[0].standName} -> {rider.tiers[3].standName}",
                    new Vector2(x0, y0), new Vector2(x0 + 0.21f, y0 + 0.22f),
                    new Color(0.16f, 0.12f, 0.24f, 1f),
                    () =>
                    {
                        _selectedCharId = rider.id;
                        selectedLabel.text = $"Selected: {rider.riderName} ({rider.tiers[0].standName} -> {rider.tiers[3].standName}) | {(_marathonMode ? "Cross-Country Marathon" : "9-Stage Championship")}";
                    });
            }

            CreateButton(_titlePanel.transform, "Toggle Mode: Championship / Marathon", new Vector2(0.15f, 0.05f), new Vector2(0.48f, 0.14f), new Color(0.22f, 0.18f, 0.32f, 1f), () =>
            {
                _marathonMode = !_marathonMode;
                var r = System.Array.Find(SBRCatalog.PlayableRiders, x => x.id == _selectedCharId) ?? SBRCatalog.PlayableRiders[0];
                selectedLabel.text = $"Selected: {r.riderName} ({r.tiers[0].standName} -> {r.tiers[3].standName}) | {(_marathonMode ? "Cross-Country Marathon" : "9-Stage Championship")}";
            });

            CreateButton(_titlePanel.transform, "RIDE OUT (50 RACERS)", new Vector2(0.52f, 0.05f), new Vector2(0.85f, 0.14f), new Color(0.95f, 0.72f, 0.0f, 1f), () =>
            {
                _titlePanel.SetActive(false);
                _hudPanel.SetActive(true);
                raceManager.StartRace(_selectedCharId, 0, _marathonMode);
            }, Color.black);
        }

        private void BuildRaceHud(Transform parent)
        {
            _hudPanel = CreatePanel("HudPanel", parent, new Color(0f, 0f, 0f, 0f), Vector2.zero, Vector2.one);

            var topBar = CreatePanel("TopBar", _hudPanel.transform, new Color(0.08f, 0.06f, 0.12f, 0.85f), new Vector2(0.02f, 0.88f), new Vector2(0.98f, 0.98f));
            _rankText = CreateLabel(topBar.transform, "RANK #1 / 50", 24, new Color(1f, 0.88f, 0.35f), new Vector2(0.02f, 0.05f), new Vector2(0.24f, 0.95f), TextAnchor.MiddleLeft);
            _stageText = CreateLabel(topBar.transform, "1st Stage: San Diego Beach Sprint", 20, Color.white, new Vector2(0.25f, 0.05f), new Vector2(0.75f, 0.95f), TextAnchor.MiddleCenter);
            _speedText = CreateLabel(topBar.transform, "0 KM/H", 24, new Color(0.22f, 0.85f, 0.82f), new Vector2(0.76f, 0.05f), new Vector2(0.98f, 0.95f), TextAnchor.MiddleRight);

            _feedText = CreateLabel(_hudPanel.transform, "", 16, new Color(1f, 0.88f, 0.35f), new Vector2(0.55f, 0.74f), new Vector2(0.98f, 0.86f), TextAnchor.UpperRight);

            var botBar = CreatePanel("BottomBar", _hudPanel.transform, new Color(0.08f, 0.06f, 0.12f, 0.88f), new Vector2(0.02f, 0.02f), new Vector2(0.56f, 0.16f));
            _standText = CreateLabel(botBar.transform, "Tusk Act 1", 20, new Color(0.96f, 0.45f, 0.71f), new Vector2(0.03f, 0.52f), new Vector2(0.97f, 0.96f), TextAnchor.MiddleLeft);
            _staminaText = CreateLabel(botBar.transform, "Stamina: 100% | Awakening: 0% | [E] Stand [Q] Ultimate", 16, Color.white, new Vector2(0.03f, 0.05f), new Vector2(0.97f, 0.50f), TextAnchor.MiddleLeft);
        }

        private void BuildDraftModal(Transform parent)
        {
            _draftPanel = CreatePanel("DraftPanel", parent, new Color(0.06f, 0.04f, 0.10f, 0.92f), new Vector2(0.10f, 0.18f), new Vector2(0.90f, 0.82f));
            _draftHeaderText = CreateLabel(_draftPanel.transform, "DEVIL'S PALM AWAKENING — Choose 1 Card [1 / 2 / 3]", 26, new Color(1f, 0.88f, 0.35f), new Vector2(0.04f, 0.78f), new Vector2(0.96f, 0.94f), TextAnchor.MiddleCenter);
            var root = CreatePanel("CardsRoot", _draftPanel.transform, Color.clear, new Vector2(0.04f, 0.08f), new Vector2(0.96f, 0.74f));
            _draftCardsRoot = root.transform;
        }

        private void BuildResultsModal(Transform parent)
        {
            _resultsPanel = CreatePanel("ResultsPanel", parent, new Color(0.08f, 0.05f, 0.12f, 0.95f), new Vector2(0.20f, 0.22f), new Vector2(0.80f, 0.78f));
            _resultsText = CreateLabel(_resultsPanel.transform, "Stage Complete!", 24, new Color(1f, 0.88f, 0.35f), new Vector2(0.06f, 0.32f), new Vector2(0.94f, 0.90f), TextAnchor.MiddleCenter);
            CreateButton(_resultsPanel.transform, "Next Stage / Ride Again", new Vector2(0.28f, 0.08f), new Vector2(0.72f, 0.24f), new Color(0.95f, 0.72f, 0.0f, 1f), () =>
            {
                _resultsPanel.SetActive(false);
                int nextStage = (_marathonMode || raceManager.CurrentStageIndex >= SBRCatalog.Stages.Length - 1) ? 0 : raceManager.CurrentStageIndex + 1;
                raceManager.StartRace(_selectedCharId, nextStage, _marathonMode);
            }, Color.black);
        }

        private void HandleDraftRequested(string sourceTitle, List<UpgradeCard> cards)
        {
            _activeCards = cards;
            _draftHeaderText.text = $"{sourceTitle} — Press [1 / 2 / 3] or Click";

            for (int i = _draftCardsRoot.childCount - 1; i >= 0; i--)
                Destroy(_draftCardsRoot.GetChild(i).gameObject);

            for (int i = 0; i < cards.Count; i++)
            {
                var card = cards[i];
                float x0 = i * 0.34f;
                Color bg = card.isEvolution ? new Color(0.32f, 0.12f, 0.36f, 1f) : new Color(0.14f, 0.18f, 0.28f, 1f);
                CreateButton(_draftCardsRoot, $"[{i + 1}] {card.badge}\n\n{card.title}\n\n{card.description}", new Vector2(x0, 0.05f), new Vector2(x0 + 0.31f, 0.95f), bg, () => PickCard(card));
            }
            _draftPanel.SetActive(true);
        }

        private void PickCard(UpgradeCard card)
        {
            _draftPanel.SetActive(false);
            _activeCards = null;
            raceManager.ApplyDraftCard(card);
        }

        private void HandleRaceEvent(string text)
        {
            if (_feedText != null) _feedText.text = text;
        }

        private void HandlePlayerFinished(int rank, int points)
        {
            _resultsText.text = $"STAGE COMPLETE!\n\nFinished #{rank} / 50\nEarned +{points} Official SBR Points";
            _resultsPanel.SetActive(true);
        }

        private void Update()
        {
            if (_draftPanel != null && _draftPanel.activeSelf && _activeCards != null && Keyboard.current != null)
            {
                if (Keyboard.current.digit1Key.wasPressedThisFrame && _activeCards.Count >= 1) PickCard(_activeCards[0]);
                else if (Keyboard.current.digit2Key.wasPressedThisFrame && _activeCards.Count >= 2) PickCard(_activeCards[1]);
                else if (Keyboard.current.digit3Key.wasPressedThisFrame && _activeCards.Count >= 3) PickCard(_activeCards[2]);
            }

            if (!raceManager.IsRacing || raceManager.PlayerRacer == null) return;
            var p = raceManager.PlayerRacer;
            _rankText.text = $"RANK #{p.Rank} / 50";
            _stageText.text = $"{raceManager.track.ActiveStage.numberLabel}: {raceManager.track.ActiveStage.stageName}";
            _speedText.text = $"{Mathf.RoundToInt(p.Speed * 2.15f)} KM/H";

            var tierInfo = p.PlayableProfile.tiers[Mathf.Clamp(p.Tier - 1, 0, 3)];
            string ultLabel = p.Tier >= 3 ? $"[Q] {tierInfo.ultimateName}" : "[Q] Locked (Act 3+)";
            _standText.text = $"{p.DisplayName} — {tierInfo.standName} (Act {p.Tier}/4)";
            _staminaText.text = $"Stamina: {Mathf.RoundToInt((p.Stamina / p.MaxStamina) * 100f)}%{(p.Drafting ? " [SLIPSTREAM]" : "")} | [E] {tierInfo.primaryName} | {ultLabel}";
        }

        private GameObject CreatePanel(string panelName, Transform parent, Color color, Vector2 anchorMin, Vector2 anchorMax)
        {
            var go = new GameObject(panelName);
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = anchorMin;
            rt.anchorMax = anchorMax;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            if (color.a > 0f)
            {
                var img = go.AddComponent<Image>();
                img.color = color;
            }
            return go;
        }

        private Text CreateLabel(Transform parent, string text, int size, Color color, Vector2 min, Vector2 max, TextAnchor align)
        {
            var go = new GameObject("Label");
            go.transform.SetParent(parent, false);
            var rt = go.AddComponent<RectTransform>();
            rt.anchorMin = min;
            rt.anchorMax = max;
            rt.offsetMin = Vector2.zero;
            rt.offsetMax = Vector2.zero;
            var txt = go.AddComponent<Text>();
            txt.font = _font;
            txt.fontSize = size;
            txt.color = color;
            txt.alignment = align;
            txt.text = text;
            return txt;
        }

        private void CreateButton(Transform parent, string label, Vector2 min, Vector2 max, Color bg, UnityEngine.Events.UnityAction onClick, Color? textColor = null)
        {
            var go = CreatePanel("Button", parent, bg, min, max);
            var btn = go.AddComponent<Button>();
            btn.onClick.AddListener(onClick);
            CreateLabel(go.transform, label, 15, textColor ?? Color.white, new Vector2(0.05f, 0.05f), new Vector2(0.95f, 0.95f), TextAnchor.MiddleCenter);
        }
    }
}
