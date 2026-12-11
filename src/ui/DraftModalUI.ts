import { UpgradeChoice } from '../data/upgrades';
import { DraftTrigger } from '../game/RaceSimulation';

export class DraftModalUI {
  private readonly dialog = document.getElementById('upgrade-dialog') as HTMLDialogElement;
  private readonly sourceBadge = document.getElementById('upgrade-source-badge')!;
  private readonly titleEl = document.getElementById('upgrade-title')!;
  private readonly formEl = document.getElementById('upgrade-cards-form') as HTMLFormElement;

  private activeChoices: UpgradeChoice[] = [];
  private onChooseCallback: ((choice: UpgradeChoice) => void) | null = null;

  constructor() {
    // Prevent accidental Esc dismissal before picking an upgrade
    this.dialog.addEventListener('cancel', (e) => {
      if (this.activeChoices.length > 0) {
        e.preventDefault();
      }
    });

    this.dialog.addEventListener('close', () => {
      const chosenId = this.dialog.returnValue;
      this.dialog.returnValue = '';
      const choice = this.activeChoices.find((c) => c.id === chosenId) ?? this.activeChoices[0];
      const cb = this.onChooseCallback;
      this.activeChoices = [];
      this.onChooseCallback = null;
      if (choice && cb) {
        cb(choice);
      }
    });

    window.addEventListener('keydown', (e) => {
      if (!this.dialog.open || this.activeChoices.length === 0) return;
      if (e.key === '1' || e.key === '2' || e.key === '3') {
        const idx = Number(e.key) - 1;
        const pick = this.activeChoices[idx];
        if (pick) {
          e.preventDefault();
          this.dialog.close(pick.id);
        }
      }
    });
  }

  public open(trigger: DraftTrigger, onChoose: (choice: UpgradeChoice) => void): void {
    this.activeChoices = trigger.choices;
    this.onChooseCallback = onChoose;

    if (trigger.source === 'devils_palm') {
      this.sourceBadge.textContent = "DEVIL'S PALM ANOMALY";
      this.titleEl.textContent = 'Supernatural Awakening!';
    } else if (trigger.source === 'corpse_shrine') {
      this.sourceBadge.textContent = "SAINT'S CORPSE PART CLAIMED";
      this.titleEl.textContent = 'Holy Resonance Surge!';
    } else {
      this.sourceBadge.textContent = 'SPIN & STAMINA MASTERY';
      this.titleEl.textContent = 'Select Your Evolution';
    }

    this.formEl.replaceChildren();
    trigger.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'submit';
      btn.value = choice.id;
      btn.className = 'upgrade-card';
      if (choice.category === 'evolution') btn.classList.add('is-evolution');
      else if (choice.category === 'corpse') btn.classList.add('is-corpse');
      if (idx === 0) btn.autofocus = true;

      btn.innerHTML = `
        <span class="upgrade-tag">${choice.badge}</span>
        <strong class="upgrade-title">${choice.title}</strong>
        <p class="upgrade-desc">${choice.description}</p>
        <span class="upgrade-hotkey">Press [${idx + 1}] or Click</span>
      `;
      this.formEl.appendChild(btn);
    });

    this.dialog.showModal();
  }
}
