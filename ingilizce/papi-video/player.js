/* Plays only the pre-rendered Papi video voice (v2) from Supabase Storage.
 * Uses AudioContext for sample-accurate, zero-seek-bug playback at native 1.0x speed
 * and pitch-preserved HTMLAudioElement WAV slices when the user selects Slow/Fast speed. */
(() => {
  const REMOTE_BASE = "https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/ses/papi-video/v2/";
  let context, source, activeAudio = null, activeBlobUrl = null, ringTimer, generation = 0;
  const banks = new Map();

  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return Promise.reject(new Error("audio-unsupported"));
    context ??= new AudioContext();
    return context.resume();
  }

  function bank(bankKey) {
    if (bankKey !== "shared") {
      for (const key of banks.keys()) if (key !== "shared" && key !== bankKey) banks.delete(key);
    }
    if (!banks.has(bankKey)) {
      const load = fetch(REMOTE_BASE + "papi-v2-" + bankKey + ".mp3", {
        mode: "cors",
        credentials: "omit",
        signal: AbortSignal.timeout?.(15000)
      }).then(response => {
        if (!response.ok) throw Error("audio-unavailable");
        return response.arrayBuffer();
      }).then(bytes => {
        if (!context) {
          const AudioContext = window.AudioContext || window.webkitAudioContext;
          if (!AudioContext) throw Error("audio-unsupported");
          context = new AudioContext();
        }
        return context.decodeAudioData(bytes);
      }).catch(error => {
        banks.delete(bankKey);
        throw error;
      });
      banks.set(bankKey, load);
    }
    return banks.get(bankKey);
  }

  function clearActiveAudio() {
    if (activeAudio) {
      const a = activeAudio;
      activeAudio = null;
      a.onplaying = a.onended = a.onerror = null;
      try { a.pause(); a.removeAttribute("src"); } catch {}
    }
    if (activeBlobUrl) {
      const u = activeBlobUrl;
      activeBlobUrl = null;
      try { URL.revokeObjectURL(u); } catch {}
    }
  }

  function stop() {
    generation++;
    if (source) {
      try { source.stop(); } catch {}
      try { source.disconnect(); } catch {}
      source = null;
    }
    clearActiveAudio();
  }

  function sliceToWavBlob(audioBuffer, offset, duration) {
    const sr = audioBuffer.sampleRate;
    const startSample = Math.max(0, Math.floor(offset * sr));
    const endSample = Math.min(audioBuffer.length, Math.ceil((offset + duration) * sr));
    const length = Math.max(1, endSample - startSample);
    const pcm = audioBuffer.getChannelData(0);
    const buf = new ArrayBuffer(44 + length * 2);
    const view = new DataView(buf);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + length * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, 1, true);
    view.setUint32(24, sr, true);
    view.setUint32(28, sr * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, length * 2, true);
    let pos = 44;
    for (let i = startSample; i < endSample; i++) {
      const s = Math.max(-1, Math.min(1, pcm[i] || 0));
      view.setInt16(pos, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      pos += 2;
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  function playViaBuffer(audioBuffer, offset, duration, rate, ticket, onClipStart) {
    return new Promise((resolve, reject) => {
      if (generation !== ticket) { resolve(); return; }
      const next = context.createBufferSource();
      source = next;
      next.buffer = audioBuffer;
      next.playbackRate.value = rate;
      next.connect(context.destination);
      next.onended = () => {
        try { next.disconnect(); } catch {}
        if (source === next) source = null;
        resolve();
      };
      try {
        onClipStart?.();
        next.start(0, offset, duration);
      } catch (error) {
        source = null;
        try { next.disconnect(); } catch {}
        reject(error);
      }
    });
  }

  function playPitchPreserved(audioBuffer, offset, duration, rate, ticket, onClipStart) {
    if (typeof window.Audio !== "function" || typeof URL?.createObjectURL !== "function") {
      return playViaBuffer(audioBuffer, offset, duration, rate, ticket, onClipStart);
    }
    return new Promise((resolve, reject) => {
      if (generation !== ticket) { resolve(); return; }
      clearActiveAudio();
      const blob = sliceToWavBlob(audioBuffer, offset, duration);
      const url = URL.createObjectURL(blob);
      const a = new window.Audio();
      activeAudio = a;
      activeBlobUrl = url;
      a.preservesPitch = true;
      a.mozPreservesPitch = true;
      a.webkitPreservesPitch = true;
      a.playbackRate = rate;
      a.volume = 1;
      let settled = false;
      const done = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (activeAudio === a) clearActiveAudio();
        if (err) reject(err); else resolve();
      };
      const timer = setTimeout(() => done(Error("audio-unavailable")), Math.max(8000, (duration / rate) * 1000 + 4000));
      a.onplaying = () => { if (!settled && generation === ticket) onClipStart?.(); };
      a.onended = () => done();
      a.onerror = () => done(Error("audio-unavailable"));
      a.src = url;
      const p = a.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (settled || generation !== ticket) { done(); return; }
          // Fall back to sample-accurate AudioContext if HTMLAudioElement is blocked by autoplay
          clearTimeout(timer);
          settled = true;
          if (activeAudio === a) clearActiveAudio();
          playViaBuffer(audioBuffer, offset, duration, rate, ticket, onClipStart).then(resolve, reject);
        });
      }
    });
  }

  const audioUrl = new URL('audio-index.js?v=20261209-v2-ava', document.currentScript?.src || new URL('papi-video/player.js',location.href)).href;
  let loadingIndex;
  function audioIndex() {
    if (window.DMPapiVideoAudio) return Promise.resolve(window.DMPapiVideoAudio);
    if (!loadingIndex) loadingIndex = new Promise((resolve,reject) => {
      const tag = document.createElement('script');
      tag.src = audioUrl;
      const timer = setTimeout(fail,12000);
      function fail() {
        clearTimeout(timer);
        tag.remove();
        reject(Error('audio-index-unavailable'));
      }
      tag.onerror = fail;
      tag.onload = () => {
        clearTimeout(timer);
        if (!window.DMPapiVideoAudio) return fail();
        resolve(window.DMPapiVideoAudio);
      };
      document.head.appendChild(tag);
    }).catch(error => { loadingIndex = null; throw error; });
    return loadingIndex;
  }
  async function play(parts, rate, onStart) {
    stop();
    const ticket = generation;
    await unlock();
    const index = await audioIndex();
    if (ticket !== generation) return;
    const clips = parts.map(text => index[text]);
    if (!clips.length || clips.some(clip => !clip)) throw Error("audio-missing");
    const uniqueBanks = [...new Set(clips.map(([b]) => b))];
    const loadedPairs = await Promise.all(uniqueBanks.map(async b => [b, await bank(b)]));
    const bufferByBank = Object.fromEntries(loadedPairs);
    const safeRate = Math.min(1.5, Math.max(0.5, Number(rate) || 1));
    let announced = false;
    const announce = () => { if (!announced) { announced = true; onStart?.(); } };
    for (const [b, offset, duration] of clips) {
      if (generation !== ticket) return;
      const audioBuffer = bufferByBank[b];
      if (Math.abs(safeRate - 1) < 0.02) {
        await playViaBuffer(audioBuffer, offset, duration, 1, ticket, announce);
      } else {
        await playPitchPreserved(audioBuffer, offset, duration, safeRate, ticket, announce);
      }
    }
  }

  function stopRing() { clearInterval(ringTimer); ringTimer = null; }
  function ring(isOpen) {
    void audioIndex().catch(() => {});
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

  window.dmPapiVideoVoice = {
    unlock,
    play,
    stop,
    ring,
    stopRing,
    warm: bankKey => {
      if (bankKey && context) void bank(bankKey).catch(() => {});
    }
  };
})();
