/* Classroom-only input protection. Single taps and multi-player input stay native. */
(() => {
  'use strict';
  const frameMode = document.currentScript?.hasAttribute('data-classroom-game');
  if (!frameMode && !window.dmTeacherPortalMode) return;

  const classroomRoots = [
    '#halatCekmeOverlay', '#dmCastleWarsOverlay', '.dm-sr-overlay',
    '#kelimeGolu', '#wordWheel', '#papiCards', '#dmKartopu.kt-classroom',
    '#dmGameIntro', '.game-modal-overlay', '.gg-classroom-card',
    'dialog[aria-label$=" · Sınıfta Oyna"]'
  ].join(',');
  const scope = frameMode ? 'html' : ':is(' + classroomRoots + ')';
  const editable = 'input,textarea,select,[contenteditable]:not([contenteditable="false"])';
  const inGame = event => frameMode || !!event.target?.closest?.(classroomRoots);
  const editing = event => !!event.target?.closest?.(editable);

  // Low specificity leaves game-specific drag/pan controls (touch-action:none)
  // intact, while removing the browser's double-tap zoom from default surfaces.
  const css = document.createElement('style');
  css.textContent =
    ':where(' + scope + '),:where(' + scope + ') :where(*){touch-action:manipulation}' +
    scope + ',' + scope + ' *{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    scope + ' :is(' + editable + '),' + scope + ' :is(' + editable + ') *{-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default}';
  document.head.append(css);

  const block = event => {
    if (!inGame(event) || editing(event)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  document.addEventListener('dblclick', block, true);
  document.addEventListener('selectstart', block, true);

  // A repeated launch tap must not open a second game. Do not debounce game
  // answers, canvas input or different players' touches.
  if (!frameMode) document.addEventListener('click', event => {
    if (event.detail > 1 && event.target?.closest?.('.gg-classroom-card')) block(event);
  }, true);
})();
