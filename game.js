/* ==========================================================================
   game.js — Cuatro Filas (Four-Row Clock Solitaire) engine
   Supports:
     • Baraja Española (40 cards: 4×9 + 4 hand cards; 12/Rey has no slot)
     • French Deck     (52 cards: 4×12 + 4 hand cards; King has no slot)
   ========================================================================== */

(function () {
  'use strict';

  const STORAGE_KEY = 'cuatro_filas_state_v1';

  const DECK_CONFIG = {
    spanish: {
      id: 'spanish',
      suits: ['oros', 'copas', 'espadas', 'bastos'],
      playableRanks: [1, 2, 3, 4, 5, 6, 7, 10, 11],
      kingRank: 12,
      cols: 9,
      totalCards: 40,
      totalBoard: 36,
      oddsLabel: '10.0%',
      colLabels: (rank, lang) => {
        if (rank === 10) return { pos: '8', sub: lang === 'es' ? '10·Sota' : '10·S' };
        if (rank === 11) return { pos: '9', sub: lang === 'es' ? '11·Cab' : '11·C' };
        return { pos: String(rank), sub: '' };
      },
    },
    french: {
      id: 'french',
      suits: ['spades', 'hearts', 'diamonds', 'clubs'],
      playableRanks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      kingRank: 13,
      cols: 12,
      totalCards: 52,
      totalBoard: 48,
      oddsLabel: '7.69%',
      colLabels: (rank) => {
        if (rank === 1) return { pos: '1', sub: 'A' };
        if (rank === 11) return { pos: '11', sub: 'J' };
        if (rank === 12) return { pos: '12', sub: 'Q' };
        return { pos: String(rank), sub: '' };
      },
    },
  };

  const CYCLE_COLORS = [
    { color: '#ff8e6b', glow: 'rgba(255, 142, 107, 0.45)' },
    { color: '#67d9ef', glow: 'rgba(103, 217, 239, 0.45)' },
    { color: '#f7d154', glow: 'rgba(247, 209, 84, 0.45)' },
    { color: '#c892ee', glow: 'rgba(200, 146, 238, 0.45)' },
    { color: '#7ee08f', glow: 'rgba(126, 224, 143, 0.45)' },
    { color: '#ff70ad', glow: 'rgba(255, 112, 173, 0.45)' },
  ];

  const I18N = {
    en: {
      title: 'Cuatro Filas',
      subtitleSpanish: '4×9 Baraja Española Solitaire · 40 cards',
      subtitleFrench: '4×12 Classic Solitaire · 52 cards',
      flipped: 'Flipped',
      kingsOut: 'Kings Out',
      odds: 'Odds',
      newDeal: 'New Deal',
      dealAgain: 'Deal Again',
      revealRemaining: 'Reveal Remaining',
      hideRemaining: 'Hide Revealed',
      yourHand: 'Your Hand',
      leftSuffix: 'left',
      autoPlace: 'Auto-Place',
      autoPlay: 'Auto-Play',
      stopAuto: 'Stop',
      shortcuts: 'Keys: 1–4 pick · Space place',
      row: 'Row',
      pickRow: 'Pick row',
      ready: 'Ready to play',
      dealing: 'Dealing alternating rows & hand…',
      dealingHint: 'Click anywhere to skip animation.',
      promptPickHand: 'Pick any face-down card from your hand to flip.',
      promptPickNextHand: 'Pick your next face-down card from your hand.',
      promptAssign: (cardName, rowSlot, rankDisp) =>
        `Choose any empty row for ${cardName}. It will swap into column ${rowSlot}${rankDisp}.`,
      promptAssignLast: (cardName, rowNum, rowSlot) =>
        `Only Row ${rowNum} is unassigned — click it to place ${cardName} in column ${rowSlot}.`,
      promptPlace: (cardName, suitName, rowNum, rowSlot) =>
        `Place ${cardName} in Row ${rowNum} (${suitName}), column ${rowSlot}.`,
      promptKing: (cardName, count) =>
        `${cardName} has no spot on the board — Kings Out ${count} / 4.`,
      winBadge: 'VICTORY',
      winHeading: (total) => `All ${total} cards flipped!`,
      winDetail: 'Every row was completed before the 4th King ended the round.',
      lossBadge: 'ROUND OVER',
      lossHeading: (count, total) => `4th King appeared · ${count} / ${total} flipped`,
      lossDetail: (rem) => `${rem} card${rem === 1 ? '' : 's'} remained trapped face down.`,
      cycleChip: (idx, len) => `Cycle ${idx}: ${len} card${len === 1 ? '' : 's'}`,
      cycleAll: 'Show all',
      cycleUnassignedNote: 'Remaining unassigned suits were mapped automatically to reveal cycles.',
      rulesTitle: 'How to Play — Cuatro Filas',
      rulesHtml: `
        <h3>The Deal</h3>
        <p>Using a <strong>40-card Baraja Española</strong> (or optional 52-card French deck), cards are dealt face down in an alternating rhythm: <strong>9 cards to Row 1</strong>, then 1 to your hand, repeating for all 4 rows — leaving <strong>36 cards on the table</strong> and <strong>4 cards in your hand</strong>.</p>
        <h3>How to Play</h3>
        <ol>
          <li>Flip any face-down card from your hand.</li>
          <li>If its suit does not have a row yet, <strong>pick any unassigned row (1–4)</strong> to become that suit.</li>
          <li>Place the card face up into its matching column and pick up the face-down card that was underneath it.</li>
          <li>In the 40-card Spanish deck, columns 1–7 match ranks 1–7, column 8 is <strong>Sota (10)</strong>, and column 9 is <strong>Caballo (11)</strong>.</li>
          <li>Whenever you turn over a <strong>Rey (12) / King</strong>, it has no spot — set it aside in <strong>Kings Out</strong> and pick another face-down card from your hand.</li>
        </ol>
        <h3>Winning &amp; Odds</h3>
        <p>Flip all 36 board cards (or 48 in 52-card mode) before all <strong>4 Kings</strong> come out.</p>
        <div class="odds-note">
          <strong>Known Game &amp; Exact Math:</strong> This is the 4-row grid cousin of <strong>Clock Solitaire (El Reloj / Clock Patience)</strong> — played in Mexico and Spain with a 40-card baraja. Because the hidden cards form random swap chains ending at the 4 Kings, you win if and only if no closed cycle traps board cards: exactly <strong>4/40 = 10.0%</strong> with 40 cards, and <strong>4/52 = 7.69%</strong> with 52 cards! Choosing which face-down row gets each suit is pure lucky intuition and preserves those exact odds.
        </div>`,
      statsTitle: 'Statistics',
      statGames: 'Played',
      statWins: 'Wins',
      statRate: 'Win Rate',
      statOdds: 'True Odds',
      statStreak: 'Best Streak',
      statAvg: 'Avg Flipped',
      resetStats: 'Reset Stats',
      close: 'Close',
      deckTagSpanish: '40-card Spanish Deck (4×9)',
      deckTagFrench: '52-card French Deck (4×12)',
    },
    es: {
      title: 'Cuatro Filas',
      subtitleSpanish: 'Solitario 4×9 · Baraja Española (40 cartas)',
      subtitleFrench: 'Solitario 4×12 · Baraja Inglesa (52 cartas)',
      flipped: 'Volteadas',
      kingsOut: 'Reyes Fuera',
      odds: 'Prob.',
      newDeal: 'Nuevo Reparto',
      dealAgain: 'Repartir Otra Vez',
      revealRemaining: 'Revelar Ocultas',
      hideRemaining: 'Ocultar',
      yourHand: 'Tu Mano',
      leftSuffix: 'disp.',
      autoPlace: 'Auto-Colocar',
      autoPlay: 'Auto-Jugar',
      stopAuto: 'Pausar',
      shortcuts: 'Teclas: 1–4 elegir · Espacio colocar',
      row: 'Fila',
      pickRow: 'Elegir fila',
      ready: 'Listo para jugar',
      dealing: 'Repartiendo filas y mano alternadas…',
      dealingHint: 'Haz clic para saltar la animación.',
      promptPickHand: 'Elige una carta boca abajo de tu mano para voltear.',
      promptPickNextHand: 'Elige tu siguiente carta boca abajo de la mano.',
      promptAssign: (cardName, rowSlot, rankDisp) =>
        `Elige cualquier fila libre para ${cardName}. Irá a la columna ${rowSlot}${rankDisp}.`,
      promptAssignLast: (cardName, rowNum, rowSlot) =>
        `Solo queda la Fila ${rowNum} — haz clic para poner ${cardName} en columna ${rowSlot}.`,
      promptPlace: (cardName, suitName, rowNum, rowSlot) =>
        `Coloca ${cardName} en la Fila ${rowNum} (${suitName}), columna ${rowSlot}.`,
      promptKing: (cardName, count) =>
        `${cardName} no tiene lugar — Reyes Fuera ${count} / 4.`,
      winBadge: 'VICTORIA',
      winHeading: (total) => `¡Las ${total} cartas volteadas!`,
      winDetail: 'Completaste las cuatro filas antes de que saliera el 4.º Rey.',
      lossBadge: 'FIN DE PARTIDA',
      lossHeading: (count, total) => `Salió el 4.º Rey · ${count} / ${total} volteadas`,
      lossDetail: (rem) => `${rem} carta${rem === 1 ? '' : 's'} quedaron atrapadas boca abajo.`,
      cycleChip: (idx, len) => `Ciclo ${idx}: ${len} carta${len === 1 ? '' : 's'}`,
      cycleAll: 'Ver todos',
      cycleUnassignedNote: 'Los palos sin asignar se asignaron automáticamente para mostrar los ciclos.',
      rulesTitle: 'Cómo Jugar — Cuatro Filas',
      rulesHtml: `
        <h3>El Reparto</h3>
        <p>Con una <strong>baraja española de 40 cartas</strong> (o baraja inglesa de 52), se reparte boca abajo alternando: <strong>9 cartas a la Fila 1</strong> y 1 para ti, así hasta completar 4 filas (<strong>36 cartas en la mesa</strong> y <strong>4 en tu mano</strong>).</p>
        <h3>Reglas</h3>
        <ol>
          <li>Voltea cualquiera de las 4 cartas boca abajo de tu mano.</li>
          <li>Si su palo todavía no tiene fila, <strong>elige cualquier fila libre (1–4)</strong> para ese palo.</li>
          <li>Coloca la carta boca arriba en su columna y toma la carta boca abajo que estaba allí.</li>
          <li>En la baraja española de 40 cartas: columnas 1–7 son 1–7, columna 8 es <strong>Sota (10)</strong> y columna 9 es <strong>Caballo (11)</strong>.</li>
          <li>Cuando sale un <strong>Rey (12)</strong>, no tiene lugar: va a <strong>Reyes Fuera</strong> y tomas otra carta de tu mano.</li>
        </ol>
        <h3>Victoria y Probabilidad</h3>
        <p>Voltea las 36 cartas de la mesa (o 48 en 52 cartas) antes de que salgan los <strong>4 Reyes</strong>.</p>
        <div class="odds-note">
          <strong>Juego y Matemática:</strong> Es la versión en 4 filas del clásico <strong>El Reloj (Clock Solitaire)</strong>. Ganas exactamente cuando ningún ciclo cerrado deja cartas atrapadas: <strong>4/40 = 10.0%</strong> con 40 cartas, y <strong>4/52 = 7.69%</strong> con 52 cartas.
        </div>`,
      statsTitle: 'Estadísticas',
      statGames: 'Partidas',
      statWins: 'Victorias',
      statRate: 'Éxito',
      statOdds: 'Prob. Real',
      statStreak: 'Mejor Racha',
      statAvg: 'Prom. Volteadas',
      resetStats: 'Reiniciar',
      close: 'Cerrar',
      deckTagSpanish: 'Baraja Española 40 cartas (4×9)',
      deckTagFrench: 'Baraja Inglesa 52 cartas (4×12)',
    },
  };

  function defaultStats() {
    return {
      spanish: { games: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, totalFlipped: 0 },
      french: { games: 0, wins: 0, losses: 0, streak: 0, bestStreak: 0, totalFlipped: 0 },
    };
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { deckType: 'spanish', lang: 'en', sound: true, autoPlace: false, stats: defaultStats() };
      }
      const parsed = JSON.parse(raw);
      return {
        deckType: parsed.deckType === 'french' ? 'french' : 'spanish',
        lang: parsed.lang === 'es' ? 'es' : 'en',
        sound: parsed.sound !== false,
        autoPlace: Boolean(parsed.autoPlace),
        stats: {
          spanish: Object.assign(defaultStats().spanish, (parsed.stats && parsed.stats.spanish) || {}),
          french: Object.assign(defaultStats().french, (parsed.stats && parsed.stats.french) || {}),
        },
      };
    } catch {
      return { deckType: 'spanish', lang: 'en', sound: true, autoPlace: false, stats: defaultStats() };
    }
  }

  const prefs = loadPrefs();
  function savePrefs() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore storage errors */
    }
  }

  SoundFX.setEnabled(prefs.sound);

  // Runtime state
  let state = null;
  let dealTimers = [];
  let autoTimer = null;
  let autoPlayRunning = false;
  let activeCycleFilter = null; // null = show all cycles
  let lastPlacedKey = null;
  let confettiRAF = null;

  // Cached DOM references
  const $ = (id) => document.getElementById(id);
  const dom = {
    tableShell: document.querySelector('.table-shell'),
    gameTitle: $('game-title'),
    gameSubtitle: $('game-subtitle'),
    lblFlipped: $('lbl-flipped'),
    valFlipped: $('val-flipped'),
    lblKings: $('lbl-kings'),
    valKings: $('val-kings'),
    pillKings: $('pill-kings'),
    lblOdds: $('lbl-odds'),
    valOdds: $('val-odds'),
    btnDeckSpanish: $('btn-deck-spanish'),
    btnDeckFrench: $('btn-deck-french'),
    btnLang: $('btn-lang'),
    btnSound: $('btn-sound'),
    iconSoundOn: $('icon-sound-on'),
    iconSoundOff: $('icon-sound-off'),
    btnStats: $('btn-stats'),
    btnRules: $('btn-rules'),
    btnNewDeal: $('btn-new-deal'),
    tableArea: $('table-area'),
    colHeaders: $('col-headers'),
    rowsContainer: $('rows-container'),
    resultBanner: $('result-banner'),
    resultBadge: $('result-badge'),
    resultHeading: $('result-heading'),
    resultDetail: $('result-detail'),
    btnReveal: $('btn-reveal'),
    btnPlayAgain: $('btn-play-again'),
    cycleLegend: $('cycle-legend'),
    lblHand: $('lbl-hand'),
    valHandCount: $('val-hand-count'),
    handSlots: $('hand-slots'),
    activeCardWell: $('active-card-well'),
    wellEmpty: $('well-empty'),
    activeCardMount: $('active-card-mount'),
    activeCardName: $('active-card-name'),
    activePrompt: $('active-prompt'),
    btnAutoPlace: $('btn-auto-place'),
    lblAutoPlace: $('lbl-auto-place'),
    btnAutoFinish: $('btn-auto-finish'),
    lblAutoFinish: $('lbl-auto-finish'),
    shortcutHint: $('shortcut-hint'),
    lblKingsTray: $('lbl-kings-tray'),
    valKingsTray: $('val-kings-tray'),
    kingsSlots: $('kings-slots'),
    dealShoe: $('deal-shoe'),
    fxLayer: $('fx-layer'),
    confettiCanvas: $('confetti-canvas'),
    modalRules: $('modal-rules'),
    rulesTitle: $('rules-title'),
    rulesBody: $('rules-body'),
    modalStats: $('modal-stats'),
    statsTitle: $('stats-title'),
    statsBody: $('stats-body'),
  };

  function cfg() {
    return DECK_CONFIG[prefs.deckType];
  }

  function t() {
    return I18N[prefs.lang];
  }

  function suitInfo(suitId) {
    return prefs.deckType === 'spanish' ? CardArt.SPANISH_SUITS[suitId] : CardArt.FRENCH_SUITS[suitId];
  }

  function suitDisplayName(suitId) {
    const info = suitInfo(suitId);
    if (prefs.lang === 'es') {
      return info.es;
    }
    return prefs.deckType === 'spanish' ? `${info.en} (${info.es})` : info.en;
  }

  function cardDisplayName(card) {
    if (!card) return '';
    const info = suitInfo(card.suit);
    const sName = prefs.lang === 'es' ? info.es : info.en;
    if (prefs.deckType === 'spanish') {
      const rankText =
        card.rank === 1 ? (prefs.lang === 'es' ? 'As (1)' : 'Ace (1)') :
        card.rank === 10 ? (prefs.lang === 'es' ? 'Sota (10)' : 'Sota (10)') :
        card.rank === 11 ? (prefs.lang === 'es' ? 'Caballo (11)' : 'Caballo (11)') :
        card.rank === 12 ? (prefs.lang === 'es' ? 'Rey (12)' : 'King / Rey (12)') :
        String(card.rank);
      return prefs.lang === 'es' ? `${rankText} de ${sName}` : `${rankText} of ${sName}`;
    } else {
      const rankText =
        card.rank === 1 ? (prefs.lang === 'es' ? 'As' : 'Ace') :
        card.rank === 11 ? (prefs.lang === 'es' ? 'Jota (J)' : 'Jack') :
        card.rank === 12 ? (prefs.lang === 'es' ? 'Reina (Q)' : 'Queen') :
        card.rank === 13 ? (prefs.lang === 'es' ? 'Rey (K)' : 'King') :
        String(card.rank);
      return prefs.lang === 'es' ? `${rankText} de ${sName}` : `${rankText} of ${sName}`;
    }
  }

  function rankToCol(rank) {
    return cfg().playableRanks.indexOf(rank);
  }

  function buildShuffledDeck(deckType) {
    const dc = DECK_CONFIG[deckType];
    const deck = [];
    for (const suit of dc.suits) {
      for (const rank of dc.playableRanks) {
        deck.push({
          id: `${suit}-${rank}`,
          suit,
          rank,
          isKing: false,
          tilt: (Math.random() * 1.8 - 0.9).toFixed(2),
        });
      }
      deck.push({
        id: `${suit}-${dc.kingRank}`,
        suit,
        rank: dc.kingRank,
        isKing: true,
        tilt: (Math.random() * 2.4 - 1.2).toFixed(2),
      });
    }
    // Unbiased Fisher-Yates shuffle
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = deck[i];
      deck[i] = deck[j];
      deck[j] = tmp;
    }
    return deck;
  }

  function clearTimers() {
    dealTimers.forEach((id) => clearTimeout(id));
    dealTimers = [];
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function stopAutoPlay() {
    autoPlayRunning = false;
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
    updateAutoButtons();
  }

  function stopConfetti() {
    if (confettiRAF) {
      cancelAnimationFrame(confettiRAF);
      confettiRAF = null;
    }
    const c = dom.confettiCanvas;
    const g = c.getContext('2d');
    if (g) g.clearRect(0, 0, c.width, c.height);
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /* ---- Deal & Reset ---- */
  function startNewGame(skipDealAnim = false) {
    clearTimers();
    stopAutoPlay();
    stopConfetti();
    activeCycleFilter = null;
    lastPlacedKey = null;

    const dc = cfg();
    const deck = buildShuffledDeck(dc.id);
    const board = [];
    const hand = [];

    // EXACT alternating deal order described by user:
    // 9 cards to row 1, 1 to player, 9 to row 2, 1 to player, ...
    let ptr = 0;
    const dealOrder = [];
    for (let r = 0; r < 4; r++) {
      const row = [];
      for (let c = 0; c < dc.cols; c++) {
        row.push({ card: deck[ptr++], faceUp: false, dealt: false });
        dealOrder.push({ kind: 'board', r, c });
      }
      board.push(row);
      hand.push({ card: deck[ptr++], used: false, dealt: false });
      dealOrder.push({ kind: 'hand', h: r });
    }

    state = {
      deckType: dc.id,
      board,
      hand,
      kingsOut: [],
      rowToSuit: [null, null, null, null],
      suitToRow: {},
      activeCard: null,
      phase: skipDealAnim || prefersReducedMotion() ? 'pick-hand' : 'dealing',
      busy: false,
      flippedCount: 0,
      revealed: false,
      cycles: null, // array of { color, glow, cells: [{r,c}], unassignedMapped }
      unassignedMapped: false,
      recorded: false,
    };

    document.body.classList.toggle('mode-french', dc.id === 'french');
    renderStaticChrome();

    if (state.phase === 'pick-hand') {
      board.forEach((row) => row.forEach((slot) => (slot.dealt = true)));
      hand.forEach((slot) => (slot.dealt = true));
      renderAll();
      return;
    }

    renderAll();

    // Fast alternating deal sequence (~0.85s total)
    const stepMs = dc.id === 'spanish' ? 20 : 15;
    dealOrder.forEach((target, idx) => {
      const id = setTimeout(() => {
        if (!state || state.phase !== 'dealing') return;
        if (target.kind === 'board') {
          state.board[target.r][target.c].dealt = true;
          const el = getBoardSlotEl(target.r, target.c);
          if (el) {
            animateDealCardFromShoe(el);
            renderBoardSlot(target.r, target.c);
          }
        } else {
          state.hand[target.h].dealt = true;
          const el = getHandSlotEl(target.h);
          if (el) {
            animateDealCardFromShoe(el);
            renderHand();
          }
        }
        if (idx % 2 === 0) SoundFX.playDealTick();
      }, idx * stepMs);
      dealTimers.push(id);
    });

    const endId = setTimeout(() => {
      finishDealingImmediately();
    }, dealOrder.length * stepMs + 170);
    dealTimers.push(endId);
  }

  function finishDealingImmediately() {
    if (!state || state.phase !== 'dealing') return;
    dealTimers.forEach((id) => clearTimeout(id));
    dealTimers = [];
    state.board.forEach((row) => row.forEach((slot) => (slot.dealt = true)));
    state.hand.forEach((slot) => (slot.dealt = true));
    state.phase = 'pick-hand';
    renderAll();
  }

  /* ---- Core Gameplay Actions ---- */
  function pickHandCard(hIdx) {
    if (!state || state.busy) return;
    if (state.phase === 'dealing') {
      finishDealingImmediately();
      return;
    }
    if (state.phase !== 'pick-hand') return;
    const hSlot = state.hand[hIdx];
    if (!hSlot || hSlot.used || !hSlot.dealt) return;

    const fromEl = getHandSlotEl(hIdx);
    const fromRect = fromEl ? fromEl.getBoundingClientRect() : null;

    state.busy = true;
    hSlot.used = true;
    const card = hSlot.card;
    SoundFX.playFlip();
    renderHand();

    const toRect = dom.activeCardWell.getBoundingClientRect();
    flyCard(card, fromRect, toRect, { flipFromBack: true, duration: 220 }, () => {
      state.activeCard = card;
      state.busy = false;
      resolveActiveCard();
    });
  }

  function resolveActiveCard() {
    const card = state.activeCard;
    if (!card) return;

    if (card.isKing) {
      state.phase = 'king-anim';
      renderAll();
      SoundFX.playKingOut(state.kingsOut.length + 1);
      // Pause briefly so player clearly sees which King appeared
      const holdMs = autoPlayRunning ? 220 : 420;
      state.busy = true;
      const tid = setTimeout(() => {
        if (!state || !state.activeCard || !state.activeCard.isKing) return;
        const fromRect = dom.activeCardWell.getBoundingClientRect();
        const kIdx = state.kingsOut.length;
        const toEl = getKingSlotEl(kIdx);
        const toRect = toEl ? toEl.getBoundingClientRect() : null;
        state.activeCard = null;
        renderActiveArea();

        flyCard(card, fromRect, toRect, { duration: 260 }, () => {
          state.kingsOut.push(card);
          state.busy = false;
          checkAfterKing();
        });
      }, holdMs);
      dealTimers.push(tid);
      return;
    }

    const assignedRow = state.suitToRow[card.suit];
    if (assignedRow === undefined) {
      state.phase = 'assign-row';
      stopAutoPlay(); // Pause so player still picks their lucky row!
      renderAll();
      return;
    }

    state.phase = 'place-card';
    renderAll();

    if (prefs.autoPlace || autoPlayRunning) {
      scheduleAutoPlace();
    }
  }

  function checkAfterKing() {
    const dc = cfg();
    if (state.kingsOut.length >= 4) {
      stopAutoPlay();
      if (state.flippedCount >= dc.totalBoard) {
        state.phase = 'won';
        recordOutcome(true);
        renderAll();
        SoundFX.playWin();
        launchConfetti();
      } else {
        state.phase = 'lost';
        recordOutcome(false);
        renderAll();
        SoundFX.playLose();
      }
      return;
    }

    state.phase = 'pick-hand';
    renderAll();

    if (autoPlayRunning) {
      const nextH = state.hand.findIndex((h) => !h.used);
      if (nextH >= 0) {
        autoTimer = setTimeout(() => {
          if (autoPlayRunning && state && state.phase === 'pick-hand') {
            pickHandCard(nextH);
          }
        }, 210);
      } else {
        stopAutoPlay();
      }
    }
  }

  function assignRowAndPlace(rowIdx) {
    if (!state || state.busy || state.phase !== 'assign-row') return;
    if (rowIdx < 0 || rowIdx > 3 || state.rowToSuit[rowIdx] !== null) return;
    const card = state.activeCard;
    if (!card || card.isKing) return;

    state.rowToSuit[rowIdx] = card.suit;
    state.suitToRow[card.suit] = rowIdx;
    SoundFX.playAssignSuit();

    const colIdx = rankToCol(card.rank);
    executePlacement(rowIdx, colIdx);
  }

  function placeActiveCard() {
    if (!state || state.busy || state.phase !== 'place-card') return;
    const card = state.activeCard;
    if (!card || card.isKing) return;
    const rowIdx = state.suitToRow[card.suit];
    const colIdx = rankToCol(card.rank);
    if (rowIdx === undefined || colIdx < 0) return;
    executePlacement(rowIdx, colIdx);
  }

  function executePlacement(rowIdx, colIdx) {
    const slot = state.board[rowIdx][colIdx];
    const placedCard = state.activeCard;
    if (!placedCard || !slot || slot.faceUp) return;

    state.busy = true;
    const displacedCard = slot.card;

    const wellRect = dom.activeCardWell.getBoundingClientRect();
    const slotEl = getBoardSlotEl(rowIdx, colIdx);
    const slotRect = slotEl ? slotEl.getBoundingClientRect() : null;

    state.activeCard = null;
    SoundFX.playPlace();
    renderActiveArea();
    renderBoardRowsOnlyHighlights();

    // Place card flight (active -> slot) + simultaneous flip flight of displaced card (slot -> active well)
    let doneCount = 0;
    const onBothDone = () => {
      doneCount++;
      if (doneCount < 2) return;
      slot.card = placedCard;
      slot.faceUp = true;
      state.flippedCount++;
      lastPlacedKey = `${rowIdx}-${colIdx}`;
      state.activeCard = displacedCard;
      state.busy = false;
      renderAll();
      // Remove just-placed animation marker after tick
      setTimeout(() => {
        if (lastPlacedKey === `${rowIdx}-${colIdx}`) lastPlacedKey = null;
      }, 280);
      resolveActiveCard();
    };

    flyCard(placedCard, wellRect, slotRect, { duration: autoPlayRunning ? 150 : 210 }, () => {
      slot.card = placedCard;
      slot.faceUp = true;
      renderBoardSlot(rowIdx, colIdx);
      onBothDone();
    });

    // Slight stagger on displaced card popping up & flipping into staging well
    const popTimer = setTimeout(() => {
      SoundFX.playFlip();
      flyCard(displacedCard, slotRect, wellRect, { flipFromBack: true, duration: autoPlayRunning ? 165 : 230 }, () => {
        onBothDone();
      });
    }, autoPlayRunning ? 60 : 85);
    dealTimers.push(popTimer);
  }

  function scheduleAutoPlace() {
    if (autoTimer) clearTimeout(autoTimer);
    autoTimer = setTimeout(() => {
      if (!state || state.busy || state.phase !== 'place-card') return;
      if (prefs.autoPlace || autoPlayRunning) {
        placeActiveCard();
      }
    }, autoPlayRunning ? 130 : 240);
  }

  function toggleAutoPlay() {
    if (!state) return;
    if (autoPlayRunning) {
      stopAutoPlay();
      return;
    }
    if (state.phase === 'won' || state.phase === 'lost' || state.phase === 'dealing') return;
    autoPlayRunning = true;
    updateAutoButtons();

    if (state.phase === 'place-card' && !state.busy) {
      placeActiveCard();
    } else if (state.phase === 'pick-hand' && !state.busy) {
      const nextH = state.hand.findIndex((h) => !h.used);
      if (nextH >= 0) pickHandCard(nextH);
    } else if (state.phase === 'assign-row') {
      // If only 1 unassigned row left, auto-assign it; otherwise wait for user's lucky pick!
      const freeRows = [0, 1, 2, 3].filter((r) => state.rowToSuit[r] === null);
      if (freeRows.length === 1) {
        assignRowAndPlace(freeRows[0]);
      } else {
        stopAutoPlay();
      }
    }
  }

  /* ---- Loss Post-Mortem Cycle Reveal ---- */
  function computeHiddenCycles() {
    const dc = cfg();
    const rowToSuit = state.rowToSuit.slice();
    const suitToRow = Object.assign({}, state.suitToRow);
    const missingSuits = dc.suits.filter((s) => suitToRow[s] === undefined);
    let unassignedMapped = false;
    if (missingSuits.length > 0) {
      unassignedMapped = true;
      for (let r = 0; r < 4; r++) {
        if (rowToSuit[r] === null) {
          const s = missingSuits.shift();
          rowToSuit[r] = s;
          suitToRow[s] = r;
        }
      }
    }

    const visited = new Set();
    const cycles = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < dc.cols; c++) {
        const slot = state.board[r][c];
        const key = `${r}-${c}`;
        if (slot.faceUp || visited.has(key)) continue;

        const cells = [];
        let cr = r;
        let cc = c;
        let guard = 0;
        while (guard++ < 60) {
          const ck = `${cr}-${cc}`;
          if (visited.has(ck)) break;
          visited.add(ck);
          cells.push({ r: cr, c: cc });
          const card = state.board[cr][cc].card;
          if (!card || card.isKing) break;
          cr = suitToRow[card.suit];
          cc = rankToCol(card.rank);
          if (cr === undefined || cc < 0) break;
        }

        const palette = CYCLE_COLORS[cycles.length % CYCLE_COLORS.length];
        cycles.push({
          id: cycles.length,
          color: palette.color,
          glow: palette.glow,
          cells,
        });
      }
    }

    return { cycles, unassignedMapped };
  }

  function toggleRevealRemaining() {
    if (!state || state.phase !== 'lost') return;
    state.revealed = !state.revealed;
    activeCycleFilter = null;
    if (state.revealed && !state.cycles) {
      const result = computeHiddenCycles();
      state.cycles = result.cycles;
      state.unassignedMapped = result.unassignedMapped;
    }
    SoundFX.playFlip();
    renderAll();
  }

  /* ---- Stats ---- */
  function recordOutcome(won) {
    if (!state || state.recorded) return;
    state.recorded = true;
    const s = prefs.stats[state.deckType];
    s.games++;
    s.totalFlipped += state.flippedCount;
    if (won) {
      s.wins++;
      s.streak++;
      if (s.streak > s.bestStreak) s.bestStreak = s.streak;
    } else {
      s.losses++;
      s.streak = 0;
    }
    savePrefs();
  }

  /* ---- FLIP Flying Card Animations ---- */
  function flyCard(card, fromRect, toRect, opts = {}, onDone = () => {}) {
    if (!fromRect || !toRect || prefersReducedMotion()) {
      onDone();
      return;
    }
    const duration = opts.duration || 220;
    const el = document.createElement('div');
    el.className = 'flying-card';
    el.style.left = `${fromRect.left}px`;
    el.style.top = `${fromRect.top}px`;
    el.style.width = `${fromRect.width}px`;
    el.style.height = `${fromRect.height}px`;
    el.innerHTML = opts.flipFromBack ? CardArt.renderCardBackSVG() : CardArt.renderCardFaceSVG(card, state.deckType);
    dom.fxLayer.appendChild(el);

    const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
    const sx = toRect.width / fromRect.width;
    const sy = toRect.height / fromRect.height;

    if (opts.flipFromBack) {
      const half = Math.round(duration * 0.45);
      el.style.transition = `transform ${half}ms ease-in`;
      requestAnimationFrame(() => {
        el.style.transform = `translate(${dx * 0.45}px, ${dy * 0.45 - 16}px) scale(${((1 + sx) / 2) * 0.04}, ${(1 + sy) / 2})`;
      });
      setTimeout(() => {
        el.innerHTML = CardArt.renderCardFaceSVG(card, state.deckType);
        el.style.transition = `transform ${duration - half}ms cubic-bezier(0.2, 0.85, 0.3, 1)`;
        requestAnimationFrame(() => {
          el.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
        });
      }, half);
    } else {
      el.style.transition = `transform ${duration}ms cubic-bezier(0.22, 0.84, 0.3, 1)`;
      requestAnimationFrame(() => {
        el.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
      });
    }

    setTimeout(() => {
      el.remove();
      onDone();
    }, duration + 18);
  }

  function animateDealCardFromShoe(targetEl) {
    if (prefersReducedMotion()) return;
    const fromRect = dom.dealShoe.getBoundingClientRect();
    const toRect = targetEl.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'flying-card';
    el.style.left = `${fromRect.left}px`;
    el.style.top = `${fromRect.top}px`;
    el.style.width = `${fromRect.width}px`;
    el.style.height = `${fromRect.height}px`;
    el.style.opacity = '0.9';
    el.innerHTML = CardArt.renderCardBackSVG();
    dom.fxLayer.appendChild(el);

    const dx = toRect.left + toRect.width / 2 - (fromRect.left + fromRect.width / 2);
    const dy = toRect.top + toRect.height / 2 - (fromRect.top + fromRect.height / 2);
    const sx = toRect.width / fromRect.width;
    const sy = toRect.height / fromRect.height;

    el.style.transition = 'transform 160ms cubic-bezier(0.22, 0.85, 0.3, 1), opacity 160ms ease';
    requestAnimationFrame(() => {
      el.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
      el.style.opacity = '0.3';
    });
    setTimeout(() => el.remove(), 180);
  }

  /* ---- Celebratory Confetti ---- */
  function launchConfetti() {
    if (prefersReducedMotion()) return;
    const canvas = dom.confettiCanvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ['#f4d06f', '#e8a838', '#58d69a', '#f8f0dc', '#d84a52', '#70b3eb'];
    const particles = Array.from({ length: 130 }, () => ({
      x: canvas.width * (0.2 + Math.random() * 0.6),
      y: canvas.height * 0.32 + Math.random() * 40,
      vx: (Math.random() - 0.5) * 10,
      vy: -6 - Math.random() * 7.5,
      size: 5 + Math.random() * 7,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 0.25,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 1,
    }));

    function frame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22;
        p.vx *= 0.99;
        p.rot += p.vr;
        p.life -= 0.008;
        if (p.life <= 0) continue;
        alive++;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
        ctx.restore();
      }
      if (alive > 0) {
        confettiRAF = requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiRAF = null;
      }
    }
    confettiRAF = requestAnimationFrame(frame);
  }

  /* ---- DOM Lookup Helpers ---- */
  function getBoardSlotEl(r, c) {
    return dom.rowsContainer.querySelector(`[data-slot="${r}-${c}"]`);
  }
  function getHandSlotEl(h) {
    return dom.handSlots.querySelector(`[data-hand="${h}"]`);
  }
  function getKingSlotEl(k) {
    return dom.kingsSlots.querySelector(`[data-king="${k}"]`);
  }

  /* ---- Rendering ---- */
  function renderStaticChrome() {
    const tr = t();
    const dc = cfg();
    dom.gameTitle.textContent = tr.title;
    dom.gameSubtitle.textContent = dc.id === 'spanish' ? tr.subtitleSpanish : tr.subtitleFrench;
    dom.lblFlipped.textContent = tr.flipped;
    dom.lblKings.textContent = tr.kingsOut;
    dom.lblOdds.textContent = tr.odds;
    dom.valOdds.textContent = dc.oddsLabel;
    dom.btnNewDeal.textContent = tr.newDeal;
    dom.btnPlayAgain.textContent = tr.dealAgain;
    dom.lblHand.textContent = tr.yourHand;
    dom.lblKingsTray.textContent = tr.kingsOut;
    dom.lblAutoPlace.textContent = tr.autoPlace;
    dom.shortcutHint.textContent = tr.shortcuts;
    dom.btnLang.textContent = prefs.lang === 'en' ? 'ES' : 'EN';
    dom.btnDeckSpanish.classList.toggle('active', dc.id === 'spanish');
    dom.btnDeckFrench.classList.toggle('active', dc.id === 'french');
    dom.iconSoundOn.hidden = !prefs.sound;
    dom.iconSoundOff.hidden = prefs.sound;
    dom.btnAutoPlace.setAttribute('aria-pressed', String(prefs.autoPlace));
    updateAutoButtons();

    // Column headers
    const heads = ['<div></div>'];
    for (let c = 0; c < dc.cols; c++) {
      const rank = dc.playableRanks[c];
      const lbl = dc.colLabels(rank, prefs.lang);
      heads.push(`
        <div class="col-head" data-col-head="${c}">
          <span class="col-pos">${lbl.pos}</span>
          ${lbl.sub ? `<span class="col-sub">${lbl.sub}</span>` : ''}
        </div>`);
    }
    dom.colHeaders.innerHTML = heads.join('');

    // Build rows skeleton
    dom.rowsContainer.innerHTML = '';
    for (let r = 0; r < 4; r++) {
      const rowEl = document.createElement('div');
      rowEl.className = 'board-row';
      rowEl.dataset.row = String(r);
      rowEl.innerHTML = `<button type="button" class="suit-slot" data-suit-slot="${r}"></button>`;
      for (let c = 0; c < dc.cols; c++) {
        const slotEl = document.createElement('button');
        slotEl.type = 'button';
        slotEl.className = 'card-slot';
        slotEl.dataset.slot = `${r}-${c}`;
        slotEl.dataset.r = String(r);
        slotEl.dataset.c = String(c);
        rowEl.appendChild(slotEl);
      }
      dom.rowsContainer.appendChild(rowEl);
    }

    // Hand slots skeleton
    dom.handSlots.innerHTML = '';
    for (let h = 0; h < 4; h++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'hand-slot';
      btn.dataset.hand = String(h);
      dom.handSlots.appendChild(btn);
    }

    // Kings tray skeleton
    dom.kingsSlots.innerHTML = '';
    for (let k = 0; k < 4; k++) {
      const slot = document.createElement('div');
      slot.className = 'king-slot';
      slot.dataset.king = String(k);
      dom.kingsSlots.appendChild(slot);
    }
  }

  function updateAutoButtons() {
    const tr = t();
    dom.lblAutoFinish.textContent = autoPlayRunning ? tr.stopAuto : tr.autoPlay;
    dom.btnAutoFinish.setAttribute('aria-pressed', String(autoPlayRunning));
    const done = !state || state.phase === 'won' || state.phase === 'lost' || state.phase === 'dealing';
    dom.btnAutoFinish.disabled = done;
  }

  function renderAll() {
    if (!state) return;
    renderCounters();
    renderBoard();
    renderHand();
    renderKingsTray();
    renderActiveArea();
    renderResultBanner();
    updateAutoButtons();
  }

  function renderCounters() {
    const dc = cfg();
    dom.valFlipped.textContent = `${state.flippedCount} / ${dc.totalBoard}`;
    dom.valKings.textContent = `${state.kingsOut.length} / 4`;
    dom.valKingsTray.textContent = `${state.kingsOut.length} / 4`;
    dom.pillKings.classList.toggle('warn', state.kingsOut.length >= 3);
    dom.tableShell.classList.toggle('tension-3', state.kingsOut.length === 3 && state.phase !== 'won');
    dom.tableShell.classList.toggle('tension-4', state.kingsOut.length >= 4 && state.phase === 'lost');

    const handLeft = state.hand.filter((h) => !h.used).length;
    dom.valHandCount.textContent = `${handLeft} ${t().leftSuffix}`;
  }

  function renderBoardRowsOnlyHighlights() {
    dom.colHeaders.querySelectorAll('.col-head').forEach((el) => el.classList.remove('highlight'));
    dom.rowsContainer.querySelectorAll('.board-row').forEach((rowEl) => {
      rowEl.classList.remove('assignable', 'target-row');
    });
    dom.rowsContainer.querySelectorAll('.card-slot').forEach((slotEl) => {
      slotEl.classList.remove('target', 'assign-target');
    });
    dom.rowsContainer.querySelectorAll('.suit-slot').forEach((b) => b.classList.remove('assignable'));
  }

  function renderBoard() {
    const dc = cfg();
    const tr = t();
    const active = state.activeCard;
    const targetCol = active && !active.isKing ? rankToCol(active.rank) : -1;
    const assignedRow = active && !active.isKing ? state.suitToRow[active.suit] : undefined;

    // Highlight active column header
    dom.colHeaders.querySelectorAll('.col-head').forEach((el) => {
      const col = Number(el.dataset.colHead);
      el.classList.toggle('highlight', col === targetCol && (state.phase === 'assign-row' || state.phase === 'place-card'));
    });

    for (let r = 0; r < 4; r++) {
      const rowEl = dom.rowsContainer.querySelector(`[data-row="${r}"]`);
      const suitSlot = rowEl.querySelector(`[data-suit-slot="${r}"]`);
      const rowSuit = state.rowToSuit[r];
      const isAssignable = state.phase === 'assign-row' && !state.busy && rowSuit === null;
      const isTargetRow = state.phase === 'place-card' && assignedRow === r;

      rowEl.classList.toggle('assignable', isAssignable);
      rowEl.classList.toggle('target-row', isTargetRow);

      // Update suit badge
      suitSlot.className = 'suit-slot';
      if (rowSuit) {
        const flippedInRow = state.board[r].filter((s) => s.faceUp).length;
        const complete = flippedInRow === dc.cols;
        suitSlot.classList.add('assigned');
        if (complete) suitSlot.classList.add('complete');
        const info = suitInfo(rowSuit);
        const primaryName = prefs.lang === 'es' ? info.es : info.en;
        const altName = prefs.deckType === 'spanish' && prefs.lang === 'en' ? info.es : '';
        suitSlot.innerHTML = `
          ${CardArt.renderSuitIconSVG(rowSuit, state.deckType)}
          <span class="suit-name">${primaryName}</span>
          ${altName ? `<span class="suit-alt">${altName}</span>` : ''}
          <span class="suit-progress">${flippedInRow}/${dc.cols}</span>`;
        suitSlot.disabled = true;
        suitSlot.setAttribute('aria-label', `${tr.row} ${r + 1}: ${primaryName} (${flippedInRow}/${dc.cols})`);
      } else if (isAssignable) {
        suitSlot.classList.add('assignable');
        suitSlot.disabled = false;
        suitSlot.innerHTML = `
          <span class="row-num">${tr.row} ${r + 1}</span>
          <span class="row-cta">${tr.pickRow}</span>`;
        suitSlot.setAttribute('aria-label', `${tr.pickRow} ${r + 1}`);
      } else {
        suitSlot.disabled = true;
        suitSlot.innerHTML = `<span class="row-num">${tr.row} ${r + 1}</span>`;
        suitSlot.setAttribute('aria-label', `${tr.row} ${r + 1}`);
      }

      for (let c = 0; c < dc.cols; c++) {
        renderBoardSlot(r, c);
      }
    }
  }

  function findCycleForCell(r, c) {
    if (!state.revealed || !state.cycles) return null;
    for (const cyc of state.cycles) {
      if (cyc.cells.some((cell) => cell.r === r && cell.c === c)) {
        return cyc;
      }
    }
    return null;
  }

  function renderBoardSlot(r, c) {
    const slot = state.board[r][c];
    const el = getBoardSlotEl(r, c);
    if (!el) return;

    const active = state.activeCard;
    const targetCol = active && !active.isKing ? rankToCol(active.rank) : -1;
    const assignedRow = active && !active.isKing ? state.suitToRow[active.suit] : undefined;
    const isTarget = state.phase === 'place-card' && !state.busy && assignedRow === r && targetCol === c;
    const isAssignTarget = state.phase === 'assign-row' && !state.busy && state.rowToSuit[r] === null && targetCol === c;

    el.className = 'card-slot';
    el.style.removeProperty('--cycle-color');
    el.style.removeProperty('--cycle-glow');

    if (!slot.dealt) {
      el.innerHTML = '';
      el.disabled = true;
      return;
    }

    if (slot.faceUp) {
      el.classList.add('face-up');
      if (lastPlacedKey === `${r}-${c}`) el.classList.add('just-placed');
      el.innerHTML = `<div class="card-entity" style="transform: rotate(${slot.card.tilt}deg)">${CardArt.renderCardFaceSVG(slot.card, state.deckType)}</div>`;
      el.disabled = true;
      el.setAttribute('aria-label', `${cardDisplayName(slot.card)}`);
      return;
    }

    if (state.revealed && state.phase === 'lost') {
      const cyc = findCycleForCell(r, c);
      el.classList.add('revealed-cycle');
      if (cyc) {
        el.style.setProperty('--cycle-color', cyc.color);
        el.style.setProperty('--cycle-glow', cyc.glow);
        if (activeCycleFilter !== null && activeCycleFilter !== cyc.id) {
          el.classList.add('cycle-dim');
        }
      }
      el.innerHTML = `
        <div class="card-entity">${CardArt.renderCardFaceSVG(slot.card, state.deckType)}</div>
        ${cyc ? `<span class="cycle-tag">C${cyc.id + 1}</span>` : ''}`;
      el.disabled = true;
      el.setAttribute('aria-label', `${cardDisplayName(slot.card)}${cyc ? `, Cycle ${cyc.id + 1}` : ''}`);
      return;
    }

    if (isTarget) {
      el.classList.add('target');
      el.disabled = false;
      el.setAttribute('aria-label', `Place ${cardDisplayName(active)} here`);
    } else if (isAssignTarget) {
      el.classList.add('assign-target');
      el.disabled = false;
      el.setAttribute('aria-label', `Assign Row ${r + 1} and place ${cardDisplayName(active)}`);
    } else {
      el.disabled = !(state.phase === 'assign-row' && !state.busy && state.rowToSuit[r] === null);
      el.setAttribute('aria-label', `Row ${r + 1}, Column ${c + 1} face down`);
    }

    el.innerHTML = `<div class="card-entity">${CardArt.renderCardBackSVG()}</div>`;
  }

  function renderHand() {
    const canPick = state.phase === 'pick-hand' && !state.busy;
    for (let h = 0; h < 4; h++) {
      const hSlot = state.hand[h];
      const el = getHandSlotEl(h);
      if (!el) continue;
      el.className = 'hand-slot';
      if (!hSlot.dealt) {
        el.innerHTML = '';
        el.disabled = true;
        continue;
      }
      if (hSlot.used) {
        el.classList.add('empty-used');
        el.innerHTML = '';
        el.disabled = true;
        el.setAttribute('aria-label', `Hand card ${h + 1} played`);
      } else {
        if (canPick) el.classList.add('selectable');
        el.disabled = !canPick;
        el.innerHTML = `
          <div class="card-entity">${CardArt.renderCardBackSVG()}</div>
          <span class="slot-key">${h + 1}</span>`;
        el.setAttribute('aria-label', `Hand card ${h + 1}, face down`);
      }
    }
  }

  function renderKingsTray() {
    for (let k = 0; k < 4; k++) {
      const el = getKingSlotEl(k);
      if (!el) continue;
      const king = state.kingsOut[k];
      if (king) {
        el.className = 'king-slot filled';
        el.innerHTML = `<div class="card-entity" style="transform: rotate(${king.tilt}deg)">${CardArt.renderCardFaceSVG(king, state.deckType)}</div>`;
      } else {
        el.className = 'king-slot';
        el.innerHTML = '';
      }
    }
  }

  function renderActiveArea() {
    const tr = t();
    const card = state.activeCard;

    if (card) {
      dom.wellEmpty.hidden = true;
      dom.activeCardMount.innerHTML = `<div class="card-entity">${CardArt.renderCardFaceSVG(card, state.deckType)}</div>`;
    } else {
      dom.wellEmpty.hidden = false;
      dom.activeCardMount.innerHTML = '';
    }

    if (state.phase === 'dealing') {
      dom.activeCardName.textContent = tr.dealing;
      dom.activePrompt.textContent = tr.dealingHint;
    } else if (state.phase === 'pick-hand') {
      dom.activeCardName.textContent = state.kingsOut.length === 0 && state.flippedCount === 0 ? tr.ready : tr.yourHand;
      dom.activePrompt.textContent = state.kingsOut.length === 0 ? tr.promptPickHand : tr.promptPickNextHand;
    } else if (state.phase === 'assign-row' && card) {
      const colPos = rankToCol(card.rank) + 1;
      const freeRows = [0, 1, 2, 3].filter((r) => state.rowToSuit[r] === null);
      const extra =
        prefs.deckType === 'spanish' && (card.rank === 10 || card.rank === 11)
          ? ` (${card.rank === 10 ? 'Sota' : 'Caballo'})`
          : '';
      dom.activeCardName.textContent = cardDisplayName(card);
      dom.activePrompt.textContent =
        freeRows.length === 1
          ? tr.promptAssignLast(cardDisplayName(card), freeRows[0] + 1, colPos)
          : tr.promptAssign(cardDisplayName(card), colPos, extra);
    } else if (state.phase === 'place-card' && card) {
      const r = state.suitToRow[card.suit];
      const colPos = rankToCol(card.rank) + 1;
      dom.activeCardName.textContent = cardDisplayName(card);
      dom.activePrompt.textContent = tr.promptPlace(cardDisplayName(card), suitDisplayName(card.suit), r + 1, colPos);
    } else if (state.phase === 'king-anim' && card) {
      dom.activeCardName.textContent = cardDisplayName(card);
      dom.activePrompt.textContent = tr.promptKing(cardDisplayName(card), state.kingsOut.length + 1);
    } else if (state.phase === 'won') {
      dom.activeCardName.textContent = tr.winBadge;
      dom.activePrompt.textContent = tr.winDetail;
    } else if (state.phase === 'lost') {
      dom.activeCardName.textContent = tr.lossBadge;
      const rem = cfg().totalBoard - state.flippedCount;
      dom.activePrompt.textContent = tr.lossDetail(rem);
    }
  }

  function renderResultBanner() {
    const tr = t();
    const dc = cfg();
    if (state.phase === 'won') {
      dom.resultBanner.hidden = false;
      dom.resultBanner.className = 'result-banner win';
      dom.resultBadge.textContent = tr.winBadge;
      dom.resultHeading.textContent = tr.winHeading(dc.totalBoard);
      dom.resultDetail.textContent = tr.winDetail;
      dom.btnReveal.hidden = true;
      dom.cycleLegend.hidden = true;
      return;
    }

    if (state.phase === 'lost') {
      const rem = dc.totalBoard - state.flippedCount;
      dom.resultBanner.hidden = false;
      dom.resultBanner.className = 'result-banner loss';
      dom.resultBadge.textContent = tr.lossBadge;
      dom.resultHeading.textContent = tr.lossHeading(state.flippedCount, dc.totalBoard);
      dom.resultDetail.textContent =
        state.revealed && state.unassignedMapped
          ? `${tr.lossDetail(rem)} ${tr.cycleUnassignedNote}`
          : tr.lossDetail(rem);
      dom.btnReveal.hidden = false;
      dom.btnReveal.textContent = state.revealed ? tr.hideRemaining : tr.revealRemaining;

      if (state.revealed && state.cycles && state.cycles.length > 0) {
        dom.cycleLegend.hidden = false;
        const chips = state.cycles.map(
          (cyc) => `<button type="button" class="cycle-chip ${activeCycleFilter === cyc.id ? 'active' : ''}" data-cycle="${cyc.id}" style="--cycle-color: ${cyc.color}">
            <span class="cycle-swatch"></span>${tr.cycleChip(cyc.id + 1, cyc.cells.length)}
          </button>`
        );
        if (state.cycles.length > 1) {
          chips.push(
            `<button type="button" class="cycle-chip ${activeCycleFilter === null ? 'active' : ''}" data-cycle="all" style="--cycle-color: #e4be6b">${tr.cycleAll}</button>`
          );
        }
        dom.cycleLegend.innerHTML = chips.join('');
      } else {
        dom.cycleLegend.hidden = true;
      }
      return;
    }

    dom.resultBanner.hidden = true;
    dom.cycleLegend.hidden = true;
  }

  /* ---- Modals ---- */
  function openRules() {
    const tr = t();
    dom.rulesTitle.textContent = tr.rulesTitle;
    dom.rulesBody.innerHTML = tr.rulesHtml;
    dom.modalRules.hidden = false;
  }

  function openStats() {
    const tr = t();
    const dc = cfg();
    const s = prefs.stats[dc.id];
    const rate = s.games > 0 ? `${((s.wins / s.games) * 100).toFixed(1)}%` : '—';
    const avg = s.games > 0 ? `${(s.totalFlipped / s.games).toFixed(1)} / ${dc.totalBoard}` : '—';
    dom.statsTitle.textContent = `${tr.statsTitle} · ${dc.id === 'spanish' ? tr.deckTagSpanish : tr.deckTagFrench}`;
    dom.statsBody.innerHTML = `
      <div class="stats-grid">
        <div class="stat-box"><div class="stat-num">${s.games}</div><div class="stat-lbl">${tr.statGames}</div></div>
        <div class="stat-box"><div class="stat-num">${s.wins}</div><div class="stat-lbl">${tr.statWins}</div></div>
        <div class="stat-box"><div class="stat-num">${rate}</div><div class="stat-lbl">${tr.statRate}</div></div>
        <div class="stat-box"><div class="stat-num">${dc.oddsLabel}</div><div class="stat-lbl">${tr.statOdds}</div></div>
        <div class="stat-box"><div class="stat-num">${s.bestStreak}</div><div class="stat-lbl">${tr.statStreak}</div></div>
        <div class="stat-box"><div class="stat-num">${avg}</div><div class="stat-lbl">${tr.statAvg}</div></div>
      </div>
      <div class="stats-footer">
        <button type="button" class="ghost-btn" id="btn-reset-stats">${tr.resetStats}</button>
        <button type="button" class="primary-btn" data-close="modal-stats">${tr.close}</button>
      </div>`;
    dom.modalStats.hidden = false;
    const rst = document.getElementById('btn-reset-stats');
    if (rst) {
      rst.addEventListener('click', () => {
        prefs.stats[dc.id] = defaultStats()[dc.id];
        savePrefs();
        openStats();
      });
    }
  }

  /* ---- Event Binding ---- */
  function bindEvents() {
    // Clicking board during deal skips animation cleanly
    dom.tableArea.addEventListener('click', (e) => {
      if (state && state.phase === 'dealing') {
        finishDealingImmediately();
        return;
      }

      const suitBtn = e.target.closest('.suit-slot');
      if (suitBtn && state && state.phase === 'assign-row') {
        assignRowAndPlace(Number(suitBtn.dataset.suitSlot));
        return;
      }

      const slotBtn = e.target.closest('.card-slot');
      if (slotBtn && state) {
        const r = Number(slotBtn.dataset.r);
        if (state.phase === 'assign-row' && state.rowToSuit[r] === null) {
          assignRowAndPlace(r);
          return;
        }
        if (state.phase === 'place-card') {
          const targetR = state.activeCard ? state.suitToRow[state.activeCard.suit] : undefined;
          const targetC = state.activeCard ? rankToCol(state.activeCard.rank) : -1;
          if (r === targetR && Number(slotBtn.dataset.c) === targetC) {
            placeActiveCard();
          }
          return;
        }
      }

      const rowEl = e.target.closest('.board-row');
      if (rowEl && state && state.phase === 'assign-row') {
        const r = Number(rowEl.dataset.row);
        if (state.rowToSuit[r] === null) assignRowAndPlace(r);
      }
    });

    dom.handSlots.addEventListener('click', (e) => {
      const btn = e.target.closest('.hand-slot');
      if (!btn) return;
      pickHandCard(Number(btn.dataset.hand));
    });

    dom.cycleLegend.addEventListener('click', (e) => {
      const chip = e.target.closest('.cycle-chip');
      if (!chip) return;
      const val = chip.dataset.cycle;
      activeCycleFilter = val === 'all' ? null : Number(val);
      renderBoard();
      renderResultBanner();
    });

    dom.btnDeckSpanish.addEventListener('click', () => {
      if (prefs.deckType === 'spanish') return;
      prefs.deckType = 'spanish';
      savePrefs();
      startNewGame();
    });

    dom.btnDeckFrench.addEventListener('click', () => {
      if (prefs.deckType === 'french') return;
      prefs.deckType = 'french';
      savePrefs();
      startNewGame();
    });

    dom.btnLang.addEventListener('click', () => {
      prefs.lang = prefs.lang === 'en' ? 'es' : 'en';
      savePrefs();
      renderStaticChrome();
      renderAll();
    });

    dom.btnSound.addEventListener('click', () => {
      prefs.sound = !prefs.sound;
      SoundFX.setEnabled(prefs.sound);
      savePrefs();
      dom.iconSoundOn.hidden = !prefs.sound;
      dom.iconSoundOff.hidden = prefs.sound;
    });

    dom.btnAutoPlace.addEventListener('click', () => {
      prefs.autoPlace = !prefs.autoPlace;
      savePrefs();
      dom.btnAutoPlace.setAttribute('aria-pressed', String(prefs.autoPlace));
      if (prefs.autoPlace && state && state.phase === 'place-card' && !state.busy) {
        scheduleAutoPlace();
      }
    });

    dom.btnAutoFinish.addEventListener('click', toggleAutoPlay);
    dom.btnNewDeal.addEventListener('click', () => startNewGame());
    dom.btnPlayAgain.addEventListener('click', () => startNewGame());
    dom.btnReveal.addEventListener('click', toggleRevealRemaining);
    dom.btnRules.addEventListener('click', openRules);
    dom.btnStats.addEventListener('click', openStats);

    // Close modals
    document.body.addEventListener('click', (e) => {
      const closeBtn = e.target.closest('[data-close]');
      if (closeBtn) {
        const target = document.getElementById(closeBtn.dataset.close);
        if (target) target.hidden = true;
      }
      if (e.target.classList.contains('modal-backdrop')) {
        e.target.hidden = true;
      }
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dom.modalRules.hidden = true;
        dom.modalStats.hidden = true;
        return;
      }
      if (!dom.modalRules.hidden || !dom.modalStats.hidden) return;
      if (!state) return;

      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        if (state.phase === 'pick-hand') {
          pickHandCard(idx);
        } else if (state.phase === 'assign-row') {
          assignRowAndPlace(idx);
        }
      } else if (e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') return;
        e.preventDefault();
        if (state.phase === 'dealing') {
          finishDealingImmediately();
        } else if (state.phase === 'place-card') {
          placeActiveCard();
        } else if (state.phase === 'pick-hand') {
          const nextH = state.hand.findIndex((h) => !h.used);
          if (nextH >= 0) pickHandCard(nextH);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (state.phase === 'lost') toggleRevealRemaining();
      } else if (e.key === 'n' || e.key === 'N') {
        startNewGame();
      }
    });

    window.addEventListener('resize', () => {
      if (confettiRAF) {
        dom.confettiCanvas.width = window.innerWidth;
        dom.confettiCanvas.height = window.innerHeight;
      }
    });
  }

  bindEvents();
  startNewGame();
})();
