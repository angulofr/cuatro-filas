/* ==========================================================================
   cards.js — Procedural artisan SVG card renderer
   Supports:
     1) Baraja Española (40 cards: 1–7, 10 Sota, 11 Caballo, 12 Rey)
        with authentic pinta border gaps:
          Oros (Coins):   0 gaps per side
          Copas (Cups):   1 gap per side
          Espadas (Swords): 2 gaps per side
          Bastos (Clubs): 3 gaps per side
     2) French Deck (52 cards: A, 2–10, J, Q, K)
     3) Ornate symmetrical card back
   ========================================================================== */

(function (global) {
  'use strict';

  const SPANISH_SUITS = {
    oros: {
      id: 'oros',
      color: '#b87d14',
      accent: '#b4232c',
      soft: '#f5d273',
      gaps: 0,
      en: 'Coins',
      es: 'Oros',
      symbol: '🪙',
    },
    copas: {
      id: 'copas',
      color: '#a8222a',
      accent: '#c9942a',
      soft: '#e85d65',
      gaps: 1,
      en: 'Cups',
      es: 'Copas',
      symbol: '🏆',
    },
    espadas: {
      id: 'espadas',
      color: '#224f84',
      accent: '#b88628',
      soft: '#5c8ec7',
      gaps: 2,
      en: 'Swords',
      es: 'Espadas',
      symbol: '⚔',
    },
    bastos: {
      id: 'bastos',
      color: '#28643a',
      accent: '#7a4a24',
      soft: '#5ca36c',
      gaps: 3,
      en: 'Clubs',
      es: 'Bastos',
      symbol: '🌿',
    },
  };

  const FRENCH_SUITS = {
    spades: {
      id: 'spades',
      color: '#1b2430',
      accent: '#3b4a5e',
      soft: '#4f627a',
      en: 'Spades',
      es: 'Picas',
      char: '♠',
    },
    hearts: {
      id: 'hearts',
      color: '#b4232c',
      accent: '#e04f58',
      soft: '#ef767d',
      en: 'Hearts',
      es: 'Corazones',
      char: '♥',
    },
    diamonds: {
      id: 'diamonds',
      color: '#c23626',
      accent: '#e36738',
      soft: '#f0875b',
      en: 'Diamonds',
      es: 'Diamantes',
      char: '♦',
    },
    clubs: {
      id: 'clubs',
      color: '#1f362d',
      accent: '#355c4c',
      soft: '#4e806b',
      en: 'Clubs',
      es: 'Tréboles',
      char: '♣',
    },
  };

  /* Small single-suit vector emblem centered at (0,0), roughly 24x24 box */
  function spanishPip(suit, scale = 1, rotate = 0) {
    let body = '';
    if (suit === 'oros') {
      body = `
        <circle cx="0" cy="0" r="10.2" fill="url(#oroGrad)" stroke="#7c4f05" stroke-width="1.2"/>
        <circle cx="0" cy="0" r="7.5" fill="none" stroke="#8f5d08" stroke-width="0.7" stroke-dasharray="1.6 1.2"/>
        <path d="M0 -6 L1.9 -1.9 L6.2 0 L1.9 1.9 L0 6 L-1.9 1.9 L-6.2 0 L-1.9 -1.9 Z" fill="#a52328" opacity="0.88"/>
        <circle cx="0" cy="0" r="2.1" fill="#fde392" stroke="#7c4f05" stroke-width="0.7"/>
        <circle cx="-3.3" cy="-3.3" r="0.9" fill="#fff6cf" opacity="0.85"/>`;
    } else if (suit === 'copas') {
      body = `
        <path d="M-7 -9 L7 -9 C6.7 -2 4.3 1.4 1.6 2.1 L1.6 6.2 L5 7.4 L5 9.2 L-5 9.2 L-5 7.4 L-1.6 6.2 L-1.6 2.1 C-4.3 1.4 -6.7 -2 -7 -9 Z" fill="url(#copaGrad)" stroke="#681217" stroke-width="1.1" stroke-linejoin="round"/>
        <ellipse cx="0" cy="-9" rx="7" ry="1.8" fill="#f7d274" stroke="#681217" stroke-width="0.9"/>
        <path d="M-5.2 -5.5 C-3.2 -4.2 3.2 -4.2 5.2 -5.5" fill="none" stroke="#f9d87f" stroke-width="1.3"/>
        <circle cx="0" cy="3.6" r="1.4" fill="#f7d274" stroke="#681217" stroke-width="0.6"/>
        <ellipse cx="-2.4" cy="-2" rx="1" ry="2.2" fill="#ffbfc3" opacity="0.55"/>`;
    } else if (suit === 'espadas') {
      body = `
        <path d="M0 -11 L2.7 -5.5 L2.1 4.2 L-2.1 4.2 L-2.7 -5.5 Z" fill="url(#espadaGrad)" stroke="#132e4f" stroke-width="1" stroke-linejoin="round"/>
        <line x1="0" y1="-9.5" x2="0" y2="3.8" stroke="#e4eef9" stroke-width="0.9" opacity="0.85"/>
        <path d="M-6.4 4.2 C-4 2.7 4 2.7 6.4 4.2 L5.4 6 C3.4 5 -3.4 5 -5.4 6 Z" fill="#c69128" stroke="#5d3f08" stroke-width="0.9"/>
        <rect x="-1.4" y="5.5" width="2.8" height="3.8" rx="0.8" fill="#7c3e1d" stroke="#3c1b0a" stroke-width="0.8"/>
        <circle cx="0" cy="10.2" r="1.9" fill="#d9a438" stroke="#5d3f08" stroke-width="0.8"/>`;
    } else if (suit === 'bastos') {
      body = `
        <path d="M-2.8 -10.5 C-4.8 -8.2 -4.6 -2.5 -2.9 1.8 C-2.2 5 -1.8 8.2 -2 10.6 L2 10.6 C2.3 8 2.8 4.4 3.4 1 C4.7 -3.2 4.3 -8.4 1.8 -10.5 Z" fill="url(#bastoGrad)" stroke="#3e2410" stroke-width="1" stroke-linejoin="round"/>
        <path d="M-3.4 -4.5 C-6.2 -5.8 -7.8 -7.4 -7.2 -8.7 C-5.4 -9 -3.9 -7.4 -2.8 -6" fill="#2d7a45" stroke="#184526" stroke-width="0.7"/>
        <path d="M3.1 -2.2 C6 -3.8 7.5 -5.6 6.8 -6.9 C5.2 -7 3.7 -5.2 2.9 -3.9" fill="#358f51" stroke="#184526" stroke-width="0.7"/>
        <path d="M-2.4 2.5 C-5.4 1.5 -7 0.2 -6.6 -1 C-4.8 -1.3 -3.4 0.1 -2.2 1.2" fill="#2d7a45" stroke="#184526" stroke-width="0.7"/>
        <ellipse cx="0.2" cy="-7" rx="1.4" ry="0.9" fill="#3e2410" opacity="0.45"/>
        <ellipse cx="-0.4" cy="-1.2" rx="1.2" ry="0.7" fill="#3e2410" opacity="0.45"/>
        <ellipse cx="0.6" cy="4.2" rx="1.1" ry="0.7" fill="#3e2410" opacity="0.45"/>`;
    }
    return `<g transform="rotate(${rotate}) scale(${scale})">${body}</g>`;
  }

  function frenchPip(suit, scale = 1, rotate = 0) {
    let body = '';
    if (suit === 'spades') {
      body = `<path d="M0 -10.8 C-1.5 -6.5 -9.5 -2.2 -9.5 3.2 C-9.5 6.8 -6.4 8.5 -3.6 7.4 C-2.2 6.9 -1.3 5.7 -1 4.6 C-1 7.2 -2 9.4 -4 10.6 L4 10.6 C2 9.4 1 7.2 1 4.6 C1.3 5.7 2.2 6.9 3.6 7.4 C6.4 8.5 9.5 6.8 9.5 3.2 C9.5 -2.2 1.5 -6.5 0 -10.8 Z" fill="#1b2430"/>`;
    } else if (suit === 'hearts') {
      body = `<path d="M0 10 C-1.4 8.2 -9.8 2.4 -9.8 -3.4 C-9.8 -7.4 -6.6 -10 -3.4 -9.8 C-1.6 -9.6 -0.4 -8.4 0 -7 C0.4 -8.4 1.6 -9.6 3.4 -9.8 C6.6 -10 9.8 -7.4 9.8 -3.4 C9.8 2.4 1.4 8.2 0 10 Z" fill="#b4232c"/>`;
    } else if (suit === 'diamonds') {
      body = `<path d="M0 -11 L8.5 0 L0 11 L-8.5 0 Z" fill="#c23626"/>`;
    } else if (suit === 'clubs') {
      body = `
        <circle cx="0" cy="-5.2" r="4.6" fill="#1f362d"/>
        <circle cx="-5.2" cy="1.6" r="4.5" fill="#1f362d"/>
        <circle cx="5.2" cy="1.6" r="4.5" fill="#1f362d"/>
        <path d="M-1.2 1.6 L1.2 1.6 L2 7.5 L4.2 10.4 L-4.2 10.4 L-2 7.5 Z" fill="#1f362d"/>`;
    }
    return `<g transform="rotate(${rotate}) scale(${scale})">${body}</g>`;
  }

  /* Traditional Baraja Española pinta frame (gaps top & bottom indicate suit!) */
  function pintaFrame(suitId, color) {
    const gaps = SPANISH_SUITS[suitId].gaps;
    const x1 = 6.5, x2 = 93.5, y1 = 6.5, y2 = 138.5;
    const leftRight = `
      <line x1="${x1}" y1="${y1}" x2="${x1}" y2="${y2}"/>
      <line x1="${x2}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;

    function segmentedHorizontal(y) {
      if (gaps === 0) {
        return `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`;
      }
      const w = x2 - x1;
      const gapW = 9;
      const segs = gaps + 1;
      const segW = (w - gapW * gaps) / segs;
      let out = '';
      for (let i = 0; i < segs; i++) {
        const sx = x1 + i * (segW + gapW);
        out += `<line x1="${sx.toFixed(1)}" y1="${y}" x2="${(sx + segW).toFixed(1)}" y2="${y}"/>`;
      }
      return out;
    }

    return `<g stroke="${color}" stroke-width="1.65" stroke-linecap="square" opacity="0.82">
      ${leftRight}
      ${segmentedHorizontal(y1)}
      ${segmentedHorizontal(y2)}
    </g>`;
  }

  /* Standard pip coordinates in viewBox 0 0 100 145 */
  const PIP_LAYOUTS = {
    1: [[50, 72.5, 1.55, 0]],
    2: [[50, 42, 1.15, 0], [50, 103, 1.15, 180]],
    3: [[50, 38, 1.05, 0], [50, 72.5, 1.05, 0], [50, 107, 1.05, 180]],
    4: [[34, 41, 0.96, 0], [66, 41, 0.96, 0], [34, 104, 0.96, 180], [66, 104, 0.96, 180]],
    5: [[33, 40, 0.92, 0], [67, 40, 0.92, 0], [50, 72.5, 0.92, 0], [33, 105, 0.92, 180], [67, 105, 0.92, 180]],
    6: [[33, 39, 0.88, 0], [67, 39, 0.88, 0], [33, 72.5, 0.88, 0], [67, 72.5, 0.88, 0], [33, 106, 0.88, 180], [67, 106, 0.88, 180]],
    7: [[33, 38, 0.84, 0], [67, 38, 0.84, 0], [50, 55, 0.84, 0], [33, 73, 0.84, 0], [67, 73, 0.84, 0], [33, 107, 0.84, 180], [67, 107, 0.84, 180]],
    8: [[33, 36, 0.78, 0], [67, 36, 0.78, 0], [50, 54, 0.78, 0], [33, 72.5, 0.78, 0], [67, 72.5, 0.78, 0], [50, 91, 0.78, 180], [33, 109, 0.78, 180], [67, 109, 0.78, 180]],
    9: [[32, 34, 0.74, 0], [68, 34, 0.74, 0], [32, 60, 0.74, 0], [68, 60, 0.74, 0], [50, 72.5, 0.74, 0], [32, 85, 0.74, 180], [68, 85, 0.74, 180], [32, 111, 0.74, 180], [68, 111, 0.74, 180]],
    10: [[32, 34, 0.72, 0], [68, 34, 0.72, 0], [50, 48, 0.72, 0], [32, 60, 0.72, 0], [68, 60, 0.72, 0], [32, 85, 0.72, 180], [68, 85, 0.72, 180], [50, 97, 0.72, 180], [32, 111, 0.72, 180], [68, 111, 0.72, 180]],
  };

  /* Stylized court illustration for Sota / Caballo / Rey (Spanish) or J / Q / K (French) */
  function courtIllustration(kind, suitInfo, isSpanish) {
    const c = suitInfo.color;
    const a = suitInfo.accent;
    const s = suitInfo.soft;
    const pipFn = isSpanish ? spanishPip : frenchPip;

    // Medallion base with subtle architectural arch
    let figure = '';
    if (kind === 'sota' || kind === 'J') {
      // Page / Jack with feathered cap & tunic
      figure = `
        <path d="M24 106 C26 84 36 74 50 74 C64 74 74 84 76 106 Z" fill="${c}" stroke="#2f1f12" stroke-width="1.3"/>
        <path d="M36 77 L50 93 L64 77" fill="none" stroke="#f3d485" stroke-width="2"/>
        <path d="M43 74 L50 86 L57 74" fill="#f7eed3"/>
        <rect x="46.5" y="65" width="7" height="11" rx="3" fill="#edc49f"/>
        <ellipse cx="50" cy="56" rx="11.5" ry="13" fill="#f2cda8" stroke="#634025" stroke-width="1.1"/>
        <path d="M38 52 C38 40 62 40 62 52 L60 47 L40 47 Z" fill="#4e3018"/>
        <path d="M36 47 C41 34 61 32 67 43 L64 48 L36 48 Z" fill="${a}" stroke="#2f1f12" stroke-width="1.1"/>
        <path d="M62 41 C72 34 75 40 68 47" fill="none" stroke="#f6df98" stroke-width="2.4" stroke-linecap="round"/>
        <circle cx="46" cy="56" r="1.4" fill="#2c1d11"/>
        <circle cx="54" cy="56" r="1.4" fill="#2c1d11"/>
        <path d="M46.5 62.5 Q50 65.2 53.5 62.5" fill="none" stroke="#634025" stroke-width="1.2" stroke-linecap="round"/>
        <g transform="translate(72, 68)">${pipFn(suitInfo.id, 0.72, 0)}</g>`;
    } else if (kind === 'caballo') {
      // Knight on prancing horse silhouette emblem
      figure = `
        <path d="M23 106 C26 93 34 86 45 84 L55 84 C65 86 73 94 77 106 Z" fill="#d9c6a3" opacity="0.5"/>
        <!-- Stylized horse head & chest -->
        <path d="M27 106 C29 90 36 77 45 69 C46 61 42 54 37 51 C33 49 27 52 24 56 C22 52 24 44 33 41 C37 40 42 41 46 43 L49 36 L52 44 C56 46 60 51 62 59 C65 69 70 76 74 106 Z" fill="#f5ede0" stroke="#3c2b1e" stroke-width="1.25" stroke-linejoin="round"/>
        <!-- Bridle & mane -->
        <path d="M46 45 C52 50 56 59 56 71" fill="none" stroke="#7d4a21" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M26 53 L40 53 M37 48 L39 58" stroke="${c}" stroke-width="1.4"/>
        <circle cx="37" cy="48" r="1.4" fill="#2b1d12"/>
        <!-- Knight sash & helmet plume -->
        <path d="M44 74 C52 72 60 75 66 86 L42 92 Z" fill="${c}" stroke="#2b1d12" stroke-width="1.1"/>
        <path d="M47 76 L62 86" stroke="#f5d273" stroke-width="1.8"/>
        <g transform="translate(65, 52)">${pipFn(suitInfo.id, 0.78, -12)}</g>`;
    } else if (kind === 'Q') {
      // Queen with jeweled tiara & mantle
      figure = `
        <path d="M24 106 C27 83 37 74 50 74 C63 74 73 83 76 106 Z" fill="${c}" stroke="#2f1f12" stroke-width="1.3"/>
        <path d="M35 76 C40 90 60 90 65 76" fill="${a}" opacity="0.65"/>
        <path d="M42 74 L50 86 L58 74" fill="#f9f0d6"/>
        <circle cx="50" cy="79.5" r="2.2" fill="#f4cf6d" stroke="#7c4f05" stroke-width="0.7"/>
        <rect x="46.5" y="65" width="7" height="10" rx="3" fill="#f0c7a3"/>
        <ellipse cx="50" cy="56" rx="11" ry="12.5" fill="#f5d2b2" stroke="#634025" stroke-width="1.1"/>
        <path d="M38.5 53 C37 64 41 68 43 68 M61.5 53 C63 64 59 68 57 68" fill="none" stroke="#5c361a" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Crown / Tiara -->
        <path d="M38 46 L40 35 L46 42 L50 31 L54 42 L60 35 L62 46 Z" fill="url(#goldCrown)" stroke="#6f4706" stroke-width="1.1" stroke-linejoin="round"/>
        <circle cx="50" cy="37" r="1.7" fill="#c22933"/>
        <circle cx="46" cy="56" r="1.3" fill="#2c1d11"/>
        <circle cx="54" cy="56" r="1.3" fill="#2c1d11"/>
        <path d="M47 62 Q50 64.5 53 62" fill="none" stroke="#9e2f34" stroke-width="1.2" stroke-linecap="round"/>
        <g transform="translate(72, 69)">${pipFn(suitInfo.id, 0.68, 0)}</g>`;
    } else {
      // Rey / King — regal crown, royal cape, beard
      figure = `
        <path d="M21 106 C24 81 35 72 50 72 C65 72 76 81 79 106 Z" fill="${c}" stroke="#2f1f12" stroke-width="1.35"/>
        <path d="M36 73 L44 106 M64 73 L56 106" stroke="#f4cf6d" stroke-width="2.4"/>
        <!-- Ermine trim collar -->
        <path d="M33 76 C39 83 61 83 67 76 C63 70 37 70 33 76 Z" fill="#fcf8ed" stroke="#7c6c56" stroke-width="0.9"/>
        <circle cx="42" cy="76.5" r="1.1" fill="#2b211a"/>
        <circle cx="50" cy="77.5" r="1.1" fill="#2b211a"/>
        <circle cx="58" cy="76.5" r="1.1" fill="#2b211a"/>
        <!-- Face & beard -->
        <ellipse cx="50" cy="56" rx="11.8" ry="13.2" fill="#f0c7a3" stroke="#5b3a22" stroke-width="1.1"/>
        <path d="M38.5 57 C38.5 68 44 73 50 73 C56 73 61.5 68 61.5 57 C57.5 62 53.5 62.5 50 61.2 C46.5 62.5 42.5 62 38.5 57 Z" fill="#5b3c25" stroke="#362213" stroke-width="0.8"/>
        <path d="M44 61 Q50 58.2 56 61" fill="none" stroke="#3f2716" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="45.8" cy="54.2" r="1.4" fill="#24170d"/>
        <circle cx="54.2" cy="54.2" r="1.4" fill="#24170d"/>
        <!-- Grand Crown -->
        <path d="M36 47 L37 33 L44 41 L50 28 L56 41 L63 33 L64 47 Z" fill="url(#goldCrown)" stroke="#6f4706" stroke-width="1.15" stroke-linejoin="round"/>
        <rect x="36" y="44" width="28" height="4.2" rx="1" fill="url(#goldCrown)" stroke="#6f4706" stroke-width="0.9"/>
        <circle cx="50" cy="36" r="2" fill="#c22933"/>
        <circle cx="41" cy="46.1" r="1.1" fill="#235c9c"/>
        <circle cx="50" cy="46.1" r="1.1" fill="#237a43"/>
        <circle cx="59" cy="46.1" r="1.1" fill="#235c9c"/>
        <g transform="translate(72, 68)">${pipFn(suitInfo.id, 0.72, 0)}</g>`;
    }

    const isKing = kind === 'rey' || kind === 'K';
    const bannerBg = isKing ? '#8d1d24' : c;
    const bannerLabel =
      kind === 'sota' ? 'SOTA' :
      kind === 'caballo' ? 'CABALLO' :
      kind === 'rey' ? 'REY · 12' :
      kind === 'J' ? 'JACK' :
      kind === 'Q' ? 'QUEEN' : 'KING';

    return `
      <rect x="14" y="21" width="72" height="103" rx="6" fill="#fcf6e7" stroke="${c}" stroke-width="1.1" opacity="0.95"/>
      <rect x="17" y="24" width="66" height="97" rx="4" fill="none" stroke="${s}" stroke-width="0.8" stroke-dasharray="2.5 2"/>
      <path d="M18 106 L18 55 A32 32 0 0 1 82 55 L82 106 Z" fill="${s}" opacity="0.16"/>
      ${figure}
      <rect x="18" y="106" width="64" height="13" rx="2.5" fill="${bannerBg}" stroke="#2d1c10" stroke-width="0.7"/>
      <text x="50" y="115.6" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="8.2" font-weight="700" letter-spacing="0.9" fill="#fdf6e3">${bannerLabel}</text>
    `;
  }

  function rankLabel(rank, deckType) {
    if (deckType === 'spanish') {
      return String(rank);
    }
    if (rank === 1) return 'A';
    if (rank === 11) return 'J';
    if (rank === 12) return 'Q';
    if (rank === 13) return 'K';
    return String(rank);
  }

  function figureSubLabel(rank, deckType) {
    if (deckType !== 'spanish') return '';
    if (rank === 10) return 'S';
    if (rank === 11) return 'C';
    if (rank === 12) return 'R';
    return '';
  }

  function renderCardFaceSVG(card, deckType) {
    const isSpanish = deckType === 'spanish';
    const suitInfo = isSpanish ? SPANISH_SUITS[card.suit] : FRENCH_SUITS[card.suit];
    const pipFn = isSpanish ? spanishPip : frenchPip;
    const label = rankLabel(card.rank, deckType);
    const sub = figureSubLabel(card.rank, deckType);
    const isKing = card.isKing;

    let innerArt = '';
    if (isSpanish && (card.rank === 10 || card.rank === 11 || card.rank === 12)) {
      const kind = card.rank === 10 ? 'sota' : card.rank === 11 ? 'caballo' : 'rey';
      innerArt = courtIllustration(kind, suitInfo, true);
    } else if (!isSpanish && (card.rank === 11 || card.rank === 12 || card.rank === 13)) {
      const kind = card.rank === 11 ? 'J' : card.rank === 12 ? 'Q' : 'K';
      innerArt = courtIllustration(kind, suitInfo, false);
    } else {
      const coords = PIP_LAYOUTS[card.rank] || PIP_LAYOUTS[1];
      innerArt = coords
        .map(([x, y, sc, rot]) => `<g transform="translate(${x}, ${y})">${pipFn(card.suit, sc, rot)}</g>`)
        .join('');
    }

    // Subtle King corner crown mark so Kings instantly pop visually
    const kingCorner = isKing
      ? `<path d="M77 16 L79 11 L82.5 14 L86 11 L88 16 Z" fill="#c78b18" stroke="#6d4704" stroke-width="0.6"/>`
      : '';

    // Ace of Oros extra golden halo
    const aceHalo = isSpanish && card.rank === 1 && card.suit === 'oros'
      ? `<circle cx="50" cy="72.5" r="24" fill="none" stroke="#c89226" stroke-width="1" stroke-dasharray="3 2.5" opacity="0.6"/>
         <circle cx="50" cy="72.5" r="28" fill="none" stroke="#b4232c" stroke-width="0.6" opacity="0.35"/>`
      : '';

    const frame = isSpanish
      ? pintaFrame(card.suit, suitInfo.color)
      : `<rect x="6" y="6" width="88" height="133" rx="4.5" fill="none" stroke="${suitInfo.color}" stroke-width="1" opacity="0.22"/>`;

    const indexColor = isKing ? '#8d1d24' : suitInfo.color;
    const fontSize = label.length > 1 ? '14.5' : '16.5';

    return `<svg class="card-svg" viewBox="0 0 100 145" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      <rect x="0.8" y="0.8" width="98.4" height="143.4" rx="7.5" fill="url(#cardStock)" stroke="${isKing ? '#b88318' : '#b7a98c'}" stroke-width="${isKing ? 1.8 : 1.1}"/>
      ${frame}
      ${aceHalo}
      ${innerArt}
      ${kingCorner}
      <!-- Top-left index -->
      <g>
        <text x="16" y="22" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="700" fill="${indexColor}">${label}</text>
        <g transform="translate(16, 31.5)">${pipFn(card.suit, 0.36, 0)}</g>
        ${sub ? `<text x="27" y="19.5" font-family="system-ui, sans-serif" font-size="7.5" font-weight="800" fill="${indexColor}" opacity="0.8">${sub}</text>` : ''}
      </g>
      <!-- Bottom-right index -->
      <g transform="rotate(180, 50, 72.5)">
        <text x="16" y="22" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="${fontSize}" font-weight="700" fill="${indexColor}">${label}</text>
        <g transform="translate(16, 31.5)">${pipFn(card.suit, 0.36, 0)}</g>
        ${sub ? `<text x="27" y="19.5" font-family="system-ui, sans-serif" font-size="7.5" font-weight="800" fill="${indexColor}" opacity="0.8">${sub}</text>` : ''}
      </g>
    </svg>`;
  }

  function renderCardBackSVG() {
    return `<svg class="card-svg card-back-svg" viewBox="0 0 100 145" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
      <rect x="0.8" y="0.8" width="98.4" height="143.4" rx="7.5" fill="#f7f1e0" stroke="#9d8d6f" stroke-width="1.2"/>
      <rect x="6" y="6" width="88" height="133" rx="4.5" fill="url(#backDeep)" stroke="#c79e4a" stroke-width="1.4"/>
      <rect x="9.5" y="9.5" width="81" height="126" rx="3" fill="url(#backLattice)" stroke="#e4be6b" stroke-width="0.65" opacity="0.85"/>
      <!-- Center rosette -->
      <circle cx="50" cy="72.5" r="19" fill="#0f233c" stroke="#e4be6b" stroke-width="1.3"/>
      <circle cx="50" cy="72.5" r="14.5" fill="#7c1d26" stroke="#f0d084" stroke-width="0.8"/>
      <path d="M50 58 L54 68.5 L64.5 72.5 L54 76.5 L50 87 L46 76.5 L35.5 72.5 L46 68.5 Z" fill="#f0d084" stroke="#78520b" stroke-width="0.6"/>
      <circle cx="50" cy="72.5" r="3.4" fill="#0f233c" stroke="#f8e3a8" stroke-width="0.9"/>
      <!-- Corner flourishes -->
      <circle cx="15" cy="15" r="2.2" fill="#e4be6b" opacity="0.75"/>
      <circle cx="85" cy="15" r="2.2" fill="#e4be6b" opacity="0.75"/>
      <circle cx="15" cy="130" r="2.2" fill="#e4be6b" opacity="0.75"/>
      <circle cx="85" cy="130" r="2.2" fill="#e4be6b" opacity="0.75"/>
    </svg>`;
  }

  function renderSuitIconSVG(suitId, deckType) {
    const isSpanish = deckType === 'spanish';
    const pipFn = isSpanish ? spanishPip : frenchPip;
    return `<svg class="suit-badge-svg" viewBox="-12 -12 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      ${pipFn(suitId, 0.96, 0)}
    </svg>`;
  }

  global.CardArt = {
    SPANISH_SUITS,
    FRENCH_SUITS,
    rankLabel,
    renderCardFaceSVG,
    renderCardBackSVG,
    renderSuitIconSVG,
  };
})(window);
