# R-417 / PLAN-142 T-007 — Stash item iconography audit

Date: 2026-12-03

## Inventory audited

`VILLAGE_STASH_CONFIG` stocks ten consumables:

| itemId | catalog icon key | rendered source | verdict |
|---|---|---|---|
| `quest_consumable_forza` | `axe` | `QUEST_STASH.iconAsset` → `item-club-128.webp` | painted, semantically acceptable as strength club |
| `quest_consumable_percezione` | `crosshair` | `QUEST_STASH.iconAsset` → `item-spyglass-128.webp` | painted, semantically correct |
| `quest_consumable_fumogeno` | `wind` | `QUEST_STASH.iconAsset` → `item-bomb-128.webp` | painted, semantically correct for smoke bomb |
| `quest_consumable_corda` | `cable` | `QUEST_STASH.iconAsset` → `item-rope-128.webp` | painted, semantically correct |
| `quest_consumable_cura` | `heart` | `QUEST_STASH.iconAsset` → `item-potion-red-128.webp` | painted, semantically correct |
| `quest_consumable_pozione` | `droplets` | `QUEST_STASH.iconAsset` → `item-flask-blue-128.webp` | painted, semantically correct |
| `quest_consumable_essenza` | `🧪` | emoji-keyed override → `item-flask-green-128.webp` | painted, semantically correct |
| `quest_consumable_talismano` | `🎒` | emoji-keyed override → `item-satchel-128.webp` | painted; acceptable object read, though “talisman” is weaker than the others |
| `quest_consumable_lama` | `🗡️` | emoji-keyed override → `item-dirk-128.webp` | painted, semantically correct |
| `quest_consumable_egida` | `🛡️` | emoji-keyed override → `item-aegis-128.webp` | painted, semantically correct |

## Result

- Every shelf item has a painted asset path today.
- No visible cell should use a colored emoji.
- The resolver still has engraved fallbacks for catalog-less/unknown consumers; that fallback is defensive, not the intended shelf look.
- One semantic watch item remains: `quest_consumable_talismano` is rendered as a satchel. It is acceptable for the current shelf but is the first candidate for a dedicated painted talisman if the item survives into the real domain model.

## Permanent regression

`tests/unit/idleVillage/villageStash.test.tsx` must assert that every visible shelf row contains art under `/assets/ui/hud-real/stash-icons/`; this catches accidental regressions to glyph/emoji fallbacks.
