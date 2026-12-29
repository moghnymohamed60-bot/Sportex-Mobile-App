import { describe, expect, it } from 'vitest';
import { computeStandings } from '../src/matches/standings.js';

const rule = { pointsWin: 2, pointsDraw: 1, pointsLoss: 0 };
const entry = (id: string, teamId: string | null = null, base = {}) => ({
  id,
  name: id,
  teamId,
  baseWon: 0,
  baseDrawn: 0,
  baseLost: 0,
  baseFor: 0,
  baseAgainst: 0,
  ...base,
});

describe('computeStandings', () => {
  it('credits both sides of a stored match', () => {
    const [first, second] = computeStandings(
      [entry('Them'), entry('Us', 'team')],
      [{ teamId: 'team', opponentEntryId: 'Them', scoreFor: 70, scoreAgainst: 64 }],
      rule,
    );
    expect(first).toMatchObject({ name: 'Us', won: 1, points: 2, difference: 6 });
    expect(second).toMatchObject({ name: 'Them', lost: 1, points: 0, difference: -6 });
  });

  it('adds stored matches to the base results and counts a draw', () => {
    const [us] = computeStandings(
      [entry('Us', 'team', { baseWon: 3, baseFor: 200, baseAgainst: 150 })],
      [{ teamId: 'team', opponentEntryId: null, scoreFor: 50, scoreAgainst: 50 }],
      rule,
    );
    expect(us).toMatchObject({ played: 4, won: 3, drawn: 1, points: 7, pointsFor: 250 });
  });

  it('breaks equal points by difference', () => {
    const rows = computeStandings(
      [
        entry('A', null, { baseWon: 1, baseFor: 10, baseAgainst: 9 }),
        entry('B', null, { baseWon: 1, baseFor: 20, baseAgainst: 9 }),
      ],
      [],
      rule,
    );
    expect(rows.map((r) => r.name)).toEqual(['B', 'A']);
  });
});
