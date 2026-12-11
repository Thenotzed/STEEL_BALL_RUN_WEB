import { SoundEngine } from './audio/SoundEngine';
import { PLAYABLE_CHARACTERS } from './data/characters';
import { STAGES } from './data/stages';
import { RaceRenderer } from './engine/RaceRenderer';
import { MangaOverlay } from './fx/MangaOverlay';
import {
  CampaignState,
  createInitialCampaignState
} from './game/RacerState';
import { PlayerInputState, RaceSimulation } from './game/RaceSimulation';
import { TrackSpline } from './track/TrackSpline';
import { CharacterSelectUI } from './ui/CharacterSelectUI';
import { DraftModalUI } from './ui/DraftModalUI';
import { HudUI } from './ui/HudUI';
import { ResultsModalUI } from './ui/ResultsModalUI';

class GameApp {
  private readonly renderer: RaceRenderer;
  private readonly mangaFx = new MangaOverlay();
  private readonly sound = new SoundEngine();
  private readonly hud = new HudUI();
  private readonly draftModal = new DraftModalUI();
  private readonly resultsModal = new ResultsModalUI();
  private readonly charSelect: CharacterSelectUI;

  private campaign: CampaignState | null = null;
  private simulation: RaceSimulation | null = null;
  private appMode: 'title' | 'racing' = 'title';

  private keys = new Set<string>();
  private touchLeft = false;
  private touchRight = false;
  private touchSpur = false;
  private queuedPrimary = false;
  private queuedUltimate = false;
  private queuedSpurPulse = false;

  private lastTimestamp = 0;
  private accumulator = 0;
  private readonly fixedDt = 1 / 60;

  constructor() {
    const canvas = document.getElementById('race-canvas') as HTMLCanvasElement;
    this.renderer = new RaceRenderer(canvas);

    this.charSelect = new CharacterSelectUI((mode, charId) => {
      this.sound.unlock();
      this.startNewCampaign(mode, charId);
    });

    this.bindInputs();
    this.bindUiButtons();
    window.addEventListener('resize', () => this.renderer.resize());

    requestAnimationFrame((ts) => this.loop(ts));
  }

  private bindInputs(): void {
    window.addEventListener('keydown', (e) => {
      if (this.appMode !== 'racing') return;
      const k = e.key.toLowerCase();

      if (!this.keys.has(k)) {
        if (k === ' ' || k === 'w' || k === 'arrowup') {
          this.queuedSpurPulse = true;
          this.sound.playSpur();
        }
        if (k === 'e') {
          this.queuedPrimary = true;
        }
        if (k === 'q') {
          this.queuedUltimate = true;
        }
      }
      this.keys.add(k);
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    const canvas = document.getElementById('race-canvas')!;
    canvas.addEventListener('click', () => {
      if (this.appMode === 'racing' && !this.simulation?.paused) {
        this.queuedPrimary = true;
      }
    });
    canvas.addEventListener('contextmenu', (e) => {
      if (this.appMode === 'racing') {
        e.preventDefault();
        if (!this.simulation?.paused) {
          this.queuedUltimate = true;
        }
      }
    });

    // Touch controls
    const bindHold = (id: string, setter: (v: boolean) => void) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        setter(true);
      });
      el.addEventListener('pointerup', () => setter(false));
      el.addEventListener('pointercancel', () => setter(false));
      el.addEventListener('pointerleave', () => setter(false));
    };

    bindHold('touch-left', (v) => (this.touchLeft = v));
    bindHold('touch-right', (v) => (this.touchRight = v));
    bindHold('touch-spur', (v) => {
      this.touchSpur = v;
      if (v) this.queuedSpurPulse = true;
    });
  }

  private bindUiButtons(): void {
    const toggleMute = () => {
      const muted = this.sound.toggleMute();
      const label = muted ? 'Sound: Off' : 'Sound: On';
      for (const id of ['title-audio-btn', 'hud-audio-btn']) {
        const btn = document.getElementById(id);
        if (btn) {
          btn.textContent = label;
          btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
        }
      }
    };

    document.getElementById('title-audio-btn')?.addEventListener('click', toggleMute);
    document.getElementById('hud-audio-btn')?.addEventListener('click', toggleMute);

    document.getElementById('hud-quit-btn')?.addEventListener('click', () => {
      this.returnToMenu();
    });

    document.getElementById('btn-primary-ability')?.addEventListener('click', () => {
      this.queuedPrimary = true;
    });
    document.getElementById('btn-ultimate-ability')?.addEventListener('click', () => {
      this.queuedUltimate = true;
    });
  }

  private startNewCampaign(mode: 'championship' | 'marathon', charId: string): void {
    this.campaign = createInitialCampaignState(mode, charId);
    this.launchCurrentStage();
  }

  private launchCurrentStage(): void {
    if (!this.campaign) return;
    this.keys.clear();
    this.mangaFx.clear();

    const track =
      this.campaign.mode === 'marathon'
        ? new TrackSpline('marathon', 0)
        : new TrackSpline('stage', this.campaign.currentStageIndex);

    this.simulation = new RaceSimulation(this.campaign, track, {
      onDraftTriggered: (trigger) => {
        this.keys.clear();
        this.draftModal.open(trigger, (choice) => {
          this.simulation?.applyPlayerDraftChoice(choice);
          this.sound.playEvolution();
        });
      },
      onAbilityEvent: (ev) => {
        this.hud.pushEvent(ev.text);
        if (ev.ownerIndex === this.simulation?.getPlayer().index || ev.type === 'timestop' || ev.type === 'evolution') {
          if (ev.onomatopoeia) {
            this.mangaFx.spawnOnomatopoeia(ev.onomatopoeia, ev.color);
          }
          if (ev.type === 'timestop') {
            this.sound.playTimeStop();
            this.renderer.triggerShake(0.4);
            this.mangaFx.showCutIn('STAND ABILITY', 'THE WORLD!', 'Time stops for all 49 rivals!');
          } else if (ev.type === 'evolution') {
            this.renderer.triggerShake(0.35);
            this.mangaFx.showCutIn('STAND EVOLUTION', ev.text, 'A new Act awakens in the heat of the race!');
          } else if (ev.type === 'cast') {
            this.sound.playStandAbility();
          }
        }
      },
      onStageChanged: (stageIdx) => {
        const st = STAGES[stageIdx];
        if (st) {
          this.hud.pushEvent(`Entered ${st.numberLabel}: ${st.name}`);
          this.mangaFx.showCutIn(st.numberLabel.toUpperCase(), st.name, st.loreNote);
        }
      },
      onPlayerFinished: (placement) => {
        this.sound.playFinish();
        this.mangaFx.showCutIn('RACE COMPLETE', `FINISHED #${placement} / 50!`, 'Calculating official Steel Ball Run points...');
        if (this.simulation) {
          this.resultsModal.showResults(this.simulation, (action) => {
            if (!this.campaign) {
              this.returnToMenu();
              return;
            }
            if (action === 'next') {
              const isLast =
                this.campaign.mode === 'marathon' ||
                this.campaign.currentStageIndex >= STAGES.length - 1;
              if (isLast) {
                const mode = this.campaign.mode;
                const charId = this.campaign.playerCharacterId;
                this.startNewCampaign(mode, charId);
              } else {
                this.campaign.currentStageIndex += 1;
                this.launchCurrentStage();
              }
            } else {
              this.returnToMenu();
            }
          });
        }
      }
    });

    this.appMode = 'racing';
    this.charSelect.hide();
    this.hud.show();
    this.hud.bindSimulation(this.simulation);
    this.renderer.mountSimulation(this.simulation);

    const charDef = PLAYABLE_CHARACTERS.find((c) => c.id === this.campaign?.playerCharacterId);
    const stage = track.boundaries[0]!.stage;
    this.mangaFx.showCutIn(
      `${stage.numberLabel.toUpperCase()} • 50 RIDERS`,
      stage.name,
      `${charDef?.name ?? 'Rider'} on ${charDef?.mountName ?? 'Mount'} — ${stage.loreNote}`
    );
  }

  private returnToMenu(): void {
    this.appMode = 'title';
    this.simulation = null;
    this.mangaFx.clear();
    this.hud.hide();
    this.charSelect.show();
  }

  private sampleInput(): PlayerInputState {
    const left = this.keys.has('a') || this.keys.has('arrowleft') || this.touchLeft;
    const right = this.keys.has('d') || this.keys.has('arrowright') || this.touchRight;
    const spur = this.keys.has('w') || this.keys.has('arrowup') || this.keys.has(' ') || this.touchSpur;
    const rein = this.keys.has('s') || this.keys.has('arrowdown');

    const input: PlayerInputState = {
      steer: (right ? 1 : 0) - (left ? 1 : 0),
      spur,
      rein,
      usePrimary: this.queuedPrimary,
      useUltimate: this.queuedUltimate,
      spurTapPulse: this.queuedSpurPulse
    };

    this.queuedPrimary = false;
    this.queuedUltimate = false;
    this.queuedSpurPulse = false;
    return input;
  }

  private loop(timestamp: number): void {
    const dt = this.lastTimestamp === 0 ? 0.016 : Math.min(0.08, (timestamp - this.lastTimestamp) / 1000);
    this.lastTimestamp = timestamp;

    if (this.appMode === 'racing' && this.simulation) {
      if (!this.simulation.paused && !this.simulation.raceComplete) {
        this.accumulator += dt;
        while (this.accumulator >= this.fixedDt) {
          this.simulation.step(this.fixedDt, this.sampleInput());
          this.accumulator -= this.fixedDt;
        }
      }

      const player = this.simulation.getPlayer();
      this.mangaFx.setHighSpeed(player.boostTimer > 0 || player.speed > player.stats.topSpeed * 1.12);
      this.mangaFx.setTimeStop(this.simulation.abilities.timeStopTimer > 0);
      this.sound.updateHoofbeats(dt, player.speed, !this.simulation.paused && !this.simulation.raceComplete);

      this.hud.update(this.simulation);
      this.renderer.render(this.simulation, dt);
    } else {
      this.renderer.renderShowcaseBackdrop(timestamp / 1000);
    }

    requestAnimationFrame((ts) => this.loop(ts));
  }
}

new GameApp();
