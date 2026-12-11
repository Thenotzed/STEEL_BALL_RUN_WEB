import { PLAYABLE_CHARACTERS, PlayableCharacterDef } from '../data/characters';

export class CharacterSelectUI {
  private readonly titleScreen = document.getElementById('title-screen')!;
  private readonly charGrid = document.getElementById('character-grid')!;
  private readonly summaryEl = document.getElementById('selected-rider-summary')!;
  private readonly startBtn = document.getElementById('start-race-btn')!;
  private readonly modeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.mode-btn'));

  private selectedMode: 'championship' | 'marathon' = 'championship';
  private selectedCharId = PLAYABLE_CHARACTERS[0]!.id;
  private cardButtons = new Map<string, HTMLButtonElement>();

  constructor(onLaunch: (mode: 'championship' | 'marathon', characterId: string) => void) {
    this.renderCards();
    this.updateSelectionSummary();

    for (const btn of this.modeButtons) {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode === 'marathon' ? 'marathon' : 'championship';
        this.selectedMode = mode;
        for (const m of this.modeButtons) {
          const active = m === btn;
          m.classList.toggle('is-selected', active);
          m.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        this.updateSelectionSummary();
      });
    }

    this.startBtn.addEventListener('click', () => {
      onLaunch(this.selectedMode, this.selectedCharId);
    });
  }

  public show(): void {
    this.titleScreen.hidden = false;
  }

  public hide(): void {
    this.titleScreen.hidden = true;
  }

  private renderCards(): void {
    this.charGrid.replaceChildren();
    this.cardButtons.clear();

    for (const char of PLAYABLE_CHARACTERS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'character-card';
      btn.dataset.charId = char.id;

      const speedPct = Math.round(((char.baseStats.topSpeed - 28) / 6) * 100);
      const stamPct = Math.round(((char.baseStats.stamina - 90) / 40) * 100);
      const handPct = Math.round(((char.baseStats.handling - 0.85) / 0.5) * 100);

      btn.innerHTML = `
        <div class="char-card-head">
          <div>
            <h3 class="char-name">${char.name}</h3>
            <div class="char-mount">${char.runsOnFoot ? 'Runs On Foot' : `Mount: ${char.mountName}`}</div>
          </div>
          <span class="char-archetype">${char.archetype}</span>
        </div>
        <div class="char-stats">
          <div class="stat-row"><span>Speed</span><div class="stat-bar"><span style="width:${Math.max(25, Math.min(100, speedPct))}%"></span></div></div>
          <div class="stat-row"><span>Stamina</span><div class="stat-bar"><span style="width:${Math.max(25, Math.min(100, stamPct))}%"></span></div></div>
          <div class="stat-row"><span>Handling</span><div class="stat-bar"><span style="width:${Math.max(25, Math.min(100, handPct))}%"></span></div></div>
        </div>
        <div class="char-tiers">
          <div class="char-tier-line"><strong>Act 1:</strong> ${char.tiers[0].standName}</div>
          <div class="char-tier-line"><strong>Act 2:</strong> ${char.tiers[1].standName}</div>
          <div class="char-tier-line"><strong>Act 3:</strong> ${char.tiers[2].standName}</div>
          <div class="char-tier-line"><strong>Act 4:</strong> ${char.tiers[3].standName}</div>
        </div>
        <div class="char-select-pill">Select Rider</div>
      `;

      btn.addEventListener('click', () => {
        this.selectedCharId = char.id;
        this.updateSelectionSummary();
      });

      this.cardButtons.set(char.id, btn);
      this.charGrid.appendChild(btn);
    }
  }

  private updateSelectionSummary(): void {
    let selectedChar: PlayableCharacterDef = PLAYABLE_CHARACTERS[0]!;
    for (const [id, btn] of this.cardButtons.entries()) {
      const active = id === this.selectedCharId;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const pill = btn.querySelector('.char-select-pill');
      if (pill) pill.textContent = active ? 'SELECTED RIDER' : 'Select Rider';
      if (active) {
        selectedChar = PLAYABLE_CHARACTERS.find((c) => c.id === id) ?? selectedChar;
      }
    }

    const modeLabel =
      this.selectedMode === 'championship' ? '9-Stage Championship (Start: San Diego Beach)' : 'Cross-Country Marathon (San Diego → NYC)';
    this.summaryEl.innerHTML = `<strong>${selectedChar.name}</strong> • ${selectedChar.tiers[0].standName} → ${selectedChar.tiers[3].standName} • <span>${modeLabel}</span>`;
  }
}
