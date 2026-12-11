# STEEL BALL RUN WEB

A 3D **50-racer cross-country horse-racing & Stand-evolution roguelike** inspired by *JoJo's Bizarre Adventure Part 7: Steel Ball Run* — playable immediately in the browser (**Three.js + TypeScript**) and backed by a **Unity 6.7 LTS (URP + WebGL + Netcode)** project in [`unity/`](./unity) for full 3D rigged horse animations, VFX, and online multiplayer.

---

## Highlights

- **50-Competitor Field**: Race as **1 of 8 playable iconic riders** against the other 7 Stand-user rivals + **42 canonical named manga competitors** (Wekapipo, Ringo Roadagain, Blackmore, Oyecomova, Norisuke Higashikata I, the Boom Boom family, and more).
- **4-Tier Stand & Spin Evolutions**: Ride through **Devil's Palm anomalies**, claim **Saint's Corpse Parts**, and fill your Awakening gauge mid-race to draft **Stand Evolutions (Act 1 → Act 4)**, **Saint's Corpse Relics**, or **Horse/Rider Stat Boosts**.
- **9 Canonical Manga Stages**:
  1. **1st Stage** — San Diego Beach Sprint (`15 km`)
  2. **2nd Stage** — Arizona Desert & Devil's Palm (`1,200 km`)
  3. **3rd Stage** — Cañon City Gorge (`650 km`)
  4. **4th Stage** — Rocky Mountains Snowfield (`750 km`)
  5. **5th Stage** — Kansas Plains & Lake Michigan (`780 km`)
  6. **6th Stage** — Mississippi Basin to Gettysburg (`690 km`)
  7. **7th Stage** — Mackinaw City to Philadelphia (`1,300 km`)
  8. **8th Stage** — Philadelphia to Union Beach (`140 km`)
  9. **9th Stage** — Manhattan Final Sprint to Trinity Church (`15 km`)
- **Two Race Modes**:
  - **9-Stage Championship**: Official Steel Ball Run points table (`100, 50, 40, 35, 30, ..., 1`) with persistent Stand evolutions and relics across stages.
  - **Cross-Country Marathon**: All 9 North American biomes stitched into one continuous transcontinental sprint.

---

## Playable Riders & Stand Evolution Paths

| Rider | Mount | Act 1 → Act 4 Evolution Path |
| :--- | :--- | :--- |
| **Johnny Joestar** | Slow Dancer | Tusk Act 1 → Tusk Act 2 → Tusk Act 3 → **Tusk Act 4** |
| **Gyro Zeppeli** | Valkyrie | Steel Ball Spin → Scan → Golden Rectangle → **Ball Breaker** |
| **Diego Brando** | Silver Bullet | Predator Jockey → Scary Monsters → Dino Pack → **THE WORLD** |
| **Funny Valentine** | Patriot | First Napkin → D4C → Parallel Clones → **D4C: Love Train** |
| **Hot Pants** | White Scout | Cream Starter → Flesh Mend → Grapple → **Aerosol Phase** |
| **Pocoloco** | Hey Ya! Racer | Cheer of Fate → 1-in-50-Million → Miracle → **Ultimate Fortune** |
| **Mountain Tim** | Ghost Rider in the Sky | Oh! Lonesome Me → Rope-Slide → Frontier Vigilance → **Stampede** |
| **Sandman (Soundman)** | *Runs On Foot!* | Tribal Footstride → In a Silent Way → Acoustic Gale → **Continent Resonance** |

---

## Controls

| Key / Input | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Steer laterally across the track |
| `W` / `↑` or `Space` | Spur gallop (consumes horse stamina; drafting behind rivals reduces drain & charges Awakening) |
| `S` / `↓` | Rein back & rapidly recover stamina |
| `E` / Left-Click | Primary Stand / Spin ability |
| `Q` / Right-Click | Evolved Ultimate ability (unlocked at Act 3+) |
| `1` / `2` / `3` | Quick-pick during Devil's Palm / Saint's Corpse upgrade drafts |

---

## 1. Browser Version (Vite + TypeScript + Three.js)

### Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173/` in your browser.

### Tests & Production Build
```bash
npm test
npm run build
```

---

## 2. Unity 6.7 LTS Version (`unity/`)

Built on **Unity 6.7 LTS (`6000.7.0f1`)** with **URP**, **Unity Splines**, **Cinemachine**, **Input System**, **Netcode for GameObjects**, **Unity Multiplayer Services**, and **Web Build Support (`webgl`)**.

### Project Structure (`unity/Assets/`)
- `Scripts/SteelBallRun/Data/SBRData.cs` — Canonical 9 stages, 8 playable riders (Act 1–4), 42 named manga bots, and SBR scoring.
- `Scripts/SteelBallRun/Track/SBRTrackSpline.cs` — `UnityEngine.Splines` course generator, URP road ribbon, Devil's Palm craters, Saint's Corpse shrines, and hazards.
- `Scripts/SteelBallRun/Gameplay/SBRRacerController.cs` — 50-racer simulation with drop-in `Animator mountAnimator` hooks (`Speed`, `IsGalloping`, `Turn`) for rigged 3D horse models.
- `Scripts/SteelBallRun/Gameplay/SBRRaceManager.cs` — 50-racer grid spawning, slipstream drafting, Stand abilities (`THE WORLD` time stop, etc.), and mid-race draft loop.
- `Scripts/SteelBallRun/UI/SBRHudController.cs` — uGUI 8-rider selector, live 50-racer HUD, and `[1/2/3]` Stand evolution draft modal.
- `Scripts/SteelBallRun/Multiplayer/SBRMultiplayerBootstrap.cs` — Netcode + Unity Services Authentication / Multiplayer entry point.
- `Editor/WebOptimizer.cs` — One-click **Tools → Apply Web Release Settings** (Brotli, High stripping, `OptimizeSize`, `wasm2023`, `DiskSizeLTO`).

### Open in Unity
```bash
unity open ./unity
```
Open `Assets/Scenes/SampleScene.unity` and press **Play**.
