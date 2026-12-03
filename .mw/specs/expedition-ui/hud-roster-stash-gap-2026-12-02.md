# R-417 / PLAN-142 — HUD Roster/Stash gap matrix

Date: 2026-12-03  
Reference: `refs/ref-hud-roster-stash-mockup-2026-12-02.jpg`  
Reference sha256: `c449eb383830...` (full digest in `refs/REGISTERED.md`)  
Input: Director mockup + GPT UI/HUD discussion. The GPT text is PROPOSAL/RESEARCH, not a decision source.

## Binding interpretation

- **No `X/Y`** means no capacity counters such as `3/4`, `10/15`, `32/50` in Roster or Stash chrome.
- HP values such as `195/195` and stock quantities such as `×3` remain legal.
- Item detail is an **anchored card** at the source cell. It is not a fixed inspector panel.
- `Use` is included, but it is exactly the same authority as clicking the cell: when a quest planner is bound, assign the item to the first free bag slot. It does not consume stock and does not invent a new gameplay verb.

## Roster matrix

| Mockup/GPT element | Already present | Gap / decision |
|---|---:|---|
| Painted panel in Stash family | Yes | Refine, do not rebuild |
| Portrait medallion + level | Yes | Keep |
| HP reading | Yes | Keep HP numbers |
| Second stat visible | Yes | Was semantically ambiguous (`ico-dot`); R-417 makes stamina explicit with bolt glyph + short localized label |
| Operational state | Partial | Non-active states are pips; R-417 gives the pip keyboard/hover meaning through HUD tooltip grammar |
| Selected/attention grammar | Partial | Deferred to polish pass; no multi-color alarm system |
| Header filter/sort controls | Yes | Icon-only controls need visible tooltip semantics; no new counter |
| `X/Y` roster capacity | No | Must never be introduced |

## Stash matrix

| Mockup/GPT element | Already present | Gap / decision |
|---|---:|---|
| 5-column painted grid | Yes | Keep |
| Painted object icons | Yes | Audit required because coverage is split between `QUEST_STASH.iconAsset` and emoji-keyed assets |
| Quantity badges | Yes | Legibility pass: dedicated badge, stronger backing, 14px numeral |
| Category filters | Yes | Icon-only filters need HUD tooltip meaning; no fake Resources/Materials taxonomy |
| Hover/focus detail | Basic tooltip only | R-417 rich anchored card: large icon, name, kind, stock, description, covered stats, action area |
| `Use` control | Missing | Implement as the same first-free-slot assign authority as cell click |
| Capacity `X/Y` | No | Must never be introduced |
| Fixed detail panel | No | Explicitly rejected in favor of anchored card |

## Non-goals

- No `X/Y` capacity counters.
- No mockup annotation panels (`Improvement Plan`, `Overall Assessment`).
- No consumption semantics for `Use`.
- No fake Resources/Materials categories until the item domain owns them.
- No map/top-chrome redesign in this plan.
- No foreground window for verification; witnesses are headless/background only.
