import { getTierDef, PLAYABLE_CHARACTERS } from '../data/characters';
import {
  getPointsForPlacement,
  getStageCashBonus,
  sortChampionshipStandings
} from '../data/scoring';
import { STAGES } from '../data/stages';
import { RaceSimulation } from '../game/RaceSimulation';

export class ResultsModalUI {
  private readonly dialog = document.getElementById('results-dialog') as HTMLDialogElement;
  private readonly kickerEl = document.getElementById('results-kicker')!;
  private readonly titleEl = document.getElementById('results-title')!;
  private readonly subtitleEl = document.getElementById('results-subtitle')!;
  private readonly bodyEl = document.getElementById('results-body')!;
  private readonly nextBtn = document.getElementById('results-next-btn') as HTMLButtonElement;

  private onActionCallback: ((action: 'next' | 'menu') => void) | null = null;

  constructor() {
    this.dialog.addEventListener('close', () => {
      const val = this.dialog.returnValue === 'next' ? 'next' : 'menu';
      this.dialog.returnValue = '';
      const cb = this.onActionCallback;
      this.onActionCallback = null;
      cb?.(val);
    });
  }

  public showResults(sim: RaceSimulation, onAction: (action: 'next' | 'menu') => void): void {
    this.onActionCallback = onAction;
    const player = sim.getPlayer();
    const { campaign } = sim;

    // Update championship points for all 50 racers
    for (const r of sim.sortedOrder) {
      const entry = campaign.standings.get(r.id);
      if (!entry) continue;
      const pts = getPointsForPlacement(r.rank);
      const cash = getStageCashBonus(r.rank);
      entry.totalPoints += pts;
      entry.totalCash += cash;
      if (r.rank === 1) entry.stageWins += 1;
      entry.bestPlacement = Math.min(entry.bestPlacement, r.rank);
      entry.lastPlacement = r.rank;
    }

    const isMarathon = campaign.mode === 'marathon';
    const isFinalStage = isMarathon || campaign.currentStageIndex >= STAGES.length - 1;
    const stageDef = STAGES[campaign.currentStageIndex]!;

    const earnedPts = getPointsForPlacement(player.rank);
    const earnedCash = getStageCashBonus(player.rank);
    const playerEntry = campaign.standings.get(player.id);
    const charDef = PLAYABLE_CHARACTERS.find((c) => c.id === campaign.playerCharacterId);
    const standName = charDef ? getTierDef(charDef, player.tier).standName : `Act ${player.tier}`;

    this.kickerEl.textContent = isMarathon
      ? 'TRANSCONTINENTAL FINISH • TRINITY CHURCH NYC'
      : `${stageDef.numberLabel.toUpperCase()} COMPLETE`;
    this.titleEl.textContent = isFinalStage ? 'Steel Ball Run Finale!' : `${stageDef.name} Standings`;
    this.subtitleEl.textContent = `${player.name} (${standName}) finished #${player.rank} out of 50 riders.`;

    this.nextBtn.textContent = isFinalStage
      ? 'Play Again'
      : `Next: ${STAGES[campaign.currentStageIndex + 1]!.name}`;

    const top20Rows = sim.sortedOrder
      .slice(0, 20)
      .map((r) => {
        const cls = r.isPlayer ? ' class="is-player"' : '';
        const pts = getPointsForPlacement(r.rank);
        return `<tr${cls}><td>#${r.rank}</td><td>${r.name}</td><td>${r.mountName}</td><td>${r.finishTime.toFixed(1)}s</td><td>+${pts} pts</td></tr>`;
      })
      .join('');

    const overallTop10 = sortChampionshipStandings(Array.from(campaign.standings.values()))
      .slice(0, 10)
      .map((e, idx) => {
        const cls = e.isPlayer ? ' class="is-player"' : '';
        return `<tr${cls}><td>#${idx + 1}</td><td>${e.name}</td><td>${e.totalPoints} pts</td><td>$${e.totalCash.toLocaleString()}</td><td>${e.stageWins}</td></tr>`;
      })
      .join('');

    this.bodyEl.innerHTML = `
      <div class="results-summary-grid">
        <div class="summary-box"><span>PLACEMENT</span><strong>#${player.rank} / 50</strong></div>
        <div class="summary-box"><span>STAGE POINTS</span><strong>+${earnedPts} PTS</strong></div>
        <div class="summary-box"><span>TOTAL POINTS</span><strong>${playerEntry?.totalPoints ?? earnedPts} PTS</strong></div>
        <div class="summary-box"><span>STAND AWAKENED</span><strong>${standName}</strong></div>
        <div class="summary-box"><span>STAGE PRIZE</span><strong>$${earnedCash.toLocaleString()}</strong></div>
      </div>

      <h2>Stage Top 20 Finishers (50-Rider Field)</h2>
      <table class="standings-table">
        <thead><tr><th>Pos</th><th>Rider</th><th>Mount</th><th>Time</th><th>SBR Points</th></tr></thead>
        <tbody>${top20Rows}</tbody>
      </table>

      <h2>Overall Championship Standings (Top 10)</h2>
      <table class="standings-table">
        <thead><tr><th>Rank</th><th>Rider</th><th>Points</th><th>Prize Cash</th><th>Wins</th></tr></thead>
        <tbody>${overallTop10}</tbody>
      </table>
    `;

    this.dialog.showModal();
  }
}
