export const SBR_STAGE_POINTS: readonly number[] = [
  100, 50, 40, 35, 30, 25, 20, 15, 13, 12,
  11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1
];

export function getPointsForPlacement(placement: number): number {
  if (placement < 1 || placement > SBR_STAGE_POINTS.length) {
    return 0;
  }
  return SBR_STAGE_POINTS[placement - 1] ?? 0;
}

export function getStageCashBonus(placement: number): number {
  if (placement === 1) return 10000;
  if (placement === 2) return 5000;
  if (placement === 3) return 2500;
  if (placement <= 10) return 1000;
  return 0;
}

export interface ChampionshipEntry {
  racerId: string;
  name: string;
  mountName: string;
  isPlayer: boolean;
  totalPoints: number;
  totalCash: number;
  stageWins: number;
  bestPlacement: number;
  lastPlacement: number;
}

export function sortChampionshipStandings(entries: ChampionshipEntry[]): ChampionshipEntry[] {
  return [...entries].sort((a, b) => {
    if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
    if (b.stageWins !== a.stageWins) return b.stageWins - a.stageWins;
    if (a.bestPlacement !== b.bestPlacement) return a.bestPlacement - b.bestPlacement;
    return a.lastPlacement - b.lastPlacement;
  });
}
