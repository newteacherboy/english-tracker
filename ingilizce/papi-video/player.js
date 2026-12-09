/* Plays only the pre-rendered Papi video voice (v2) from Supabase Storage with pitch-preserved playback. */
(() => {
  const REMOTE_BASE = "https://nxfqlutulxqzqgwewssd.supabase.co/storage/v1/object/public/ses/papi-video/v2/";
  const SILENT_WAV = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
  let context, ringTimer, generation = 0;
  let audioEl = null, activeTimer = 0, activeCleanup = null, audioUnlocked = false;
  const banks = new Map(); // bankKey -> Promise<string (blob URL)>
  const blobUrls = new Map(); // bankKey -> string

  function getAudio() {
    if (audioEl) return audioEl;
    if (typeof window.Audio !== "function") return null;
    audioEl = new window.Audio();
    audioEl.preload = "auto";
    audioEl.crossOrigin = "anonymous";
    audioEl.preservesPitch = true;
    audioEl.mozPreservesPitch = true;
    audioEl.webkitPreservesPitch = true;
    return audioEl;
  }

  function unlock() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const ctxPromise = AudioContext
      ? ((context ??= new AudioContext()), context.resume().catch(() => {}))
      : Promise.resolve();
    const a = getAudio();
    if (a && !audioUnlocked && !activeCleanup) {
      try {
        a.muted = true;
        a.src = SILENT_WAV;
        const p = a.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (!activeCleanup) { try { a.pause(); a.currentTime = 0; } catch {} a.muted = false; }
            audioUnlocked = true;
          }).catch(() => { if (!activeCleanup) a.muted = false; });
        } else {
          a.muted = false;
          audioUnlocked = true;
        }
      } catch { try { a.muted = false; } catch {} }
    }
    return ctxPromise;
  }

  function evictOtherBanks(keepKey) {
    if (keepKey === "shared") return;
    for (const key of [...banks.keys()]) {
      if (key !== "shared" && key !== keepKey) {
        banks.delete(key);
        const url = blobUrls.get(key);
        if (url) {
          blobUrls.delete(key);
          try { URL.revokeObjectURL(url); } catch {}
        }
      }
    }
  }

  function bank(bankKey) {
    evictOtherBanks(bankKey);
    if (!banks.has(bankKey)) {
      const load = fetch(REMOTE_BASE + "papi-v2-" + bankKey + ".mp3", {
        mode: "cors",
        credentials: "omit",
        signal: AbortSignal.timeout?.(15000)
      }).then(response => {
        if (!response.ok) throw Error("audio-unavailable");
        return response.blob();
      }).then(blob => {
        if (!blob || blob.size < 256) throw Error("audio-unavailable");
        const url = URL.createObjectURL(blob);
        blobUrls.set(bankKey, url);
        return url;
      }).catch(error => {
        banks.delete(bankKey);
        throw error;
      });
      banks.set(bankKey, load);
    }
    return banks.get(bankKey);
  }

  function stop() {
    generation++;
    clearTimeout(activeTimer);
    activeTimer = 0;
    if (activeCleanup) {
      const fn = activeCleanup;
      activeCleanup = null;
      fn();
    }
    if (audioEl) {
      try { audioEl.pause(); } catch {}
    }
  }

  function playSlice(blobUrl, offset, duration, rate, ticket, onClipStart) {
    const a = getAudio();
    if (!a) return Promise.reject(Error("audio-unsupported"));
    const safeRate = Math.min(1.5, Math.max(0.5, Number(rate) || 1));
    return new Promise((resolve, reject) => {
      let settled = false, started = false, endTimer = 0;
      const targetEnd = offset + duration;
      const cleanup = () => {
        clearTimeout(endTimer);
        clearTimeout(activeTimer);
        a.onplaying = a.ontimeupdate = a.onended = a.onerror = a.onloadedmetadata = a.onseeked = null;
        if (activeCleanup === cleanup) activeCleanup = null;
      };
      const finish = (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        try { a.pause(); } catch {}
        if (err) reject(err); else resolve();
      };
      activeCleanup = () => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve();
      };

      const startPlayback = () => {
        if (settled || generation !== ticket) { finish(); return; }
        a.muted = false;
        a.volume = 1;
        a.preservesPitch = true;
        a.mozPreservesPitch = true;
        a.webkitPreservesPitch = true;
        a.playbackRate = safeRate;
        const doPlay = () => {
          if (settled || generation !== ticket) { finish(); return; }
          const p = a.play();
          if (p && typeof p.catch === "function") {
            p.catch(e => finish(Error(e?.name === "NotAllowedError" ? "not-allowed" : "audio-unavailable")));
          }
        };
        try {
          if (Math.abs(a.currentTime - offset) > 0.025) {
            a.onseeked = () => { a.onseeked = null; doPlay(); };
            a.currentTime = offset;
          } else {
            doPlay();
          }
        } catch {
          finish(Error("audio-unavailable"));
        }
      };

      a.onplaying = () => {
        if (settled || generation !== ticket) { finish(); return; }
        clearTimeout(activeTimer);
        if (!started) {
          started = true;
          audioUnlocked = true;
          onClipStart?.();
        }
        const remainingMs = Math.max(80, ((targetEnd - a.currentTime) / safeRate) * 1000 + 60);
        clearTimeout(endTimer);
        endTimer = setTimeout(() => finish(), remainingMs);
      };
      a.ontimeupdate = () => {
        if (settled || !started) return;
        if (a.currentTime >= targetEnd - 0.015) finish();
      };
      a.onended = () => finish();
      a.onerror = () => finish(Error("audio-unavailable"));

      activeTimer = setTimeout(() => finish(Error("audio-unavailable")), 5000);

      if (a.getAttribute("data-bank-url") === blobUrl && a.readyState >= 1) {
        startPlayback();
      } else {
        a.onloadedmetadata = () => { a.onloadedmetadata = null; startPlayback(); };
        a.setAttribute("data-bank-url", blobUrl);
        a.src = blobUrl;
        try { a.load(); } catch {}
      }
    });
  }

  async function play(parts, rate, onStart) {
    stop();
    const ticket = generation;
    const index = window.DMPapiVideoAudio || {};
    const clips = parts.map(text => index[text]);
    if (!clips.length || clips.some(clip => !clip)) throw Error("audio-missing");
    const uniqueBanks = [...new Set(clips.map(([b]) => b))];
    const loadedPairs = await Promise.all(uniqueBanks.map(async b => [b, await bank(b)]));
    const urlByBank = Object.fromEntries(loadedPairs);
    let announced = false;
    for (const [b, offset, duration] of clips) {
      if (generation !== ticket) return;
      await playSlice(urlByBank[b], offset, duration, rate, ticket, () => {
        if (!announced) { announced = true; onStart?.(); }
      });
    }
  }

  function stopRing() { clearInterval(ringTimer); ringTimer = null; }
  function ring(isOpen) {
    stopRing();
    unlock().then(() => {
      if (!isOpen() || !context) return;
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
      if (bankKey) void bank(bankKey).catch(() => {});
    }
  };
})();
