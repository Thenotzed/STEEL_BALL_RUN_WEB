import { describe, expect, it } from 'vitest';
import { PLAYABLE_CHARACTERS } from '../src/data/characters';
import {
  ChampionshipEntry,
  getPointsForPlacement,
  sortChampionshipStandings
} from '../src/data/scoring';
import { STAGES } from '../src/data/stages';
import { generateDraftChoices } from '../src/data/upgrades';
import {
  applyUpgradeChoice,
  createInitialCampaignState,
  createRaceRoster
} from '../src/game/RacerState';
import { PlayerInputState, RaceSimulation } from '../src/game/RaceSimulation';
import { TrackSpline } from '../src/track/TrackSpline';

describe('Steel Ball Run Web — Core Simulation & Lore Rules', () => {
  it('spawns 50 unique racers (1 player + 49 distinct manga bots)', () => {
    for (const char of PLAYABLE_CHARACTERS) {
      const campaign = createInitialCampaignState('championship', char.id);
      const roster = createRaceRoster(campaign);
      expect(roster).toHaveLength(50);

      const ids = new Set(roster.map((r) => r.id));
      expect(ids.size).toBe(50);

      const players = roster.filter((r) => r.isPlayer);
      expect(players).toHaveLength(1);
      expect(players[0]!.id).toBe(char.id);
    }
  });

  it('builds monotonic TrackSpline LUT covering all 9 canonical stages', () => {
    expect(STAGES).toHaveLength(9);

    const marathonTrack = new TrackSpline('marathon', 0);
    expect(marathonTrack.boundaries).toHaveLength(9);

    for (let i = 1; i < marathonTrack.samples.length; i++) {
      expect(marathonTrack.samples[i]!.s).toBeGreaterThan(marathonTrack.samples[i - 1]!.s);
    }

    const seenStages = new Set(marathonTrack.samples.map((s) => s.stageIndex));
    expect(seenStages.size).toBe(9);
  });

  it('evolves all 8 playable characters cleanly from Tier 1 to Tier 4 and unlocks Ultimates', () => {
    for (const char of PLAYABLE_CHARACTERS) {
      const campaign = createInitialCampaignState('championship', char.id);
      const track = new TrackSpline('stage', 1); // Arizona Desert
      const sim = new RaceSimulation(campaign, track);
      const player = sim.getPlayer();

      expect(player.tier).toBe(1);
      expect(char.tiers[0].ultimateUnlocked).toBe(false);

      for (const expectedNext of [2, 3, 4] as const) {
        const choices = generateDraftChoices(
          char,
          player.tier,
          player.ownedCorpseIds,
          'devils_palm',
          () => 0.25
        );
        const evoCard = choices.find((c) => c.category === 'evolution');
        expect(evoCard).toBeDefined();
        expect(evoCard!.nextTier).toBe(expectedNext);

        applyUpgradeChoice(player, evoCard!);
        expect(player.tier).toBe(expectedNext);
      }

      const tier4 = char.tiers[3];
      expect(tier4.ultimateUnlocked).toBe(true);
      expect(tier4.ultimateName).toBeTruthy();

      const events: { type: string }[] = [];
      const usedPrimary = sim.abilities.tryUsePrimary(player, sim.racers, events as never);
      const usedUlt = sim.abilities.tryUseUltimate(player, sim.racers, events as never);
      expect(usedPrimary).toBe(true);
      expect(usedUlt).toBe(true);
    }
  });

  it('computes canonical SBR stage points and multi-stage tie-breakers', () => {
    expect(getPointsForPlacement(1)).toBe(100);
    expect(getPointsForPlacement(2)).toBe(50);
    expect(getPointsForPlacement(3)).toBe(40);
    expect(getPointsForPlacement(21)).toBe(1);
    expect(getPointsForPlacement(22)).toBe(0);
    expect(getPointsForPlacement(50)).toBe(0);

    const a: ChampionshipEntry = {
      racerId: 'johnny',
      name: 'Johnny Joestar',
      mountName: 'Slow Dancer',
      isPlayer: true,
      totalPoints: 150,
      totalCash: 15000,
      stageWins: 1,
      bestPlacement: 1,
      lastPlacement: 2
    };
    const b: ChampionshipEntry = {
      racerId: 'diego',
      name: 'Diego Brando',
      mountName: 'Silver Bullet',
      isPlayer: false,
      totalPoints: 150,
      totalCash: 10000,
      stageWins: 0,
      bestPlacement: 2,
      lastPlacement: 1
    };
    const sorted = sortChampionshipStandings([b, a]);
    expect(sorted[0]!.racerId).toBe('johnny');
  });

  it('simulates 1,200 headless 60Hz ticks with 50 racers without NaNs or invalid ranks', () => {
    const campaign = createInitialCampaignState('marathon', 'johnny');
    const track = new TrackSpline('marathon', 0);
    const sim = new RaceSimulation(campaign, track);

    const input: PlayerInputState = {
      steer: 0,
      spur: true,
      rein: false,
      usePrimary: false,
      useUltimate: false,
      spurTapPulse: false
    };

    const startMs = performance.now();
    for (let tick = 0; tick < 1200; tick++) {
      input.steer = Math.sin(tick * 0.03) * 0.4;
      input.usePrimary = tick % 300 === 60;
      input.useUltimate = tick % 700 === 400;
      sim.step(1 / 60, input);
    }
    const elapsedMs = performance.now() - startMs;

    expect(elapsedMs / 1200).toBeLessThan(2.0);
    const ranks = new Set<number>();
    for (const r of sim.racers) {
      expect(Number.isFinite(r.s)).toBe(true);
      expect(Number.isFinite(r.lateral)).toBe(true);
      expect(Number.isFinite(r.speed)).toBe(true);
      expect(r.s).toBeGreaterThan(0);
      ranks.add(r.rank);
    }
    expect(ranks.size).toBe(50);
  });
});
