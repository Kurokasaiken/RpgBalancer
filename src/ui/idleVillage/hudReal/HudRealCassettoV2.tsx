/**
 * HudRealCassettoV2 — the expedition planner drawer (dossier on map), V2.
 *
 * Copied verbatim from the FROZEN V1 baseline (`HudRealCassetto.tsx`, see
 * `src/docs/docs/idle_village/trusted/hud_real_cassetto_trusted.md`) and fixed per the R-374 aesthetic audit:
 * well-content clearance off the painted frame band, CTA centred on the whole panel, `paintedBoxFrame` on the
 * risk/reward wells, cartouche breathing room, `u()`-scaled seats/icons (no `zoom`), party overflow fade,
 * engraved pouch glyph for empty niches, vignette flush to the screen edge, dead `subtitle` removed.
 *
 * HudRealCassetto — the expedition planner drawer (dossier on map).
 *
 * R-357 / PLAN-125: DOM drawer rebuilt from the approved golden `.mw/specs/expedition-ui/refs/mockup-r357-cassetto-largo.png`
 * (Director 2026-11-17: «È la base»). RESTORED 2026-11-20 after a parallel session had reverted it to the baked
 * `column-*-extracted.webp` art (cut, stretched, absolute zones, no SUPPLIES block, no wide column).
 * Only the pieces SLICED from the golden stay painted (left rail, north bar, vignette fallback, skull, chest, the CTA button built
 * from the golden's clean right half mirrored — `scripts/build-cassetto3-assets.py`); everything else is live DOM: text, party rack,
 * supplies niches, journey strip, CONFIRM label. No resources band (D-1), no «EXPEDITION CONSOLE», no cost cell (INV-5 amended).
 * Features kept from the parallel session: × discards (adapter-owned), DEATHS%/SUCCESS%, per-quest vignette and pouch count,
 * R-359 slot swap, lateral slide (ExpeditionDrawer).
 *
 * Geometry: a 1024-unit design width (`u`) rendered in `cqw`, column width = `drawer.columnAspect × viewportHeight` (512 px at
 * 1440×900), flush with the screen's right edge. Blocks (`data-block`): quest-banner / party-slots / bag-slots (SUPPLIES) /
 * journey-strip / risk-rewards / launch-cta.
 */
import React, { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useGameLayoutInsets } from '@/ui/idleVillage/store/useGameLayoutInsets';
import { ResidentSlotRack } from '@/ui/idleVillage/components/ResidentSlotRack';
import type { ResidentSlotViewModel, SlotSeatPhase } from '@/ui/idleVillage/slots/types';
import { StashItemTile } from '@/ui/idleVillage/components/gameFrame/stashItemFace';
import type { ResourceReadoutItem } from '@/ui/idleVillage/components/gameFrame/ResourceReadout';
import { CASSETTO_LAYOUT_CONFIG } from '@/balancing/config/idleVillage/cassettoLayoutConfig';
import { CASSETTO_WIDE_BREAKPOINT, cassettoColumnSpec, cassettoColumnWidthFor } from './layout/cassettoColumn';
import { paintedBoxFrame, PAINTED_PIECES } from '@/ui/idleVillage/skins/primitives/paintedPieces';
import { HudScrollBandX } from '@/ui/idleVillage/skins/primitives/HudScrollBandX';


const C = {
  ink: '#f3e7c4',
  /** Labels and small captions: warm cream, as in the mockup (CUTBOUND/Leader/Risk ≈ (251,244,217)) — the old cool grey-green (#8fb2a2) read pale on the emerald (Director 2026-11-21). */
  muted: '#cfc796', /* muted gold for labels — the new mockup's «Outbound/Expedition Leader» ink (196,191,145), a notch lifted; titles/values stay full gold */
  goldHi: '#f1d88a', /* = HudRealNav C.gold */
  gold: '#c2a355', /* = --skin-hud-brass-mid, the nav's brass */
  /** R-357 palette (Director: «troppo Gold … il componente in basso al centro è il golden standard»): titles and numbers read
   *  ivory/champagne like the bottom nav labels; gold stays for rims, icons and the frame. */
  title: '#f7efd8', /* = the HUD's value ink (measured: Gold/Food numbers) — brighter than the old nav label ink #e6dcb8 */
  titleSoft: '#c9d6c6',
  /** Mockup gold for values and glyphs ((233,217,145)–(252,235,139)); the nav's champagne for rims stays `goldHi`. */
  goldInk: '#f3e193',
  /** Briefing under the title: warm gold-cream — the mockup's description is gold (251,241,138); softened toward the HUD's «Day 1» ink so it does not shout. */
  briefing: '#ecdca0',
  danger: '#e86a5e',
  /** R-378 rev2 (Director 2026-11-24 «la percentuale di vittoria falla verde (solo i numeri)»): the success
   *  readout's own emerald — bright enough on the enamel, distinct from both gold and danger red. */
  success: '#5fd98d',
  /** The skull emblem's own red (eyes #b70b05, brightened ~10% for legibility on the enamel) — the death % uses it (Director 2026-11-20). */
  bordeaux: '#c9140b',
  shadow: '0 14px 44px rgba(0,0,0,.68)',
} as const;

export interface CassettoLeg { label: string; days: number | string }
export interface CassettoQuest {
  title: string;
  briefing: string;
  /** Director 2026-11-20 «vignetta da quest»: the quest's own cover art heads the column. Absent = the golden's default
   *  vignette (`cassetto/vignette.webp`). */
  vignette?: string;
  legs: CassettoLeg[];
  /** Explicit total under the legs ("Total: N days"), from the same quest config. */
  totalDays?: number;
  riskLabel: string;
  /** Danger level 1..`riskLevelMax` (the band's index in DANGER_BANDS) → that many skulls light up under the death %. Absent = pending. */
  riskLevel?: number;
  riskLevelMax?: number;
  /** The danger band only exists once the party is full and the forecast has run. While it does not, the value is NOT a danger
   *  reading — it renders muted (INV:cassetto-risk-pending-muted). */
  riskPending?: 'incomplete' | 'computing';
  /** Director ruling 2026-11-20: "% morte" next to the risk value — the party sim's `anyDeathPct`. Absent while pending. */
  deathPct?: number;
  rewards: { icon: string; qty: string }[];
  /** Director ruling 2026-11-20: "% riuscita" next to the reward — the sim's `outcomePct.reward`. */
  successPct?: number;
  /** Reward tier 1..`rewardLevelMax`, sourced from the POI's authored offer tier. R-378 (Director 2026-11-24) had removed
   *  the chest scale; R-421 (Director 2026-12-02 «Forzieri + oro piccolo») paints it again in the stake well, mirrored
   *  opposite the skulls — known before the sim (authored), the concrete gold stays beside it, small. */
  rewardLevel?: number;
  rewardLevelMax?: number;
  /** DEPRECATED (hud-real-cassetto.INV-5 / cassetto-no-cost-cell): kept in the model for source compat, NEVER painted. */
  costPreview?: { icon: string; qty: string; insufficient?: boolean };
}
export interface CassettoLoadoutSlot {
  id: string;
  icon?: string;
  label: string;
  qty?: number;
}

/**
 * The quest bag as SLOT FRAMES (R-337): `bagSlots` niches in order, `null` = empty pouch. Items arrive ONLY by clicking rows in the
 * bound magazzino (`VillageStashPanel`): an empty pouch opens it (`onOpenStash`), a packed tile releases its item (`onReleaseItem`).
 */
export interface CassettoLoadout {
  slots: (CassettoLoadoutSlot | null)[];
  onReleaseItem: (itemId: string) => void;
  onOpenStash: (trigger: HTMLElement) => void;
}

export interface HudRealCassettoV2Props {
  quest: CassettoQuest;
  /** The REAL rack view models — the session's `controller.slots`, never lab fabrications. */
  slots: ResidentSlotViewModel[];
  /** @deprecated D-1 (R-357): the drawer carries no resources band. Accepted so callers compile. */
  resourceItems?: ResourceReadoutItem[];
  onSlotClick?: (slotId: string) => void;
  onSlotClear?: (slotId: string) => void;
  /** R-357: pressing the › in the party block opens the roster panel. */
  /** DEPRECATED 2026-11-21: the corner `›` opener was removed (Director); kept so callers compile. Not used by the cassetto. */
  onOpenRoster?: () => void;
  suppressedResidentIds?: readonly string[];
  /** R-359: seat-phase guard callback for slot-token swap/extract — without it the rack runs swap drags blind. */
  onSlotPhaseChange?: (slotId: string, phase: SlotSeatPhase) => void;
  loadout?: CassettoLoadout;
  canSend?: boolean;
  /** Why CONFIRM is muted, shown inline just above the button. Null/undefined renders nothing. */
  disabledReason?: string | null;
  onConfirm?: () => void;
  /** Director ruling 2026-11-20 «× chiudi e perdi tutto»: the × button (and Esc) CLOSE the planner and the adapter owns the
   *  discard — fold via the edge chip keeps the draft instead. Absent = no × mounts and Escape is inert. */
  onClose?: () => void;
}

/** Design width of the golden in px; every `u(n)` is n/1024 of the column width. */
const DESIGN_W = 1024;
const u = (n: number) => `${(n / DESIGN_W) * 100}cqw`;

/** The smallest legible size, in rendered CSS px, for any caption in the drawer (INV:cassetto-captions-min-size).
 *  R-378 rev5 (Director 2026-11-25 «Oro + saliente e anche + grande va bene»): floor raised 11 → 12 — at 1280×800
 *  half the captions sat exactly at the old floor (measured). Vertical cost is recovered inside the wells' padding. */
export const CASSETTO_MIN_LABEL_PX = 12;
/** The party rack is rendered unscaled in the DOM drawer; its labels are un-scaled by this factor (kept for API/test compat). */
export const CASSETTO_RACK_SCALE = 1;
const fzMin = (n: number) => `max(${CASSETTO_MIN_LABEL_PX}px, ${u(n)})`;

/** Painted pieces sliced from the golden (PLAN-127 slice-kit location; identical bytes to `cassetto3/`). */
const ASSET = '/assets/ui/hud-real/slicekit/cassetto';
const RAIL_W = 100;
/* generated frame corners: 1 source px = FRAME_S u; the rail's right edge sits at ~101 u (content padding is RAIL_W - 12) */
const FRAME_S = 0.72;
const FRAME_LEFT = -16;
const FRAME_TL_H = 520 * FRAME_S;
const FRAME_BL_H = 520 * FRAME_S;  /* the bottom corner is the TOP corner mirrored (Director 2026-11-21: «togli il ricciolo grande di sotto») */
const FRAME_OV = 70 * FRAME_S;  /* the mid rail runs this far UNDER each corner, whose rail end fades out over the same distance */
/** The CTA button asset (1500×317, both arrow tips, transparent ground) scaled to 880u: 12 px clear of the rail, 10 px of the edge. */
const [PLAQUE_W, PLAQUE_H] = PAINTED_PIECES.plaque.size;  /* Gemini-generated plaque (2026-11-21), clean on magenta, keyed — replaces the cropped golden slice */
const CTA_W = 820, CTA_BOTTOM_GAP = 34;
/* V2 (R-374 rev2, re-axed by OB-7 app-2 Director 2026-11-21): the plaque centres on the PERCEIVED enamel card
 * (the field the eye reads starts ~u120 where the fade-in ends → u560), the same axis the centred content
 * column shares (padL u148 / padR u52): blocks and CTA share one centre, so nothing drifts. */
const CTA_CENTER_U = 560;
const CTA_H = CTA_W * PLAQUE_H / PLAQUE_W;
/** The plaque's three painted emeralds — centres measured on the 1500×381 `cta-plaque.webp` (emerald mask):
 *  left tip (110,225), crest (751,95), right tip (1390,222) → x%/y%/glow-width%/pulse-delay-s. */
const CTA_JEWELS: readonly (readonly [number, number, number, number])[] = [
  [7.3, 59, 9, 0.35],
  [50, 23.6, 11, 0],
  [92.7, 58.3, 9, 0.7],
];

/** Viewport-wide variant switch kept for API compatibility (the art no longer varies). */
const WIDE_MQ = `(min-width: ${CASSETTO_WIDE_BREAKPOINT}px)`;
const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia(WIDE_MQ);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const readWide = () => window.matchMedia(WIDE_MQ).matches;
/** The live column spec for the current viewport width — shared with the `ExpeditionDrawer` fold chip. */
export const useCassettoColumnSpec = () => {
  const wide = useSyncExternalStore(subscribeWide, readWide, () => true);
  return cassettoColumnSpec(wide ? 1440 : 1280);
};

/* CONFIRM states read ONLY the skin tokens named in `CASSETTO_LAYOUT_CONFIG.cta.vars` (AC8). */
const CTA_VARS = CASSETTO_LAYOUT_CONFIG.cta.vars;

const CINZEL = 'Marcellus, "Cardo", serif';

/* ---------- shared content-column axis (padL/padR of the drawer body) ---------- */
/* V2 (R-374 rev2 → OB-7 app-2 «troppo vicini al frame a sinistra, spazio vuoto a destra»): padL 148 u gives ~47 u
 *  clearance past the rail's right edge (~101 u) and padR 52 u tightens the dead space on the right; the content
 *  column (148..972) centres on u560, the perceived enamel-card axis the CTA shares. */
const PAD_L_U = 148;
const PAD_R_U = 52;
const CONTENT_W_U = DESIGN_W - PAD_L_U - PAD_R_U; /* 824 */

/* ---------- party seats: AUTO-PROPORTIONED to the well interior ----------
 * R-378 cont. (Director 2026-11-24 «gli slot dei pg continuano ad essere troppo grandi e ad entrare in
 * contatto con il frame … dagli una proporzione automatica … troppo vicini tra loro … troppo spazio libero
 * ai lati»): no hand-tuned geometry — the rack's pads clear the painted frame's drawn edges (x u55 / y u44
 * + breath), the scroller window is the well interior, the seat column is DERIVED (visible seats + real gap
 * + a peek sliver of the next), and the fixed-64px hud64 visual scales to `PARTY_SLOT_U` via transform. */
const PARTY_FRAME_U = { x: 55, y: 44 }; /* wellStyle's paintedBoxFrame drawn edge — keep in sync */
/* R-378 rev3-cont. (Director 2026-11-24 «usa + spazio laterale x i componenti slot pg»): the side breath
 *  shrinks 30→12 u — the seats use nearly all the room between the frame's drawn edges (interior 654→690 u). */
const PARTY_BREATH_U = { x: 12, y: 12 };
const PARTY_PAD_X_U = PARTY_FRAME_U.x + PARTY_BREATH_U.x; /* 67 */
const PARTY_PAD_T_U = PARTY_FRAME_U.y + PARTY_BREATH_U.y; /* 56 */
/* R-421 (Director 2026-12-02 «Ricomposto»): the supplies sit UNDER the seats in the same well, so the rack no longer
 *  clears the frame's bottom band — the bag row does (BAG_PAD_B_U). */
const PARTY_PAD_B_U = 16;
const PARTY_INTERIOR_U = CONTENT_W_U - 2 * PARTY_PAD_X_U; /* 690 */
/* R-421 (Director 2026-12-02 «Ricomposto va bene»): every seat of a four-seat quest is visible — the band (and its
 *  «loading bar» look) only appears past four; gap 34→24 u, peek 70→40 u so four columns fit the interior. */
const PARTY_VISIBLE = 4;
const PARTY_GAP_U = 24;
const PARTY_PEEK_U = 24;
const PARTY_SEAT_U = Math.round((PARTY_INTERIOR_U - (PARTY_VISIBLE - 1) * PARTY_GAP_U - PARTY_PEEK_U) / PARTY_VISIBLE); /* 172 */
/** The seat visual's rendered edge in u — scales the fixed-64px hud64 assembly (`--cassetto-seat-scale`). */
/* R-421: 108→112 u — bigger seats, but the painted bezel runs ~1.25× the visual, so four of them keep ~16 px of air. */
const PARTY_SLOT_U = 112;
/** R-421: side room inside the scroller so the first empty seat's halo is not cut by the scroller's own clip. */
const PARTY_HALO_U = 18;
/** The hud64 seat paints a FIXED 64 px box (SlotV12Renderer `domSizePx` — `sizePx` is ignored for it). */
const HUD64_DOM_PX = 64;

const RACK_SCOPED_CSS = `
[data-hudreal-cassetto] [data-testid="resident-slot-rack"] {
  --slot-rack-gap: 10px;
  display: grid !important;
  grid-auto-flow: column !important;
  /* V2 (R-374): seat columns/gap in cqw so the rack keeps the golden's proportion at any column width —
   * replaces fixed px + zoom (unsupported on Firefox). R-378 cont.: derived from the well interior. */
  grid-auto-columns: ${u(PARTY_SEAT_U)} !important; /* in sync with PARTY_SEAT_U (R-378) */
  grid-template-columns: none !important;
  gap: ${u(PARTY_GAP_U)} !important;
  align-items: start !important;
  justify-items: center !important;
}
/* R-378 cont. («proporzione automatica»): the hud64 seat visual is a fixed 64 px DOM box — scale the whole
 * seat assembly (slot + band portal + DOM portrait, all inside the button wrapper) to PARTY_SLOT_U so it
 * follows the column like every other u() measure. transform, never zoom (Firefox). Layout stays at the
 * column's width, so the shrink only ADDS air around the visual. */
[data-hudreal-cassetto] [data-testid^="slot-button-"] {
  transform: scale(var(--cassetto-seat-scale, 1));
}
/* The rack's 9px labels are raised to the legibility floor; two centered balanced lines are fine.
 * Director 2026-11-22 «testo cn font corretti»: the golden paints the seat labels in the ENGRAVED display
 * serif (warm gold, title case) — not the body serif the rack inherits. Same family the role glyphs use. */
[data-hudreal-cassetto] { --slot-rack-slot-label-color: #f3e193; }
/* empty seat: the role glyph in gold like the mockup's seats (the shared renderer paints it arcane-olive; scoped to the cassetto only) */
[data-hudreal-cassetto] [data-layer="role-glyph"] { color: #f3e193 !important; opacity: .95; }
[data-hudreal-cassetto] [data-testid="resident-slot-rack"] p {
  color: #f3e193 !important;
  font-family: ${CINZEL} !important;
  text-transform: capitalize !important;
  font-size: ${(CASSETTO_MIN_LABEL_PX / CASSETTO_RACK_SCALE).toFixed(2)}px !important;
  font-weight: 600 !important; /* R-378 rev5 — «oro + saliente» (Director 2026-11-25) */
  letter-spacing: 0.04em !important;
  line-height: 1.1 !important;
  margin-top: 8px !important;
  text-align: center !important;
  text-wrap: balance;
  white-space: normal !important;
}
/* R-421 (Director 2026-12-02 «Ricomposto»): the FIRST empty seat breathes — a gold→emerald halo behind its bezel says
 * where to start without any text (the «party incomplete» reason stays sr-only, ruling 2026-11-22). :has() picks the
 * first empty seat wrapper among its siblings; the halo rides inside the seat's own scaled box. */
@keyframes cassettoSeatBreath {
  0%, 100% { opacity: .55; transform: scale(.94); }
  50% { opacity: 1; transform: scale(1.04); }
}
[data-hudreal-cassetto] [data-slot-id]:has([data-slot-state="empty"]):not([data-slot-id]:has([data-slot-state="empty"]) ~ [data-slot-id]) [data-testid^="slot-button-"]::before {
  content: ''; position: absolute; inset: -14px; border-radius: 50%; pointer-events: none; z-index: -1;
  background: radial-gradient(circle, transparent 50%, rgba(255,214,120,.55) 61%, rgba(90,230,160,.34) 74%, transparent 100%);
  animation: cassettoSeatBreath 2.6s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  [data-hudreal-cassetto] [data-testid^="slot-button-"]::before { animation: none !important; opacity: .85; }
}
/* CONFIRM — the button IS the painted plaque (label inpainted away) with a live DOM label. State looks are filters on the
   picture (tokens); nothing is drawn over it except the text. */
[data-hudreal-cassetto] [data-testid="cassetto-confirm"] .confirm-art { transition: filter 170ms ease; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:not(:disabled):hover .confirm-art { filter: ${CTA_VARS.enamelHoverFilter}; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:not(:disabled):active .confirm-art { filter: ${CTA_VARS.enamelPressFilter}; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:disabled .confirm-art { filter: ${CTA_VARS.enamelDisabled}; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"] .confirm-text {
  color: ${CTA_VARS.text};
  text-shadow: ${CTA_VARS.textShadow};
  transition: transform 110ms ease, text-shadow 170ms ease;
}
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:disabled .confirm-text { opacity: ${CTA_VARS.mutedOpacity}; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:not(:disabled):hover .confirm-text { text-shadow: ${CTA_VARS.hoverTextGlow}; }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:not(:disabled):active .confirm-text { transform: translateY(1px); }
[data-hudreal-cassetto] [data-testid="cassetto-confirm"]:focus-visible { outline: 2px solid ${CTA_VARS.focusRing}; outline-offset: 3px; border-radius: 999px; }
/* supplies scroller — slim brass scrollbar */
/* Bag niches — pouch brightens on hover, packed tiles lift and glow. */
[data-hudreal-cassetto] [data-testid^="bag-slot-empty-"] img { transition: opacity 160ms ease, filter 160ms ease; }
[data-hudreal-cassetto] [data-testid^="bag-slot-empty-"]:hover img { opacity: 1 !important; filter: drop-shadow(0 0 6px rgba(223,184,87,0.6)) !important; }
[data-hudreal-cassetto] [data-testid^="loadout-item-"] { transition: filter 160ms ease, transform 120ms ease; border-radius: 8px; }
[data-hudreal-cassetto] [data-testid^="loadout-item-"]:hover { filter: brightness(1.18) drop-shadow(0 0 5px rgba(223,184,87,0.45)); transform: translateY(-1px); }
[data-hudreal-cassetto] [data-testid^="loadout-item-"]:active { transform: translateY(0) scale(0.95); }
/* CTA jewels (R-378): when the party is complete the plaque's three emeralds pulse — the «now clickable»
 *  signal the Director asked for («quando è completo si illuminano i gioielli»). Glow discs in screen blend
 *  over the painted gems; staggered so the crest leads the tips. */
@keyframes cassettoJewelPulse {
  0%, 100% { opacity: .38; transform: translate(-50%, -50%) scale(.78); }
  50% { opacity: 1; transform: translate(-50%, -50%) scale(1.22); }
}
[data-hudreal-cassetto] .cta-jewel {
  position: absolute; aspect-ratio: 1; border-radius: 50%; pointer-events: none;
  background: radial-gradient(circle, rgba(196,255,224,.95) 0%, rgba(96,240,172,.6) 38%, transparent 68%);
  mix-blend-mode: screen;
  animation: cassettoJewelPulse 2.4s ease-in-out infinite;
}
@media (prefers-reduced-motion: reduce) {
  [data-hudreal-cassetto] .cta-jewel { animation: none; opacity: .75; }
}
`;

/** R-421: vein scale of the R-420 basins (230% of a ~294 px panel ≈ 680 px at 1440 = 1360 u of this column). */
const MARBLE_VEIN_U = 1360;
/** The R-420 marble as a well fill, the stone offset per well so neighbours do not repeat the same veins. */
const wellMarble = (x: number, y: number) => [
  'var(--skin-hud-marble-light, none)',
  `url(${ASSET}/ground-lifted.webp) ${x}% ${y}% / ${u(MARBLE_VEIN_U)} auto no-repeat`,
  'var(--skin-hud-marble-base, #04222b)',
].join(', ');

/** R-421: the supplies niche — the Stash's own ornate square socket (VillageStashPanel SQUARE_SOCKET_SRC). */
const BAG_SOCKET_SRC = '/assets/ui/hud-real/controls/square-socket-ornate.webp';
/** R-421: the ghost in an empty niche — the Stash's consumables glyph, desaturated: «a consumable goes here». */
const BAG_GHOST_SRC = '/assets/ui/hud-real/controls/stash-filter-icon-consumable-gemini.webp';
/** R-421: the bag row clears the well frame's bottom band (the rack used to). */
const BAG_PAD_B_U = PARTY_FRAME_U.y + 8;

/** A framed block (well): brass hairline, dark enamel fill. */
const wellStyle: React.CSSProperties = {
  position: 'relative',
  /* Gemini-generated frame (2026-11-21, Director «i componenti interni + curati»): fine brass double border + four corner flourishes,
   * sliced like the mockup's section boxes. Corners 130×105 of the 1024×254 source are kept, the straight edges stretch. */
  ...paintedBoxFrame({ y: u(44), x: u(55) }, u(2)),
  /* WELL recipe — rebalanced toward TEAL (OB-7 app-1, Director 2026-11-21: «troppo nero in proporzione»; was
   * ~80% black / 20% green): the green glow band widens (0–30% / 70–100%, was 16%/84%) and the core lifts
   * toward nero-teal. Saturated emerald stays for accents only (Outbound segment, CTA, gems). */
  /* R-378 rev7 (Director 2026-11-25): «marmo vellutato» C3 — the field marble shows through a MINIMAL veil
   * (12%→22%) so the veins read clearly («le venature devono essere + visibili»); emerald top glow keeps the
   * wells in the teal family, deep bottom vignette keeps them nocturnal, gold rim light on the top inner edge
   * strengthens the brass frame. Supersedes rev6 «velluto+vignettatura» (pure gradients, no art — too weak,
   * «debolucci»); the marble-veiled direction rejected in round 1 («troppo nero» at 45-62% veil) is what the
   * Director chose once the veil dropped to minimum. */
  /* R-421 (Director 2026-12-02 «Ricomposto va bene»): the wells wear the SAME marble as the Roster/Stash basins (R-420) —
   *  same stone lift (baked into ground-lifted.webp, scripts/hud-real/build-marble-lifted.py), same vein scale, same top
   *  light token — so the HUD has one material, not two. Supersedes the rev7 C3 veil above for the fill only. */
  background: wellMarble(30, 12),
  boxShadow: 'inset 0 1px 0 rgba(255,222,140,.30), inset 0 0 0 1px rgba(46,150,108,.5), inset 0 0 24px rgba(34,140,96,.42), inset 0 -16px 34px rgba(0,0,0,.58)',
};

/** The % readout (Director 2026-11-20: a big number beside the emblem). Pending → a muted dash, same height. */
const BigPct: React.FC<{ pct?: number; tone: 'danger' | 'gold' | 'success'; label: string; testId: string; leading?: React.ReactNode; size?: number }> = ({ pct, tone, label, testId, leading, size = 66 }) => {
  const color = tone === 'danger' ? C.bordeaux : tone === 'success' ? C.success : C.goldHi;
  const known = pct != null;
  return (
    <span
      data-testid={known ? testId : `${testId}-pending`}
      role={known ? 'img' : undefined}
      aria-label={known ? label : undefined}
      aria-hidden={known ? undefined : true}
      title={known ? label : undefined}
      style={{ display: 'inline-flex', alignItems: 'center', gap: u(8), fontFamily: CINZEL, fontSize: fzMin(size), fontWeight: 700, letterSpacing: '0.02em', lineHeight: 1, color: known ? color : C.muted, opacity: known ? 1 : 0.55, textShadow: '0 1px 3px rgba(0,0,0,.85)', whiteSpace: 'nowrap' }}
    >
      {leading}
      {known ? `${Math.round(pct as number)}%` : '—'}
    </span>
  );
};

/** Level scale as lit/dimmed emblems: `level` of `max` lit (the small copy of the well's emblem), the rest dimmed.
 *  Shared by risk (skulls) and reward (chests — OB-7 app-5: «5 simboli anche lui»). */
/*  R-421 (Director 2026-12-02 «Forzieri + oro piccolo»): `size` (u) and `mirrored` — the chest scale on the reward side
 *  lights from the big chest outwards (right → left), mirroring the skulls that light from the big skull. */
const EmblemLevel: React.FC<{ src: string; level?: number; max: number; label: string; testId: string; dataAttr: string; size?: number; mirrored?: boolean }> = ({ src, level, max, label, testId, dataAttr, size = 44, mirrored = false }) => (
  <span data-testid={testId} role="img" aria-label={label} title={label} data-level={level ?? 0} style={{ display: 'inline-flex', flexDirection: mirrored ? 'row-reverse' : 'row', gap: u(5), alignItems: 'center' }}>
    {Array.from({ length: max }, (_, i) => (
      <img key={i} src={src} alt="" draggable={false} {...{ [dataAttr]: i < (level ?? 0) ? 'on' : 'off' }} style={{ width: u(size), height: u(size), objectFit: 'contain', filter: i < (level ?? 0) ? 'none' : 'grayscale(1) brightness(.55)', opacity: i < (level ?? 0) ? 1 : 0.4 }} />
    ))}
  </span>
);

/* R-421: the journey pill (journey-pill-keyed.webp) and its JOURNEY_CENTERS left /game with the one-line strip. */

/** Journey: the leg shown lit (the mockup lights Outbound) and the engraved glyph of each leg (outbound / on site / return).
 *  R-378 rev3 (Director 2026-11-24 «le icone del viaggio sono brutte, guarda il mockup»): painted engraved-gold
 *  glyphs generated by Gemini (sheet `.mw/specs/expedition-ui/refs/icon-journey-glyphs.png`, slices
 *  journey-ico-* in the cassetto spec) — compass rose for the march out, crossed swords on site,
 *  chasing arrows for the way back. They replace the flat hand-drawn SVG glyphs. */
const ACTIVE_LEG = 0;
const LEG_ICONS = ['journey-ico-outbound.webp', 'journey-ico-atsite.webp', 'journey-ico-return.webp'];

/** Vignette geometry (design units): the picture starts just under the north bar's centre line and its top-left corner is a quarter circle of radius CORNER_R. */
const VIGNETTE_TOP = 22;
const VIGNETTE_H = 262;
const CORNER_R = 130;

/** A row that scrolls sideways under the shared engraved band — NOT arrow buttons (Director 2026-11-21: «non voglio pulsanti per andare a
 *  destra o sinistra, ma la barra come hanno già roster e stash»). The band lives in the positioned ancestor; hidden while the row fits.
 *  R-378 (Director 2026-11-24 «la barra … occupa troppo spazio, falla + piccola (meno spessa)»): the cassetto's bands run slimmer
 *  than the shared 14 px — `CASSETTO_BAND_PX`. */
const CASSETTO_BAND_PX = 8;
const BandedRow: React.FC<{ attrs?: Record<string, string>; rowStyle: React.CSSProperties; autoFade?: boolean; children: React.ReactNode }> = ({ attrs, rowStyle, autoFade = false, children }) => {
  const ref = React.useRef<HTMLDivElement>(null);
  /* R-378 rev3-cont. (Director 2026-11-24 «il primo a sinistra sia sempre completamente visibile»): the edge
   *  fade tracks the scroll position — at rest the LEFT seat paints fully (no left fade); the left fade
   *  appears only once there is real overflow on that side, the right fade only while more seats follow. */
  const [mask, setMask] = React.useState<string>();
  const updateMask = React.useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const atL = el.scrollLeft <= 1;
    const atR = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
    setMask(`linear-gradient(90deg, ${atL ? '#000 0%' : 'transparent 0%, #000 9%'}, ${atR ? '#000 100%' : '#000 91%, transparent 100%'})`);
  }, []);
  React.useEffect(() => {
    if (!autoFade) return;
    const el = ref.current;
    if (!el) return;
    updateMask();
    el.addEventListener('scroll', updateMask, { passive: true });
    const ro = new ResizeObserver(updateMask);
    ro.observe(el);
    return () => { el.removeEventListener('scroll', updateMask); ro.disconnect(); };
  }, [autoFade, updateMask]);
  React.useEffect(() => { if (autoFade) updateMask(); }); /* re-check after every render — content may swap */
  return (
    <>
      <div ref={ref} data-hud-scroll-band="" {...attrs} style={{ overflowX: 'auto', overflowY: 'hidden', ...rowStyle, ...(autoFade && mask ? { WebkitMaskImage: mask, maskImage: mask } : {}) }}>{children}</div>
      <HudScrollBandX scrollRef={ref} heightPx={CASSETTO_BAND_PX} />
    </>
  );
};

/** Party seats, THREE visible at a time, bigger (Director 2026-11-20); the rest scroll sideways under the band.
 *  V2 (R-374): all-`u()` geometry (scales with the column, no `zoom`) and a soft mask on the scroller edges so a
 *  clipped seat fades instead of hard-cutting — the overflow affordance the audit asked for.
 *  OB-7 app-7 (Director 2026-11-21): «le proporzioni vanno ritoccate» — seats slimmed 230→205 u, peek 105→80 u;
 *  R-378 (Director 2026-11-24 «gli slot pg sn troppo grandi e toccano il frame»): 205→170 u, peek 80→62 u;
 *  R-378 cont. (Director 2026-11-24 «proporzione automatica»): the constants moved above — the window is the
 *  seats actually present (a peek only when one overflows) capped by the well interior, so the dead side
 *  space is gone at every party size. */
const PartyScroller: React.FC<{ windowU: number; children: React.ReactNode }> = ({ windowU, children }) => (
  <div data-cassetto-party-scroller="" style={{ position: 'relative', display: 'flex', justifyContent: 'center' }}>
    <BandedRow
      attrs={{ 'data-cassetto-party-scroll': '' }}
      autoFade
      rowStyle={{
        width: u(windowU + 2 * PARTY_HALO_U),
        padding: `${u(20)} ${u(PARTY_HALO_U)} ${u(30)}`,
        boxSizing: 'border-box',
      }}
    >
      {/* R-421: `overflow-x: clip` — the shared hud64 seat carries an invisible layer ~45% wider than the seat; on the
       *  LAST seat it stuck out of the grid and made the row scroll (band shown) although every seat fit. clip keeps
       *  the scrollable width = the seats, and (unlike hidden) leaves the vertical axis visible for the halo. */}
      <div style={{ width: 'max-content', overflowX: 'clip' }}>{children}</div>
    </BandedRow>
  </div>
);

export const HudRealCassettoV2: React.FC<HudRealCassettoV2Props> = ({
  quest, slots, onSlotClick, onSlotClear, suppressedResidentIds, onSlotPhaseChange, loadout, canSend = true, disabledReason, onConfirm, onClose,
}) => {
  const { t } = useTranslation('idleVillage');
  const spec = useCassettoColumnSpec();

  /* The rendered column width in px — drives `--cassetto-seat-scale` (R-378 cont.: the seat visual
   * is a fixed-64px assembly scaled to `PARTY_SLOT_U` of the column, i.e. the "proporzione automatica"). */
  const [columnPx, setColumnPx] = React.useState(() => cassettoColumnWidthFor(spec, window.innerHeight));

  /* The docked drawer publishes the screen width it occupies (`aspect × viewportHeight`, capped) into the shared insets ledger;
   * unmount restores 0 (INV-4). */
  React.useEffect(() => {
    const publish = useGameLayoutInsets.getState().publish;
    const update = () => {
      const w = cassettoColumnWidthFor(spec, window.innerHeight);
      setColumnPx(w);
      publish({ right: Math.round(w) });
    };
    update();
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('resize', update);
      publish({ right: 0 });
    };
  }, [spec]);

  /* The scroller window: the seats actually present (a peek sliver only when one overflows), capped by the
   * well interior — no dead side space at any party size. */
  const partyWindowU = Math.min(
    PARTY_INTERIOR_U,
    slots.length * PARTY_SEAT_U + Math.max(0, slots.length - 1) * PARTY_GAP_U + (slots.length > PARTY_VISIBLE ? PARTY_PEEK_U : 0),
  );

  /* INV:cassetto-close — Esc (and a click on the map, below) closes (same handler, same discard semantics owned by the adapter). Ignored when
   * another handler already took the key (an open roster/stash menu) or while typing. No onClose → Esc is inert. */
  React.useEffect(() => {
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
      onClose();
    };
    /* Director 2026-11-20: no × — the planner closes when you CLICK THE MAP outside it. Only a real click on the map canvas counts:
     * a pan/drag (moved > 6 px or held > 500 ms) does not, nor does anything inside the cassetto, the floating panels, a POI marker
     * or another HUD surface (those are DOM, the map is the only <canvas> under them). The adapter owns the discard (same as Esc). */
    let down: { x: number; y: number; t: number } | null = null;
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, t: Date.now() }; };
    const onUp = (e: PointerEvent) => {
      const d = down; down = null;
      if (!d || e.button !== 0) return;
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || Date.now() - d.t > 500) return;
      const target = e.target as HTMLElement | null;
      if (!(target instanceof HTMLCanvasElement) || target.closest('[data-hudreal-cassetto]')) return;
      onClose();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
    };
  }, [onClose]);

  const cap = CASSETTO_LAYOUT_CONFIG.drawer.widthMaxPxExtracted;

  return (
    <div
      data-hudreal-cassetto=""
      style={{
        position: 'absolute', inset: 0,
        display: 'flex', alignItems: 'stretch', justifyContent: 'flex-end',
        fontFamily: '"Cardo", serif', color: C.ink,
        filter: `drop-shadow(${C.shadow})`,
        pointerEvents: 'none',
      }}
    >
      <style>{RACK_SCOPED_CSS}</style>
      {/* `cqw` resolves against the nearest ANCESTOR container: the outer box is the container (width), the inner box carries the
       *  `u()`-sized padding. */}
      <div
        data-cassetto-column=""
        style={{
          position: 'relative',
          width: `min(${spec.aspect} * 100vh, ${cap}px)`,
          containerType: 'inline-size',
          pointerEvents: 'auto',
          overflow: 'hidden',
          ['--cassetto-seat-scale' as string]: (PARTY_SLOT_U * columnPx) / (HUD64_DOM_PX * DESIGN_W),
        }}
      >
        {/* enamel field — starts under the rail, NOT at the column edge (no bar left of the frame). The frame pieces carry
         *  their own painted emerald backing baked INTO the lattice gaps (fix-joint-shards.py pass 5), so no DOM rectangle
         *  may sit under them — a backing rect pokes outside the organic silhouette as a coloured corner
         *  (Director 2026-11-21 quinquies: «un angolo colorato invece di essere ritagliato … eliminarlo e basta»). */}
        {/* mask on the left edge: the enamel's straight left boundary shows through the lattice gaps as a flat
         *  dark rectangle running the full column height («il rettangolo … sia sopra che sotto», Director 2026-11-21).
         *  Fading it in under the opaque ornament removes the hard line — same fix as the vignette's left edge. */}
        <div aria-hidden style={{ position: 'absolute', left: u(36), right: 0, top: 0, bottom: 0,
          /* BAPTIZED (Director 2026-11-22 «battezzo»): the OUTER field is BLACK — heavy nero veil over the
           *  marble texture («cornice oro su velluto nero con cammei verdi»); inner frames/wells keep their
           *  own enamel fills — do NOT darken them (ruling: «non dentro i frame interni»). */
          background: `linear-gradient(rgba(3,5,5,.86), rgba(3,5,5,.86)), url(${PAINTED_PIECES.ground.src}) center / cover no-repeat, #060807`,
          pointerEvents: 'none',
          WebkitMaskImage: `linear-gradient(90deg, transparent 0, #000 ${u(120)})`, maskImage: `linear-gradient(90deg, transparent 0, #000 ${u(120)})` }} />
        <div
          style={{
            position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            /* V2 (R-374 rev2 → OB-7 app-2 «troppo vicini al frame a sinistra, spazio vuoto a destra»): the whole
             * shared axis shifts RIGHT — padL 148 u gives ~47 u clearance past the rail's right edge (~101 u)
             * and padR 52 u tightens the dead space on the right; the content column (148..972) centres on
             * u560, the perceived enamel-card axis the CTA shares. */
            paddingLeft: u(PAD_L_U), paddingRight: u(PAD_R_U), paddingBottom: u(CTA_H + CTA_BOTTOM_GAP + 30),
            boxSizing: 'border-box',
          }}
        >
          {/* ---------- painted frame (sliced from the golden) ---------- */}
          {/* LEFT FRAME + NORTH/SOUTH BARS — Gemini-generated corners (Director 2026-11-21: the old pieces were cropped from the golden at a
           *  fixed width and carried cut leaves and button remains). TL corner (rounded arc over the painting + bar), bottom corner = the top corner flipped vertically (rounded arc into the rim, no curl),
           *  a folded mid rail between them; the bar / rim run to the right edge INSIDE the corner images (last columns replicated), so no seam. Scale FRAME_S u per source px. */}
          <div aria-hidden style={{ position: 'absolute', left: u(FRAME_LEFT), top: u(FRAME_TL_H - FRAME_OV), bottom: u(FRAME_BL_H - FRAME_OV), width: u(205 * FRAME_S), backgroundImage: `url(${ASSET}/rail-mid-fold.webp)`, backgroundRepeat: 'no-repeat', backgroundSize: '100% 100%', pointerEvents: 'none' }} />
          <img aria-hidden alt="" draggable={false} src={`${ASSET}/frame-corner-tl.webp`} style={{ position: 'absolute', left: u(FRAME_LEFT), top: 0, width: u(1447 * FRAME_S), height: u(520 * FRAME_S), pointerEvents: 'none', zIndex: 3 }} />
          <img aria-hidden alt="" draggable={false} src={`${ASSET}/frame-corner-tl.webp`} style={{ position: 'absolute', left: u(FRAME_LEFT), bottom: 0, width: u(1447 * FRAME_S), height: u(520 * FRAME_S), transform: 'scaleY(-1)', pointerEvents: 'none', zIndex: 3 }} />

          {/* ---------- quest-banner: vignette + title + briefing ---------- */}
          <div data-block="quest-banner" style={{ display: 'contents' }}>
            {/* Vignette: FIXED height in the golden's proportion (936×262 → a wide strip), thin champagne frame under it. A quest with its
             *  own cover art is cropped to the same strip (centre). */}
            {/* Vignette, NO frame (Director 2026-11-21 «Remove frame»). The mockup's top-left is ROUNDED — the rail's gold arm sweeps over the
             *  painting — so the picture gets the same quarter-circle corner and a gold arc along it (Director: «dobbiamo ottenere quell'effetto
             *  invece di questo squadrato»). The painting runs to the right edge, sits under the north frame bar and dissolves into the panel
             *  at the bottom (mask); the title cartouche below carries the first border. */}
            {/* marginLeft -50: the picture starts under the opaque vine cluster and fades in, so its straight left edge
             *  never coincides with a see-through notch of the corner — a hard edge there reads as a coloured square
             *  («quel quadrato», Director 2026-11-21). V2 (R-374): marginRight pushed to -30 so the right edge of the
             *  vignette reaches the screen edge instead of hard-cutting ~8 px short (audit F7). */}
            <div data-cassetto-vignette-frame="" style={{ position: 'relative', flex: '0 0 auto', marginTop: u(VIGNETTE_TOP), marginLeft: u(-50), marginRight: u(-30),
              WebkitMaskImage: `linear-gradient(90deg, transparent 0, #000 ${u(70)})`, maskImage: `linear-gradient(90deg, transparent 0, #000 ${u(70)})` }}>
              <div style={{ position: 'relative', height: u(VIGNETTE_H), overflow: 'hidden', borderTopLeftRadius: u(CORNER_R),
                WebkitMaskImage: 'linear-gradient(180deg, #000 0%, #000 74%, transparent 100%)', maskImage: 'linear-gradient(180deg, #000 0%, #000 74%, transparent 100%)' }}>
                <img
                  alt="" aria-hidden draggable={false}
                  data-cassetto-vignette=""
                  src={quest.vignette ?? `${ASSET}/vignette.webp`}
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: quest.vignette ? 'center 18%' : 'left top',
                    /* the mockup's painting is luminous (mean luma ~92); the quest cover arts are dark forests (~58) → lift them so the head of the column reads bright */
                    filter: 'brightness(1.55) contrast(1.06) saturate(1.15)' }}
                />
                {/* soft daylight bloom */}
                <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 22%, rgba(255,238,170,.22), transparent 62%)' }} />
              </div>
            </div>
            {/* Title + briefing, FREE-FLOATING on the enamel (R-378, Director 2026-11-24: «la parte del titolo e
             *  flavour text nn m piace cm è resa» — the boxed cartouche is gone). The engraved title runs between
             *  two hairline rules that taper into the dark, the golden's gem ornament divides title from
             *  briefing, and the flavour text breathes without a frame. */}
            <div data-cassetto-cartouche="" style={{ position: 'relative', flex: '0 0 auto', marginTop: u(2), marginBottom: u(6), padding: `0 ${u(28)}`, textAlign: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: u(18) }}>
                <span aria-hidden style={{ flex: '1 1 0', height: u(2), background: `linear-gradient(90deg, transparent, ${C.gold}aa)` }} />
                <div style={{ fontFamily: CINZEL, fontSize: fzMin(46), fontWeight: 700, lineHeight: 1.05, letterSpacing: '0.06em', textTransform: 'uppercase', whiteSpace: 'nowrap',
                  /* HUD gold (the «Day 1» ink, measured (243,225,147)) as a lit gradient — the mockup's title is warm gold (252,235,139) */
                  background: 'linear-gradient(180deg, #fff3b4 0%, #f3e193 45%, #dcb857 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
                  filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.85))' }}>
                  {quest.title}
                </div>
                <span aria-hidden style={{ flex: '1 1 0', height: u(2), background: `linear-gradient(90deg, ${C.gold}aa, transparent)` }} />
              </div>
              {/* R-421 (Director 2026-12-02 «piccola imperfezione tra il titolo e la descrizione»): `-clean` drops the
               *  detached brass fleck the golden slice carried top-right (scripts/hud-real/clean-cart-gem-speck.py). */}
              <img aria-hidden alt="" draggable={false} src={`${ASSET}/cart-gem-clean.webp`} style={{ display: 'block', width: u(128), height: 'auto', margin: `0 auto`, pointerEvents: 'none' }} />
              <p style={{ margin: `${u(-4)} auto 0`, maxWidth: '96%', fontStyle: 'italic', fontSize: fzMin(36), lineHeight: 1.32, color: C.briefing, textShadow: '0 1px 2px rgba(0,0,0,.7)', textWrap: 'balance' }}>
                {quest.briefing}
              </p>
            </div>
          </div>

          {/* ---------- party-slots (+ supplies) ----------
           *  R-421 (Director 2026-12-02 «Ricomposto va bene»): the party is the protagonist well — every seat of the quest
           *  visible, the first empty one breathing (RACK_SCOPED_CSS) — and the supplies live in the SAME well under a hairline,
           *  no longer a well of their own. */}
          <div data-block="party-slots" style={{ ...wellStyle, marginTop: u(18), flex: '1 1 auto', display: 'flex', flexDirection: 'column', justifyContent: 'space-evenly', minHeight: u(200) }}>
            {/* R-421: the side pad gives PARTY_HALO_U back to the scroller's own halo padding — the seats stay at PARTY_PAD_X_U from the well edge. */}
            <div data-cassetto-rack="" style={{ padding: `${u(PARTY_PAD_T_U)} ${u(PARTY_PAD_X_U - PARTY_HALO_U)} ${u(PARTY_PAD_B_U)}` }}>
              <PartyScroller windowU={partyWindowU}>
                <ResidentSlotRack
                  slots={slots}
                  layout="detail"
                  slotSize={36}
                  slotMaterial="hud-gold"
                  slotVariant="hud64"
                  bezelPreset="draghiGlifo"
                  onSlotClick={onSlotClick}
                  onSlotClear={onSlotClear}
                  suppressedResidentIds={suppressedResidentIds}
                  onSlotPhaseChange={onSlotPhaseChange}
                  enableSlotSwap
                />
              </PartyScroller>
            </div>
            <span aria-hidden data-cassetto-party-rule="" style={{ display: 'block', flexShrink: 0, height: 1, margin: `0 ${u(110)}`, background: `linear-gradient(90deg, transparent, ${C.gold}8c, transparent)` }} />

            {/* ---------- bag-slots: SUPPLIES — the Stash's sockets, a ghost consumable in each empty one (R-421) ---------- */}
            <div data-block="bag-slots" style={{ position: 'relative', flexShrink: 0, paddingBottom: u(BAG_PAD_B_U) }}>
              <BandedRow attrs={{ 'data-cassetto-bag-scroll': '' }} rowStyle={{ display: 'flex', padding: `${u(30)} ${u(PARTY_PAD_X_U)} ${u(12)}` }}>
                {loadout && (
                  <div data-cassetto-bag="" style={{ display: 'flex', gap: u(22), alignItems: 'center', margin: '0 auto', flexShrink: 0 }}>
                    {loadout.slots.map((slot, i) => (
                      <span
                        key={i}
                        data-testid={`bag-slot-${i}`}
                        data-bag-socket=""
                        style={{
                          width: u(112), height: u(112), flexShrink: 0,
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          borderRadius: u(16),
                          backgroundImage: `url(${BAG_SOCKET_SRC})`, backgroundPosition: 'center', backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat',
                        }}
                      >
                        {slot ? (
                          <button
                            type="button"
                            data-testid={`loadout-item-${slot.id}`}
                            data-bag-slot-index={i}
                            aria-label={t('questExpedition.bag.removeSlot', { item: slot.label })}
                            title={slot.label}
                            onClick={() => loadout.onReleaseItem(slot.id)}
                            style={{ padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex' }}
                          >
                            <StashItemTile icon={slot.icon} qty={slot.qty} size={46} iconSize={26} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-testid={`bag-slot-empty-${i}`}
                            aria-label={t('questExpedition.bag.emptySlot', { index: i + 1 })}
                            onClick={(e) => loadout.onOpenStash(e.currentTarget)}
                            style={{ width: '100%', height: '100%', padding: 0, border: 'none', background: 'transparent', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <img aria-hidden alt="" draggable={false} data-bag-ghost="" src={BAG_GHOST_SRC} style={{ width: u(60), height: u(60), filter: 'grayscale(1) sepia(.35) brightness(.85)', opacity: 0.38 }} />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </BandedRow>
            </div>
          </div>

          {/* ---------- journey-strip: ONE thin line (R-421, Director 2026-12-02 «Ricomposto va bene») ----------
           *  The journey is fixed information, not a choice: it drops its well and the painted pill for a hairline-ruled strip —
           *  each leg's engraved glyph (R-378 rev3) + its days, emerald joints, «= total» last. The leg name moves to the
           *  tooltip/accessible name. Supersedes the 2026-11-21 pill strip for /game. */}
          <div data-block="journey-strip" style={{ marginTop: u(16), padding: `${u(14)} ${u(16)}`, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: u(20), borderTop: `1px solid ${C.gold}59`, borderBottom: `1px solid ${C.gold}59` }}>
            {quest.legs.map((leg, i) => {
              const days = typeof leg.days === 'number' ? t('gameFrame.cassetto.legDays', { count: leg.days }) : leg.days;
              return (
                <React.Fragment key={i}>
                  {i > 0 && <i aria-hidden data-journey-joint="" style={{ width: u(11), height: u(11), flexShrink: 0, transform: 'rotate(45deg)', background: 'linear-gradient(135deg, #8dffc6, #1f8a5a)', boxShadow: '0 0 5px rgba(63,191,134,.75)' }} />}
                  <span data-testid={`cassetto-leg-${i}`} title={`${leg.label} — ${days}`} aria-label={`${leg.label}: ${days}`} style={{ display: 'inline-flex', alignItems: 'center', gap: u(10), whiteSpace: 'nowrap' }}>
                    <img aria-hidden alt="" draggable={false} src={`${ASSET}/${LEG_ICONS[i] ?? 'journey-ico-atsite.webp'}`} style={{ width: u(51), height: u(51), objectFit: 'contain', filter: i === ACTIVE_LEG ? 'brightness(1.12) drop-shadow(0 0 6px rgba(255,235,150,.5)) drop-shadow(0 1px 2px rgba(0,0,0,.8))' : 'drop-shadow(0 1px 2px rgba(0,0,0,.8))' }} />
                    <span data-testid={`cassetto-leg-days-${i}`} aria-hidden style={{ fontFamily: CINZEL, fontSize: fzMin(26), fontWeight: 700, letterSpacing: '0.04em', color: i === ACTIVE_LEG ? '#fff6cf' : C.goldInk, textShadow: '0 1px 3px rgba(0,0,0,.9)' }}>{days}</span>
                  </span>
                </React.Fragment>
              );
            })}
            {quest.totalDays != null && (
              <span data-testid="cassetto-journey-total" aria-label={t('gameFrame.cassetto.journeyTotal', { count: quest.totalDays })} style={{ fontFamily: CINZEL, fontSize: fzMin(26), fontWeight: 700, letterSpacing: '0.08em', color: C.title, whiteSpace: 'nowrap', textShadow: '0 1px 3px rgba(0,0,0,.9)' }}>
                = {t('gameFrame.cassetto.legDays', { count: quest.totalDays })}
              </span>
            )}
          </div>

          {/* ---------- risk-rewards: ONE «stake» well (R-421, Director 2026-12-02 «Ricomposto va bene, ma % di morte e % di
           *  successo devono essere mostrate») ----------
           *  Risk and reward face each other in a single well — skull left, chest right (mirrored), a gold hairline with an
           *  emerald gem between them. Both % readouts stay (death % over the skull scale, victory % over the concrete reward);
           *  before the sim answers they keep the muted dash of 2026-11-20. No labels (OB-7 app-5), no chest scale (R-378). ---------- */}
          <div data-block="risk-rewards" data-cassetto-stake="" style={{ ...wellStyle, background: wellMarble(60, 55), marginTop: u(16), display: 'flex', alignItems: 'stretch', flexShrink: 0 }}>
            <div data-testid="cassetto-risk-well" data-risk-state={quest.riskPending ?? 'ready'} style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: u(12), padding: `${u(38)} ${u(8)} ${u(28)} ${u(20)}` }}>
              <img src={`${ASSET}/skull.webp`} alt="" draggable={false} style={{ width: u(116), height: u(116), flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: u(10), alignItems: 'flex-start', minWidth: 0 }}>
                <BigPct pct={quest.deathPct} tone="danger" testId="cassetto-death-pct" size={48} label={t('questExpedition.forecast.death', { pct: Math.round(quest.deathPct ?? 0) })} />
                <EmblemLevel src={`${ASSET}/skull.webp`} level={quest.riskPending ? undefined : quest.riskLevel} max={quest.riskLevelMax ?? 4} testId="cassetto-risk-value" dataAttr="data-skull" label={`${t('gameFrame.cassetto.risk', 'Risk')}: ${quest.riskPending === 'computing' ? '…' : quest.riskLabel}`} />
              </div>
            </div>
            <span aria-hidden data-cassetto-stake-divider="" style={{ position: 'relative', flexShrink: 0, width: 1, margin: `${u(44)} 0 ${u(34)}`, background: `linear-gradient(180deg, transparent, ${C.gold}b3, transparent)` }}>
              <i style={{ position: 'absolute', left: '50%', top: '50%', width: u(14), height: u(14), transform: 'translate(-50%, -50%) rotate(45deg)', background: 'linear-gradient(135deg, #8dffc6, #1f8a5a)', boxShadow: '0 0 6px rgba(63,191,134,.8)' }} />
            </span>
            <div data-testid="cassetto-reward-well" style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'row-reverse', alignItems: 'center', gap: u(12), padding: `${u(38)} ${u(20)} ${u(28)} ${u(8)}` }}>
              <img src={`${ASSET}/chest.webp`} alt="" draggable={false} style={{ width: u(116), height: u(116), flexShrink: 0 }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: u(10), alignItems: 'flex-end', minWidth: 0 }}>
                {/* R-421 «Forzieri + oro piccolo»: row 1 = the concrete gold, small, beside the victory %; row 2 = the chest scale
                 *  (authored tier, lit from the big chest outwards) — the mirror of % over skulls on the risk side. */}
                <div style={{ display: 'flex', alignItems: 'center', gap: u(12) }}>
                  {/* the concrete reward, small — readable at a glance, `title` carries the detail */}
                  <div data-testid="cassetto-reward-items" role="group" aria-label={t('gameFrame.cassetto.reward', 'Reward')} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: u(6) }}>
                    {quest.rewards.map((r) => (
                      <span key={r.icon} data-reward-chip="small" title={`${r.qty} ${r.icon}`} style={{ display: 'inline-flex', alignItems: 'center', gap: u(4), padding: `${u(3)} ${u(8)}`, borderRadius: u(5), border: `1px solid ${C.gold}59`, background: 'rgba(4,40,30,.42)', fontFamily: CINZEL, fontSize: fzMin(22), fontWeight: 700, color: C.goldInk, textShadow: '0 1px 2px rgba(0,0,0,.85)', whiteSpace: 'nowrap' }}>
                        <img src={`/assets/ui/resources/res-${r.icon}-64.webp`} alt="" style={{ width: u(24), height: u(24) }} draggable={false} />
                        {r.qty}
                      </span>
                    ))}
                  </div>
                  <BigPct pct={quest.successPct} tone="success" testId="cassetto-success-pct" size={48} label={t('questExpedition.forecast.reward', { pct: Math.round(quest.successPct ?? 0) })} leading={<img src={`${ASSET}/laurel.webp`} alt="" aria-hidden draggable={false} data-laurel="" style={{ width: u(46), height: u(46), flexShrink: 0, opacity: quest.successPct != null ? 1 : 0.4 }} />} />
                </div>
                <EmblemLevel src={`${ASSET}/chest.webp`} level={quest.rewardLevel} max={quest.rewardLevelMax ?? 5} size={38} mirrored testId="cassetto-reward-level" dataAttr="data-chest" label={`${t('gameFrame.cassetto.reward', 'Reward')}: ${quest.rewardLevel ?? 0}/${quest.rewardLevelMax ?? 5}`} />
              </div>
            </div>
          </div>

          {/* ---------- launch-cta: inline reason + the CONFIRM button ---------- */}
          <div data-block="launch-cta" style={{ display: 'contents' }}>
            {!canSend && disabledReason && (
              /* Director 2026-11-22 («togli le scritte party incomplete ecc.»): the reason is NOT painted —
               * supersedes OB-7 iss-a «motivo-visibile». It stays in the DOM sr-only so `aria-describedby`
               * still announces it to screen readers. INV-2 «motivo inline visibile» amended by ruling. */
              <div
                id="cassetto-confirm-reason"
                data-testid="cassetto-confirm-reason"
                className="sr-only"
              >
                {disabledReason}
              </div>
            )}
            <button
              type="button"
              data-testid="cassetto-confirm"
              onClick={onConfirm}
              disabled={!canSend}
              aria-label={t('gameFrame.cassetto.confirm', 'CONFIRM')}
              aria-describedby={!canSend && disabledReason ? 'cassetto-confirm-reason' : undefined}
              style={{
                position: 'absolute', left: u(CTA_CENTER_U - CTA_W / 2), bottom: u(CTA_BOTTOM_GAP), width: u(CTA_W), height: u(CTA_H),
                padding: 0, border: 'none', background: 'transparent',
                /* R-378 rev4 (Director 2026-11-25): the «grey no-entry hand» — the hover itself says the plaque is not clickable. */
                cursor: canSend ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                /* centre the label on the lacquer BODY, not on the image: measured on cta-plaque.webp the body centre is 29 px below / 7.5 px right of the image centre (crest above, asymmetric tips) → pad = 2×offset */
                paddingTop: u(CTA_H * 0.152), paddingLeft: u(CTA_W * 0.01),
              }}
            >
              <img aria-hidden alt="" draggable={false} src={`${ASSET}/cta-plaque.webp`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
              {/* enamel-only layer: the state filters hit the lacquer and leave the brass gold (Director 2026-11-21: the disabled plaque looked dead) */}
              <img className="confirm-art" aria-hidden alt="" draggable={false} src={`${ASSET}/cta-plaque-enamel.webp`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
              {/* R-378 (Director 2026-11-24): when the plan is complete the plaque's jewels LIGHT UP — pulsing
               *  glows pinned on the three painted emeralds (left tip / crest / right tip of cta-plaque.webp,
               *  centres measured on the 1500×381 source). Disabled → nothing: the lit gems ARE the affordance. */}
              {canSend && (
                <span aria-hidden data-testid="cassetto-cta-jewels" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                  {CTA_JEWELS.map(([x, y, w, delay]) => (
                    <i key={`${x}-${y}`} className="cta-jewel" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%`, animationDelay: `${delay}s` }} />
                  ))}
                </span>
              )}
              <span className="confirm-text" style={{ position: 'relative', fontFamily: CINZEL, fontSize: fzMin(36), fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', whiteSpace: 'nowrap' }}>
                {t('gameFrame.cassetto.confirm', 'CONFIRM')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HudRealCassettoV2;
