export class MangaOverlay {
  private readonly speedlinesEl = document.getElementById('speedlines-overlay')!;
  private readonly timeStopEl = document.getElementById('timestop-overlay')!;
  private readonly sfxContainer = document.getElementById('onomatopoeia-container')!;
  private readonly cutinBanner = document.getElementById('cutin-banner')!;
  private readonly cutinKicker = document.getElementById('cutin-kicker')!;
  private readonly cutinTitle = document.getElementById('cutin-title')!;
  private readonly cutinSubtitle = document.getElementById('cutin-subtitle')!;

  private cutinTimeout: number | null = null;

  public setHighSpeed(active: boolean): void {
    this.speedlinesEl.classList.toggle('is-active', active);
  }

  public setTimeStop(active: boolean): void {
    this.timeStopEl.classList.toggle('is-active', active);
  }

  public spawnOnomatopoeia(text: string, colorHex = 0xffe169): void {
    const el = document.createElement('span');
    el.className = 'manga-sfx';
    el.textContent = text;
    el.style.color = `#${colorHex.toString(16).padStart(6, '0')}`;
    el.style.fontSize = `${1.45 + Math.random() * 1.1}rem`;
    el.style.left = `${18 + Math.random() * 58}%`;
    el.style.top = `${22 + Math.random() * 38}%`;

    this.sfxContainer.appendChild(el);
    window.setTimeout(() => el.remove(), 980);
  }

  public showCutIn(kicker: string, title: string, subtitle: string): void {
    this.cutinKicker.textContent = kicker;
    this.cutinTitle.textContent = title;
    this.cutinSubtitle.textContent = subtitle;
    this.cutinBanner.hidden = false;

    if (this.cutinTimeout !== null) {
      window.clearTimeout(this.cutinTimeout);
    }
    this.cutinTimeout = window.setTimeout(() => {
      this.cutinBanner.hidden = true;
    }, 2400);
  }

  public clear(): void {
    this.setHighSpeed(false);
    this.setTimeStop(false);
    this.cutinBanner.hidden = true;
    this.sfxContainer.replaceChildren();
  }
}
