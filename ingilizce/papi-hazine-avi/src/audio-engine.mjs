/**
 * Papi Hazine Avı — Web Audio SFX, Tropical Adventure BGM & EN/TR Voice Engine
 * - Integrates with Diji-Medu shared-voice.js (host or local) with crisp Web Speech API fallback.
 * - Clear, mobile-speaker-friendly footsteps, jump, wing flap, collect, and mission-complete SFX.
 * - Independent Music and SFX/Voice toggles.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.musicEnabled = true;
    this.sfxEnabled = true;
    this.musicTimer = null;
    this.noteIdx = 0;
    this.stepParity = 0;
    this.unlocked = false;
  }

  unlock() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked && this.ctx) {
        // iOS Safari / WebView hardware audio unlocker (1-sample silent buffer)
        const silent = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
        const src = this.ctx.createBufferSource();
        src.buffer = silent;
        src.connect(this.ctx.destination);
        src.start(0);
      }
      this.unlocked = true;
      if (this.musicEnabled && !this.musicTimer) this._startMusicLoop();
    } catch (_) {}
  }

  setMusicEnabled(enabled) {
    this.musicEnabled = !!enabled;
    if (!this.musicEnabled) {
      if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
    } else if (this.unlocked && !this.musicTimer) {
      this._startMusicLoop();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = !!enabled;
  }

  _tone(freq, dur, type = 'sine', vol = 0.16, delay = 0, slideTo = null) {
    if (!this.sfxEnabled || !this.ctx) return;
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  _noise(dur, vol = 0.12, filterFreq = 1100) {
    if (!this.sfxEnabled || !this.ctx) return;
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.4);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = filterFreq;
    filt.Q.value = 1.2;
    const gain = this.ctx.createGain();
    gain.gain.value = vol;
    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  playFootstep(surface = 'grass') {
    this.stepParity = 1 - this.stepParity;
    const pitchShift = this.stepParity ? 1.09 : 0.94;
    if (surface === 'wood') {
      this._tone(195 * pitchShift, 0.06, 'triangle', 0.18, 0, 95);
      this._noise(0.045, 0.14, 900);
    } else if (surface === 'sand') {
      this._tone(135 * pitchShift, 0.055, 'sine', 0.14, 0, 72);
      this._noise(0.07, 0.16, 1350);
    } else {
      this._tone(155 * pitchShift, 0.055, 'triangle', 0.16, 0, 78);
      this._noise(0.06, 0.13, 820);
    }
  }

  playLand() {
    this._tone(140, 0.08, 'triangle', 0.18, 0, 62);
    this._noise(0.07, 0.14, 650);
  }

  playSplash() {
    this._noise(0.18, 0.16, 1650);
    this._tone(220, 0.12, 'sine', 0.10, 0, 420);
  }

  playJump() {
    this._tone(240, 0.16, 'triangle', 0.22, 0, 620);
    this._tone(420, 0.11, 'sine', 0.13, 0.04, 780);
  }

  playFlap() {
    this._noise(0.12, 0.16, 620);
    this._tone(320, 0.11, 'sine', 0.14, 0, 540);
  }

  playCollect() {
    this._tone(587.33, 0.12, 'triangle', 0.20, 0);
    this._tone(880.0, 0.16, 'triangle', 0.20, 0.065);
    this._tone(1174.66, 0.24, 'sine', 0.18, 0.13);
  }

  playMissionComplete() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => this._tone(n, 0.24, 'triangle', 0.20, i * 0.075));
  }

  playDoorOpen() {
    this._tone(185, 0.24, 'sawtooth', 0.09, 0, 260);
    this._tone(523.25, 0.16, 'triangle', 0.18, 0.16);
    this._tone(659.25, 0.24, 'triangle', 0.18, 0.26);
  }

  playChestFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this._tone(n, 0.36, 'triangle', 0.20, i * 0.09));
  }

  playWrong() {
    this._tone(310, 0.14, 'sine', 0.16, 0, 220);
    this._tone(215, 0.18, 'sine', 0.15, 0.11, 175);
  }

  playBirdChirp() {
    this._tone(1650, 0.07, 'sine', 0.04, 0, 2300);
    this._tone(2100, 0.08, 'sine', 0.035, 0.09, 1700);
  }

  _startMusicLoop() {
    // Warm tropical marimba island melody (pentatonic C major + gentle bass pulse)
    const melody = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33,
                    523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 0];
    const bass   = [130.81, 0, 0, 0, 174.61, 0, 0, 0, 196.0, 0, 0, 0, 130.81, 0, 0, 0];
    this.musicTimer = setInterval(() => {
      if (!this.musicEnabled || !this.ctx) return;
      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
        return;
      }
      const step = this.noteIdx % melody.length;
      const freq = melody[step];
      const bFreq = bass[step];
      this.noteIdx++;
      const now = this.ctx.currentTime;
      if (freq > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.068, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);
      }
      if (bFreq > 0) {
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(0.055, now + 0.025);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        bOsc.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.58);
      }
      if (this.noteIdx % 24 === 0 && this.sfxEnabled) this.playBirdChirp();
    }, 440);
  }

  _getSharedVoice() {
    try {
      if (window.dmSharedVoice && typeof window.dmSharedVoice.play === 'function') return window.dmSharedVoice;
      if (window.parent && window.parent !== window && window.parent.dmSharedVoice && typeof window.parent.dmSharedVoice.play === 'function') {
        return window.parent.dmSharedVoice;
      }
    } catch (_) {}
    return null;
  }

  _speak(text, lang, rate = 0.94) {
    if (!this.sfxEnabled || !text) return;
    try {
      const sv = this._getSharedVoice();
      if (this.voiceLine) sv?.cancel(this.voiceLine);
      if (window.speechSynthesis?.speaking || window.speechSynthesis?.pending) window.speechSynthesis.cancel();
      const line = { text, lang, rate, volume: 1 };
      this.voiceLine = line;
      const device = () => {
        if (this.voiceLine !== line || !this.sfxEnabled || !window.speechSynthesis) return;
        try {
          const synth = window.speechSynthesis;
          const utt = new SpeechSynthesisUtterance(text);
          utt.lang = lang;
          utt.rate = rate;
          utt.pitch = 1.04;
          const prefix = lang.slice(0, 2).toLowerCase();
          const voices = (synth.getVoices?.() || []).filter(v => v.lang.toLowerCase().startsWith(prefix));
          const voice = voices.find(v => v.localService) || voices[0];
          if (voice) utt.voice = voice;
          synth.speak(utt);
        } catch (_) {}
      };
      line.onerror = device;
      if (!sv?.play(line)) device();
    } catch (_) {}
  }

  /** Speak English mission instruction or item word */
  speakEnglish(text) {
    this._speak(text, 'en-US', 0.92);
  }

  /** Speak Turkish hint explanation when tapping the lightbulb 💡 */
  speakTurkish(text) {
    this._speak(text, 'tr-TR', 0.98);
  }

  dispose() {
    if (this.musicTimer) clearInterval(this.musicTimer);
    if (this.voiceLine) this._getSharedVoice()?.cancel(this.voiceLine);
    this.voiceLine = null;
    try { window.speechSynthesis?.cancel(); } catch (_) {}
    try { this.ctx?.close(); } catch (_) {}
  }
}
