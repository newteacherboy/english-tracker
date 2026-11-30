/* Presentation shared by the weekly results sheet and the champion announcement. */
(() => {
  'use strict';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Map();

  function playWhenVisible() {
    if (!active.size || document.hidden) return;
    const audio = window.dmNoticeSurface?.audioContext();
    if (audio?.state !== 'running') return;
    for (const [root, effect] of active) {
      if (effect.sounded || !root.isConnected || !root.getClientRects().length) continue;
      effect.sounded = true;
      playFanfare(audio);
    }
  }

  function playFanfare(audio) {
    const now = audio.currentTime;
    const output = audio.createGain();
    output.gain.value = .68;
    output.connect(audio.destination);

    const pop = audio.createBuffer(1, Math.ceil(audio.sampleRate * .16), audio.sampleRate);
    const samples = pop.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = (Math.random() * 2 - 1) * Math.exp(-9 * i / samples.length);
    }
    const burst = audio.createBufferSource();
    burst.buffer = pop;
    const accent = audio.createGain();
    accent.gain.value = .23;
    burst.connect(accent).connect(output);
    burst.start(now);

    for (const [delay, frequency] of [[.03, 523.25], [.13, 659.25], [.23, 783.99], [.37, 1046.5]]) {
      const at = now + delay;
      const note = audio.createOscillator();
      const envelope = audio.createGain();
      note.type = 'triangle';
      note.frequency.value = frequency;
      envelope.gain.setValueAtTime(.0001, at);
      envelope.gain.exponentialRampToValueAtTime(.12, at + .018);
      envelope.gain.exponentialRampToValueAtTime(.0001, at + .31);
      note.connect(envelope).connect(output);
      note.start(at);
      note.stop(at + .32);
      note.onended = () => {
        if (delay !== .37) return;
        output.disconnect();
      };
    }
  }

  function scatter(stage) {
    const confetti = document.createElement('div');
    confetti.className = 'dm-league-confetti';
    confetti.setAttribute('aria-hidden', 'true');
    const { width, height } = stage.getBoundingClientRect();
    for (let i = 0; i < 44; i++) {
      const piece = document.createElement('i');
      const side = i % 2 === 0 ? -1 : 1;
      piece.style.setProperty('--x', side * width * (.08 + (i * 47 % 100) / 245) + 'px');
      piece.style.setProperty('--y', -height * (.18 + (i * 37 % 100) / 280) + 'px');
      piece.style.setProperty('--fall', Math.min(140, height * .45) + 'px');
      piece.style.setProperty('--turn', side * (140 + i * 67 % 460) + 'deg');
      piece.style.setProperty('--delay', (i % 7) * 20 + 'ms');
      confetti.append(piece);
    }
    stage.append(confetti);
    return confetti;
  }

  function start(root, mascot, stage) {
    if (!mascot || !stage || active.has(root)) return;
    const effect = { mascot };
    active.set(root, effect);
    const audio = window.dmNoticeSurface?.audioContext();
    if (audio?.state === 'running') playWhenVisible();
    else if (audio) void audio.resume().then(playWhenVisible).catch(() => {});
    if (reducedMotion.matches) return;

    mascot.classList.add('dm-league-clapping');
    effect.confetti = scatter(stage);
  }

  function stop(root) {
    const effect = active.get(root);
    if (!effect) return;
    active.delete(root);
    effect.confetti?.remove();
    effect.mascot.classList.remove('dm-league-clapping');
  }

  document.addEventListener('visibilitychange', playWhenVisible);
  window.dmLeagueCelebration = { start, stop, playWhenVisible };
})();
