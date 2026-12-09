/* Plays only the pre-rendered Papi video voice. */
(() => {
  let context, source, ringTimer, generation = 0;
  const banks = new Map();
  const root = new URL("./", document.currentScript.src);
  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return Promise.reject(new Error("audio-unsupported"));
    context ??= new AudioContext();
    return context.resume();
  }
  function bank(level) {
    if (level !== "shared") {
      for (const key of banks.keys()) if (key !== "shared" && key !== level) banks.delete(key);
    }
    if (!banks.has(level)) {
      const load = fetch(new URL("papi-v1-" + level + ".mp3", root), {
        signal: AbortSignal.timeout?.(15000)
      }).then(response => {
        if (!response.ok) throw Error("audio-unavailable");
        return response.arrayBuffer();
      }).then(bytes => context.decodeAudioData(bytes)).catch(error => {
        banks.delete(level);
        throw error;
      });
      banks.set(level, load);
    }
    return banks.get(level);
  }
  function stop() {
    generation++;
    if (source) {
      try { source.stop(); } catch {}
      source = null;
    }
  }
  async function play(parts, rate, onStart) {
    stop();
    const ticket = generation;
    if (!context) throw Error("audio-locked");
    await context.resume();
    const clips = parts.map(text => window.DMPapiVideoAudio[text]);
    if (!clips.length || clips.some(clip => !clip)) throw Error("audio-missing");
    const buffers = await Promise.all(clips.map(([level]) => bank(level)));
    for (const [index, [, offset, duration]] of clips.entries()) {
      if (generation !== ticket) return;
      if (index === 0) onStart();
      await new Promise((resolve, reject) => {
        const next = context.createBufferSource();
        source = next;
        next.buffer = buffers[index];
        next.playbackRate.value = rate;
        next.connect(context.destination);
        next.onended = () => {
          next.disconnect();
          if (source === next) source = null;
          resolve();
        };
        try { next.start(0, offset, duration); }
        catch (error) {
          source = null;
          next.disconnect();
          reject(error);
        }
      });
    }
  }
  function stopRing() { clearInterval(ringTimer); ringTimer = null; }
  function ring(isOpen) {
    stopRing();
    unlock().then(() => {
      if (!isOpen()) return;
      const chime = () => {
        if (!isOpen()) { stopRing(); return; }
        [440, 660, 523].forEach((frequency, index) => {
          const time = context.currentTime + index * .15;
          const note = context.createOscillator(), volume = context.createGain();
          note.frequency.value = frequency;
          volume.gain.setValueAtTime(.0001, time);
          volume.gain.exponentialRampToValueAtTime(.075, time + .018);
          volume.gain.exponentialRampToValueAtTime(.0001, time + .14);
          note.connect(volume).connect(context.destination);
          note.start(time);
          note.stop(time + .15);
        });
      };
      chime();
      ringTimer = setInterval(chime, 1800);
    }).catch(() => {});
  }
  window.dmPapiVideoVoice = {unlock, play, stop, ring, stopRing, warm: level => {
    if (context) void bank(level).catch(() => {});
  }};
})();
