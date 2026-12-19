# Cuatro Filas

A single-player four-row Clock Solitaire game built for the **40-card Baraja Española** (`4×9`) with an optional **52-card French deck** (`4×12`) toggle.

**Play live:** https://angulofr.github.io/cuatro-filas/

## How to Play

1. Cards are dealt face down in an alternating rhythm: 9 to Row 1, 1 to your hand — repeated for all 4 rows (`36` on the table, `4` in your hand).
2. Flip any face-down card from your hand.
3. If its suit hasn't been assigned yet, pick any unassigned row (`1–4`) to become that suit.
4. Place the card into its matching column and pick up the face-down card underneath.
   - In the 40-card Spanish deck: columns `1–7` are `1–7`, column `8` is **Sota (10)**, and column `9` is **Caballo (11)**.
5. **Rey (12) / King** cards have no spot — set them aside in **Kings Out** and flip another card from your hand.
6. **Win** by flipping every board card before all 4 Kings come out.

## Odds

Because hidden cards form random swap chains ending at the 4 Kings, you win if and only if no closed cycle traps face-down cards:

- **40-card Baraja Española (`4×9`):** `4 / 40 = 10.0%` (avg `28.8 / 36` flipped)
- **52-card French deck (`4×12`):** `4 / 52 ≈ 7.69%` (avg `38.4 / 48` flipped)

On a loss, click **Reveal Remaining** to inspect the closed cycle(s) that trapped the unflipped cards.

## Features

- Custom SVG **Baraja Española** (Oros, Copas, Espadas, Bastos) with traditional *pinta* border gaps and illustrated Sota, Caballo, and Rey cards
- Toggle between **40 · 4×9** (Spanish) and **52 · 4×12** (French)
- **EN / ES** language toggle
- Optional **Auto-Place** and **Auto-Play** helpers
- Keyboard shortcuts: `1–4` pick hand card / assign row, `Space` / `Enter` place, `R` reveal on loss, `N` new deal
- Synthesized Web Audio sound effects (no external audio assets)
- Persistent local statistics (`localStorage`)
