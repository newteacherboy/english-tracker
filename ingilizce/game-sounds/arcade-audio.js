(() => {
  'use strict';
  const assets = new URL('.', document.currentScript.src);
  window.dmArcadeAudio = track => {
    let context, resumePending, music, playing = false, duckTimer;
    const musicVolume = .24;
    function unlock(event) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          if (!context || context.state === 'closed') context = new AudioContext();
          if (context.state !== 'running' && (!resumePending || event?.isTrusted)) {
            const attempt = Promise.resolve(context.resume()).catch(() => {});
            resumePending = attempt;
            void attempt.then(() => { if (resumePending === attempt) resumePending = null; });
          }
        }
      } catch {}
      return context;
    }
    function syncMusic() {
      if (!playing || document.hidden) return music?.pause();
      if (!music) {
        music = new Audio(new URL(track + '.mp3', assets).href);
        music.loop = true;
        music.volume = musicVolume;
      }
      music.play()?.catch(() => {});
    }
    function playMusic(value) {
      playing = value;
      if (value) unlock();
      syncMusic();
    }
    function duck(duration = 360) {
      if (!music) return;
      music.volume = .07;
      clearTimeout(duckTimer);
      duckTimer = setTimeout(() => { music.volume = musicVolume; }, duration);
    }
    function resumeAudio(event) {
      if (document.hidden) return music?.pause();
      if (context || playing) unlock(event);
      if (playing && music?.paused) syncMusic();
    }
    for (const event of ['pointerdown', 'touchend', 'click', 'keydown']) {
      addEventListener(event, resumeAudio, {capture:true, passive:true});
    }
    document.addEventListener('visibilitychange', resumeAudio);
    addEventListener('pagehide', () => music?.pause());
    addEventListener('pageshow', resumeAudio);
    return {unlock, playMusic, duck};
  };
})();
