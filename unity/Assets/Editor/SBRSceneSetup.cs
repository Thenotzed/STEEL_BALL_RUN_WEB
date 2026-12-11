using SteelBallRun.Gameplay;
using SteelBallRun.Multiplayer;
using SteelBallRun.Track;
using SteelBallRun.UI;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;

public static class SBRSceneSetup
{
    [MenuItem("Tools/Steel Ball Run/Setup Race Scene")]
    public static void SetupRaceScene()
    {
        var track = Object.FindAnyObjectByType<SBRTrackSpline>();
        if (track == null)
        {
            var trackGo = new GameObject("SBR_TrackSpline");
            track = trackGo.AddComponent<SBRTrackSpline>();
        }

        var manager = Object.FindAnyObjectByType<SBRRaceManager>();
        if (manager == null)
        {
            var mgrGo = new GameObject("SBR_RaceManager");
            manager = mgrGo.AddComponent<SBRRaceManager>();
        }
        manager.track = track;
        manager.chaseCamera = Camera.main;

        var hud = Object.FindAnyObjectByType<SBRHudController>();
        if (hud == null)
        {
            var hudGo = new GameObject("SBR_HudController");
            hud = hudGo.AddComponent<SBRHudController>();
        }
        hud.raceManager = manager;

        if (Object.FindAnyObjectByType<SBRMultiplayerBootstrap>() == null)
        {
            var mpGo = new GameObject("SBR_MultiplayerBootstrap");
            mpGo.AddComponent<SBRMultiplayerBootstrap>();
        }

        EditorSceneManager.MarkSceneDirty(EditorSceneManager.GetActiveScene());
        EditorSceneManager.SaveOpenScenes();
        Debug.Log("[SBRSceneSetup] Steel Ball Run race scene configured and saved.");
    }
}
