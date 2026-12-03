/**
 * R-421 (Director 2026-12-02 «Ricomposto va bene, ma % di morte e % di successo devono essere mostrate … c'è una
 * piccola imperfezione tra il titolo e la descrizione, va fixato»). Fork board `.mw/runs/r421-cassetto/board-cassetto.png`,
 * option 2 «Ricomposto»:
 *  - the party is the protagonist well: every seat of a four-seat quest visible (no band), the first empty seat breathes,
 *    and the supplies live in the SAME well (Stash sockets, a ghost consumable in each empty one);
 *  - the journey is one thin line (glyph + days per leg, «= total»);
 *  - risk and reward share ONE «stake» well, skull facing chest — and both % readouts stay;
 *  - the wells wear the R-420 Roster/Stash marble;
 *  - the gem ornament between title and briefing loses its detached brass fleck (cart-gem-clean.webp).
 */
import React from 'react';
import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import sharp from 'sharp';
import type { CassettoQuest } from '@/ui/idleVillage/hudReal/HudRealCassetto';
import { HudRealCassettoV2 } from '@/ui/idleVillage/hudReal/HudRealCassettoV2';
import { useGameLayoutInsets } from '@/ui/idleVillage/store/useGameLayoutInsets';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${Object.values(opts).join('|')}` : key) }),
}));
vi.mock('@/ui/idleVillage/components/ResidentSlotRack', () => ({ ResidentSlotRack: () => <div data-testid="resident-slot-rack-stub" /> }));

const V2 = readFileSync('src/ui/idleVillage/hudReal/HudRealCassettoV2.tsx', 'utf8');

const QUEST: CassettoQuest = {
  title: 'Goblin Extermination', briefing: 'b',
  legs: [{ label: 'Outbound', days: 2 }, { label: 'At site', days: 2 }, { label: 'Return', days: 2 }],
  totalDays: 6, riskLabel: 'High', riskLevel: 3, riskLevelMax: 4, rewards: [{ icon: 'gold', qty: '60' }],
};
const LOADOUT = { slots: [{ id: 'rope', icon: '🪢', label: 'Rope', qty: 1 }, null, null], onReleaseItem: () => {}, onOpenStash: () => {} };
const mount = (q: Partial<CassettoQuest> = {}) =>
  render(<div style={{ position: 'relative', width: 512, height: 900 }}><HudRealCassettoV2 quest={{ ...QUEST, ...q }} slots={[]} loadout={LOADOUT as never} /></div>);

beforeEach(() => useGameLayoutInsets.setState({ insets: { top: 0, right: 0, bottom: 0, left: 0 } }));

describe('R-421 stake well — the two % stay', () => {
  // INV:R-421-stake-well — risk and reward share ONE framed well (skull facing the mirrored chest,
  // a gem divider between); both % readouts are painted once the sim answers and keep the muted dash before it.
  it('risk and reward sit in one framed well, facing each other across a divider', () => {
    const { container } = mount({ deathPct: 12, successPct: 88 });
    const stake = container.querySelector('[data-block="risk-rewards"]') as HTMLElement;
    expect(stake).toHaveAttribute('data-cassetto-stake');
    expect(stake.style.borderImageSource).toContain('url(');
    const risk = stake.querySelector('[data-testid="cassetto-risk-well"]') as HTMLElement;
    const reward = stake.querySelector('[data-testid="cassetto-reward-well"]') as HTMLElement;
    expect(risk.style.borderImageSource).toBe('');
    expect(reward.style.borderImageSource).toBe('');
    expect(reward.style.flexDirection).toBe('row-reverse');
    expect(risk.nextElementSibling).toHaveAttribute('data-cassetto-stake-divider');
  });

  it('death % and victory % are both painted when known', () => {
    const { getByTestId } = mount({ deathPct: 12, successPct: 88 });
    expect(getByTestId('cassetto-death-pct')).toHaveTextContent('12%');
    expect(getByTestId('cassetto-success-pct')).toHaveTextContent('88%');
  });

  // INV:R-421-reward-chests — «Forzieri + oro piccolo»: the reward reads like the skulls — a chest scale lit from the
  // authored tier (known before the sim), mirrored so it lights from the big chest outwards — and the concrete gold stays,
  // small, beside the victory %. An unauthored POI tier counts as `normal` (3/5), the map marker's default.
  it('the reward side paints a mirrored chest scale and the gold in small', () => {
    const { getByTestId, container } = mount({ rewardLevel: 3, rewardLevelMax: 5, riskPending: 'incomplete' });
    const chests = getByTestId('cassetto-reward-level');
    expect(chests.style.flexDirection).toBe('row-reverse');
    expect(chests).toHaveAttribute('data-level', '3');
    expect(chests.querySelectorAll('[data-chest="on"]')).toHaveLength(3);
    expect(chests.querySelectorAll('[data-chest="off"]')).toHaveLength(2);
    const chip = container.querySelector('[data-testid="cassetto-reward-items"] [data-reward-chip="small"]') as HTMLElement;
    expect(chip).toHaveTextContent('60');
    expect(getByTestId('cassetto-reward-well').querySelector('[data-testid="cassetto-reward-items"] + [data-testid^="cassetto-success-pct"]')).not.toBeNull();
    const detail = readFileSync('src/ui/idleVillage/hudReal/HudRealCassettoDetail.tsx', 'utf8');
    expect(detail).toContain("rewardLevel: (p.poi?.tier ?? 'normal') === 'main' ? 5 : 3");
  });

  it('before the sim both % keep their seat as the muted dash (2026-11-20 rule)', () => {
    const { getByTestId } = mount({ riskPending: 'incomplete' });
    expect(getByTestId('cassetto-death-pct-pending')).toHaveTextContent('—');
    expect(getByTestId('cassetto-success-pct-pending')).toHaveTextContent('—');
  });
});

describe('R-421 party well holds the supplies', () => {
  // INV:R-421-party-protagonist — four seats fit without the band, the first empty seat breathes,
  // the supplies row is inside the party well with Stash sockets and a ghost consumable in each empty niche.
  it('supplies live inside the party well, under a hairline', () => {
    const { container } = mount();
    const party = container.querySelector('[data-block="party-slots"]') as HTMLElement;
    const bag = party.querySelector('[data-block="bag-slots"]') as HTMLElement;
    expect(bag).not.toBeNull();
    expect(bag.style.borderImageSource).toBe(''); /* no well of its own */
    expect(party.querySelector('[data-cassetto-party-rule]')).not.toBeNull();
  });

  it('niches are Stash sockets; an empty one shows the ghost consumable, a filled one the item', () => {
    const { container } = mount();
    const niches = [...container.querySelectorAll('[data-bag-socket]')] as HTMLElement[];
    expect(niches).toHaveLength(3);
    for (const n of niches) expect(n.style.backgroundImage).toContain('square-socket-ornate.webp');
    const ghost = container.querySelector('[data-testid="bag-slot-empty-1"] img[data-bag-ghost]') as HTMLImageElement;
    expect(ghost.getAttribute('src')).toContain('stash-filter-icon-consumable-gemini.webp');
    expect(ghost.style.filter).toContain('grayscale(1)');
    expect(container.querySelector('[data-testid="bag-slot-0"] [data-testid="loadout-item-rope"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="bag-slot-0"] img[data-bag-ghost]')).toBeNull();
  });

  it('four seats fit the interior; the first empty seat carries the breathing halo', () => {
    expect(V2).toContain('const PARTY_VISIBLE = 4;');
    /* four columns + gaps + halo padding stay inside the interior */
    const n = (name: string) => Number(new RegExp(`const ${name} = (\\d+)`).exec(V2)?.[1]);
    const interior = 1024 - n('PAD_L_U') - n('PAD_R_U') - 2 * (55 + 12);
    const seat = Math.round((interior - 3 * n('PARTY_GAP_U') - n('PARTY_PEEK_U')) / 4);
    expect(4 * seat + 3 * n('PARTY_GAP_U') + 2 * n('PARTY_HALO_U')).toBeLessThanOrEqual(interior + 2 * n('PARTY_HALO_U'));
    expect(seat).toBeGreaterThan(n('PARTY_SLOT_U') * 1.25); /* the painted bezel (~1.25× the visual) keeps air */
    expect(V2).toContain(':has([data-slot-state="empty"]):not([data-slot-id]:has([data-slot-state="empty"]) ~ [data-slot-id])');
    expect(V2).toContain('animation: cassettoSeatBreath');
    expect(V2).toContain("overflowX: 'clip'"); /* the hud64 seat's invisible overhang no longer makes the row scroll */
  });
});

describe('R-421 journey line, marble, title ornament', () => {
  // INV:R-421-journey-line — one frameless line: glyph + days per leg (name in the accessible
  // name), emerald joints, «= total».
  it('the journey is one line without the pill', () => {
    const { container, getByTestId } = mount();
    const strip = container.querySelector('[data-block="journey-strip"]') as HTMLElement;
    expect(strip.style.borderImageSource).toBe('');
    expect(strip.querySelector('[data-cassetto-journey-art]')).toBeNull();
    expect(strip.querySelectorAll('[data-journey-joint]')).toHaveLength(2);
    expect(getByTestId('cassetto-leg-0')).toHaveAttribute('aria-label', 'Outbound: gameFrame.cassetto.legDays:2');
    expect(getByTestId('cassetto-leg-days-2')).toHaveTextContent('gameFrame.cassetto.legDays:2');
    const total = getByTestId('cassetto-journey-total');
    expect(total).toHaveTextContent('= gameFrame.cassetto.legDays:6');
    expect(total).toHaveAttribute('aria-label', 'gameFrame.cassetto.journeyTotal:6');
  });

  // INV:R-421-marble — wells share the R-420 marble (lifted stone, shared light token).
  it('wells wear the R-420 marble', () => {
    expect(V2).toContain('ground-lifted.webp');
    expect(V2).toContain('var(--skin-hud-marble-light, none)');
    expect(V2).not.toContain("`url(${ASSET}/ground.webp) center / cover no-repeat`");
  });

  // INV:R-421-title-ornament — the gem ornament under the title has no detached brass island.
  it('the title ornament is the cleaned asset, with no tiny detached island', async () => {
    const { container } = mount();
    const gem = container.querySelector('[data-cassetto-cartouche] img[src*="cart-gem"]') as HTMLImageElement;
    expect(gem.getAttribute('src')).toContain('cart-gem-clean.webp');
    const { data, info } = await sharp('public/assets/ui/hud-real/slicekit/cassetto/cart-gem-clean.webp').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const { width: w, height: h, channels: c } = info;
    const seen = new Uint8Array(w * h);
    const sizes: number[] = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || data[i * c + 3] === 0) continue;
      let size = 0;
      const stack = [i];
      seen[i] = 1;
      while (stack.length) {
        const p = stack.pop()!;
        size++;
        const x = p % w, y = (p - x) / w;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx, ny = y + dy, q = ny * w + nx;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && !seen[q] && data[q * c + 3] > 0) { seen[q] = 1; stack.push(q); }
        }
      }
      sizes.push(size);
    }
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(200);
  });
});
