(() => {
  'use strict';
  const assets = new URL('.', document.currentScript.src);
  window.dmArcadeAudio = track => {
    let context, music, playing = false, duckTimer;
    const musicVolume = .24;
    function unlock() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) {
          context ??= new AudioContext();
          if (context.state !== 'running') context.resume().catch(() => {});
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
    addEventListener('pointerdown', () => {
      unlock();
      if (playing && music?.paused) syncMusic();
    }, {capture:true, passive:true});
    document.addEventListener('visibilitychange', syncMusic);
    addEventListener('pagehide', () => music?.pause());
    addEventListener('pageshow', syncMusic);
    return {unlock, playMusic, duck};
  };
})();
