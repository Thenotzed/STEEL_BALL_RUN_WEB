using System.Threading.Tasks;
using Unity.Netcode;
using UnityEngine;

namespace SteelBallRun.Multiplayer
{
    /// <summary>
    /// Ready-to-wire Netcode for GameObjects + Unity Services Multiplayer bootstrapper.
    /// Solo races run offline immediately; call StartHostRace() / StartClientRace() to race online.
    /// </summary>
    public class SBRMultiplayerBootstrap : MonoBehaviour
    {
        public bool IsOnlineSession => NetworkManager.Singleton != null && NetworkManager.Singleton.IsListening;

        public async Task<bool> StartHostRaceAsync()
        {
            await PlayerAuthentication.SignedIn;
            if (NetworkManager.Singleton == null)
            {
                Debug.LogWarning("[SBRMultiplayer] Add a NetworkManager to the scene to host an online race.");
                return false;
            }
            return NetworkManager.Singleton.StartHost();
        }

        public async Task<bool> StartClientRaceAsync()
        {
            await PlayerAuthentication.SignedIn;
            if (NetworkManager.Singleton == null)
            {
                Debug.LogWarning("[SBRMultiplayer] Add a NetworkManager to the scene to join an online race.");
                return false;
            }
            return NetworkManager.Singleton.StartClient();
        }
    }
}
