import { getTierDef } from '../data/characters';
import { SAINT_CORPSE_PARTS } from '../data/upgrades';
import { RaceSimulation } from '../game/RaceSimulation';
import { RacerState } from '../game/RacerState';

export class HudUI {
  private readonly hudRoot = document.getElementById('race-hud')!;
  private readonly rankEl = document.getElementById('hud-rank')!;
  private readonly gapEl = document.getElementById('hud-gap')!;
  private readonly stageNameEl = document.getElementById('hud-stage-name')!;
  private readonly distanceEl = document.getElementById('hud-distance')!;
  private readonly speedEl = document.getElementById('hud-speed')!;
  private readonly stageTicksEl = document.getElementById('hud-stage-ticks')!;
  private readonly pelotonDotsEl = document.getElementById('hud-peloton-dots')!;
  private readonly statusPillsEl = document.getElementById('hud-status-pills')!;
  private readonly eventFeedEl = document.getElementById('hud-event-feed')!;
  private readonly riderNameEl = document.getElementById('hud-rider-name')!;
  private readonly standBadgeEl = document.getElementById('hud-stand-badge')!;
  private readonly staminaMeter = document.getElementById('stamina-meter')!;
  private readonly staminaText = document.getElementById('stamina-text')!;
  private readonly xpMeter = document.getElementById('xp-meter')!;
  private readonly xpText = document.getElementById('xp-text')!;
  private readonly relicsRow = document.getElementById('hud-relics-row')!;

  private readonly primaryBtn = document.getElementById('btn-primary-ability') as HTMLButtonElement;
  private readonly primaryName = document.getElementById('primary-ability-name')!;
  private readonly primaryCd = document.getElementById('primary-ability-cd')!;
  private readonly ultBtn = document.getElementById('btn-ultimate-ability') as HTMLButtonElement;
  private readonly ultName = document.getElementById('ultimate-ability-name')!;
  private readonly ultCd = document.getElementById('ultimate-ability-cd')!;

  private dotNodes: HTMLSpanElement[] = [];
  private feedLines: string[] = [];

  public show(): void {
    this.hudRoot.hidden = false;
  }

  public hide(): void {
    this.hudRoot.hidden = true;
  }

  public bindSimulation(sim: RaceSimulation): void {
    this.feedLines = [];
    this.eventFeedEl.replaceChildren();

    // Render stage checkpoint tick lines on minimap
    this.stageTicksEl.replaceChildren();
    for (let i = 1; i < sim.track.boundaries.length; i++) {
      const b = sim.track.boundaries[i]!;
      const tick = document.createElement('span');
      tick.className = 'stage-tick';
      tick.style.left = `${(b.startS / sim.track.totalLength) * 100}%`;
      this.stageTicksEl.appendChild(tick);
    }

    // Create 50 persistent peloton dot spans
    this.pelotonDotsEl.replaceChildren();
    this.dotNodes = sim.racers.map((r) => {
      const dot = document.createElement('span');
      dot.className = 'peloton-dot';
      if (r.isPlayer) dot.classList.add('is-player');
      else if (r.playableDef) dot.classList.add('is-boss');
      this.pelotonDotsEl.appendChild(dot);
      return dot;
    });

    this.pushEvent(`50 riders depart ${sim.track.boundaries[0]!.stage.name}!`);
  }

  public pushEvent(text: string): void {
    this.feedLines.unshift(text);
    if (this.feedLines.length > 4) this.feedLines.length = 4;

    this.eventFeedEl.replaceChildren();
    for (const line of this.feedLines) {
      const div = document.createElement('div');
      div.className = 'feed-item';
      div.textContent = line;
      this.eventFeedEl.appendChild(div);
    }
  }

  public update(sim: RaceSimulation): void {
    const player = sim.getPlayer();
    const stage = sim.track.getStageAtS(player.s);

    this.rankEl.innerHTML = `${player.rank}<small>/50</small>`;

    if (player.rank === 1) {
      const second = sim.sortedOrder[1];
      const lead = second ? Math.max(0, Math.round(player.s - second.s)) : 0;
      this.gapEl.textContent = `+${lead}m LEAD`;
    } else {
      const leader = sim.sortedOrder[0];
      const gap = leader ? Math.max(0, Math.round(leader.s - player.s)) : 0;
      this.gapEl.textContent = `-${gap}m TO 1ST`;
    }

    this.stageNameEl.textContent = `${stage.numberLabel}: ${stage.name}`;
    const progress = Math.min(1, player.s / sim.track.totalLength);
    const totalCanonicalKm = sim.track.mode === 'marathon' ? 6000 : stage.canonicalKm;
    const currentKm = (progress * totalCanonicalKm).toFixed(1);
    this.distanceEl.textContent = `${currentKm} / ${totalCanonicalKm} km`;

    this.speedEl.textContent = `${Math.round(player.speed * 2.15)}`;

    // Update 50 peloton dots on minimap
    for (let i = 0; i < sim.racers.length; i++) {
      const r = sim.racers[i]!;
      const dot = this.dotNodes[i];
      if (!dot) continue;
      const pct = Math.min(99, Math.max(1, (r.s / sim.track.totalLength) * 100));
      dot.style.left = `${pct}%`;
    }

    // Rider & Stand info
    this.riderNameEl.textContent = player.name;
    const tierDef = player.playableDef ? getTierDef(player.playableDef, player.tier) : undefined;
    this.standBadgeEl.textContent = tierDef ? `${tierDef.standName} (Act ${player.tier})` : `Tier ${player.tier}`;

    const stamFrac = Math.max(0, Math.min(1, player.stamina / player.maxStamina));
    this.staminaMeter.style.setProperty('--stamina', stamFrac.toFixed(3));
    this.staminaText.textContent = player.exhausted ? 'EXHAUSTED!' : `${Math.round(stamFrac * 100)}%`;

    const xpFrac = Math.max(0, Math.min(1, player.awakeningXp / player.nextAwakeningXp));
    this.xpMeter.style.setProperty('--xp', xpFrac.toFixed(3));
    this.xpText.textContent = `Act ${player.tier}/4 • ${Math.round(xpFrac * 100)}%`;

    // Ability buttons
    if (tierDef) {
      this.primaryName.textContent = tierDef.primaryName;
      this.primaryBtn.disabled = player.primaryCooldown > 0;
      this.primaryCd.textContent = player.primaryCooldown > 0 ? `${player.primaryCooldown.toFixed(1)}s` : 'READY';

      if (tierDef.ultimateUnlocked && tierDef.ultimateName) {
        this.ultName.textContent = tierDef.ultimateName;
        this.ultBtn.disabled = player.ultimateCooldown > 0;
        this.ultCd.textContent = player.ultimateCooldown > 0 ? `${player.ultimateCooldown.toFixed(1)}s` : 'READY';
      } else {
        this.ultName.textContent = 'Locked (Act 3+)';
        this.ultBtn.disabled = true;
        this.ultCd.textContent = 'AWAKEN';
      }
    }

    this.updateStatusPills(player, sim.abilities.timeStopTimer > 0);
    this.updateRelicsRow(player);
  }

  private updateStatusPills(player: RacerState, timeStopped: boolean): void {
    const pills: { text: string; cls: string }[] = [];
    if (player.drafting) pills.push({ text: 'SLIPSTREAM +SPIN', cls: 'is-gold' });
    if (player.raptorTimer > 0) pills.push({ text: 'SCARY MONSTERS FORM', cls: '' });
    if (player.loveTrainTimer > 0) pills.push({ text: 'LOVE TRAIN INVULNERABLE', cls: 'is-gold' });
    if (player.mistPhaseTimer > 0) pills.push({ text: 'CREAM STARTER MIST', cls: '' });
    if (timeStopped) pills.push({ text: 'THE WORLD: TIME FROZEN', cls: 'is-gold' });
    if (player.exhausted) pills.push({ text: 'HORSE EXHAUSTED', cls: 'is-danger' });

    this.statusPillsEl.replaceChildren();
    for (const p of pills) {
      const span = document.createElement('span');
      span.className = `status-pill ${p.cls}`.trim();
      span.textContent = p.text;
      this.statusPillsEl.appendChild(span);
    }
  }

  private updateRelicsRow(player: RacerState): void {
    if (this.relicsRow.childElementCount === player.ownedCorpseIds.size) return;
    this.relicsRow.replaceChildren();
    for (const id of player.ownedCorpseIds) {
      const relic = SAINT_CORPSE_PARTS.find((p) => p.id === id);
      if (!relic) continue;
      const chip = document.createElement('span');
      chip.className = 'relic-chip';
      chip.textContent = relic.name;
      this.relicsRow.appendChild(chip);
    }
  }
}
