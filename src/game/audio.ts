import type { CharacterId } from './types';

class SynthAudio {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    try {
      this.ensureCtx();
    } catch {
      // ignore audio unlock errors
    }
  }

  public playJump(charId: CharacterId, isDouble = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchMult = isDouble ? 1.24 : 1.0;

    if (charId === 'duck') {
      this.playQuack(ctx, now, pitchMult);
      return;
    }
    if (charId === 'chicken' || charId === 'white_chicken') {
      this.playChickenScream(ctx, now, isDouble ? 0.26 : 0.19, (charId === 'white_chicken' ? 1.18 : 1.05) * pitchMult);
      return;
    }
    if (charId === 'supercar_chicken') {
      this.playChickenScream(ctx, now, isDouble ? 0.22 : 0.16, 1.32 * pitchMult);
      return;
    }
    if (charId === 'poop' && isDouble) {
      this.playFunnyToot(ctx, now);
      return;
    }

    // Classic playful "boing" jump
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = charId === 'blob' ? 'sine' : 'triangle';
    const base = (charId === 'uncle' ? 165 : charId === 'potato' ? 210 : 250) * pitchMult;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.55, now + 0.13);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, now + 0.2);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  private playQuack(ctx: AudioContext, now: number, pitchMult: number): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(255 * pitchMult, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(310 * pitchMult, now + 0.15);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980 * pitchMult, now);
    filter.Q.value = 3.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  private playChickenScream(ctx: AudioContext, now: number, dur: number, pitchMult: number): void {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(980 * pitchMult, now + dur * 0.4);
    osc.frequency.exponentialRampToValueAtTime(520 * pitchMult, now + dur);

    lfo.frequency.value = 28;
    lfoGain.gain.value = 48;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1450;
    filter.Q.value = 2.1;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + dur + 0.02);
    osc.stop(now + dur + 0.02);
  }

  private playFunnyToot(ctx: AudioContext, now: number): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.16);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLand(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playCoinInflate(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Happy coin chime followed by ominous rising balloon stretch
    const chime = ctx.createOscillator();
    const cg = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(880, now);
    chime.frequency.setValueAtTime(1320, now + 0.06);
    cg.gain.setValueAtTime(0.16, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    chime.connect(cg);
    cg.connect(ctx.destination);
    chime.start(now);
    chime.stop(now + 0.26);

    const swell = ctx.createOscillator();
    const sg = ctx.createGain();
    swell.type = 'triangle';
    swell.frequency.setValueAtTime(180, now + 0.05);
    swell.frequency.exponentialRampToValueAtTime(820, now + 0.68);
    sg.gain.setValueAtTime(0.001, now + 0.05);
    sg.gain.linearRampToValueAtTime(0.18, now + 0.45);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    swell.connect(sg);
    sg.connect(ctx.destination);
    swell.start(now + 0.05);
    swell.stop(now + 0.74);
  }

  public playTrapSnap(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playDeath(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. White noise explosion burst
    const bufSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);

    // 2. Comic falling slide scream
    const scream = ctx.createOscillator();
    const sGain = ctx.createGain();
    scream.type = 'sawtooth';
    scream.frequency.setValueAtTime(760, now);
    scream.frequency.exponentialRampToValueAtTime(150, now + 0.34);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1800;
    sGain.gain.setValueAtTime(0.16, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    scream.connect(filter);
    filter.connect(sGain);
    sGain.connect(ctx.destination);
    scream.start(now);
    scream.stop(now + 0.37);

    // 3. Mocking "Ha-ha-ha!" troll laugh
    const laughOffsets = [0.22, 0.34, 0.46];
    const laughFreqs = [520, 440, 360];
    laughOffsets.forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      const f = laughFreqs[i];
      osc.frequency.setValueAtTime(f, now + off);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + off + 0.09);
      const lp = ctx.createBiquadFilter();
      lp.type = 'bandpass';
      lp.frequency.value = f * 2.1;
      lp.Q.value = 2.4;
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.11, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.1);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.11);
    });
  }

  public playVictory(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.09;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playCoin(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [987.77, 1318.51];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playGravityFlip(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playChomp(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playFart(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    lfo.frequency.setValueAtTime(22, now);
    lfo.frequency.linearRampToValueAtTime(11, now + 0.42);
    lfoG.gain.value = 34;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);

    lp.type = 'lowpass';
    lp.frequency.value = 360;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.26, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.45);
    osc.stop(now + 0.45);
  }

  public playBananaSlip(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.37);
  }

  public playHonk(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [340, 398].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.22);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 2;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    });
  }

  public playFlush(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufSize = Math.floor(ctx.sampleRate * 0.75);
    const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.72);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    noise.start(now);
  }

  public playBark(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.16].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(260, now + off);
      osc.frequency.exponentialRampToValueAtTime(480, now + off + 0.04);
      osc.frequency.exponentialRampToValueAtTime(180, now + off + 0.11);
      g.gain.setValueAtTime(0.001, now + off);
      g.gain.linearRampToValueAtTime(0.2, now + off + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.12);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.13);
    });
  }

  public playPowerCut(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.35);
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  public playFlick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playBonk(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.16);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playLaugh(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.11, 0.22].forEach((off, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      const f = 540 - i * 65;
      osc.frequency.setValueAtTime(f, now + off);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + off + 0.08);
      g.gain.setValueAtTime(0.08, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.09);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.1);
    });
  }

  public playSiren(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.linearRampToValueAtTime(980, now + 0.14);
    osc.frequency.linearRampToValueAtTime(620, now + 0.28);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playSlipperWhoosh(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.18);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playPianoCrash(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [130.8, 138.6, 196.0, 277.2, 392.0].forEach((freq) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + 0.45);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.52);
    });
  }

  public playAlarmBell(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.07, 0.14].forEach((off) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(1320, now + off);
      g.gain.setValueAtTime(0.09, now + off);
      g.gain.exponentialRampToValueAtTime(0.001, now + off + 0.06);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + off);
      osc.stop(now + off + 0.065);
    });
  }

  public playErrorBeep(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(185, now);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playUfoBeam(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.25);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playLavaSizzle(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSlotTick(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(860 + Math.random() * 240, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** Tiếng rặn "ư ư" thuần khiết cho Người Khổng Lồ Tấu Hài (không ghép âm khác). */
  public playStrainGrunt(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const formant = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(142, now);
    osc.frequency.linearRampToValueAtTime(168, now + 0.24);
    osc.frequency.linearRampToValueAtTime(132, now + 0.56);

    lfo.type = 'sine';
    lfo.frequency.value = 18;
    lfoGain.gain.value = 11;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(390, now);
    formant.frequency.linearRampToValueAtTime(510, now + 0.25);
    formant.frequency.linearRampToValueAtTime(340, now + 0.56);
    formant.Q.value = 4.2;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.06);
    gain.gain.setValueAtTime(0.18, now + 0.42);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    osc.connect(formant);
    formant.connect(gain);
    gain.connect(ctx.destination);

    lfo.start(now);
    osc.start(now);
    lfo.stop(now + 0.6);
    osc.stop(now + 0.6);
  }

  /** Tiếng "bủm" trầm hoạt hình vui nhộn thuần khiết (không ghép âm khác). */
  public playDeepBoomFart(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const buzz = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    sub.type = 'sine';
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.44);

    buzz.type = 'sawtooth';
    buzz.frequency.setValueAtTime(92, now);
    buzz.frequency.exponentialRampToValueAtTime(48, now + 0.42);

    lfo.frequency.setValueAtTime(24, now);
    lfo.frequency.linearRampToValueAtTime(12, now + 0.42);
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain);
    lfoGain.connect(buzz.frequency);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 0.44);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    sub.connect(gain);
    buzz.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);

    lfo.start(now);
    sub.start(now);
    buzz.start(now);
    lfo.stop(now + 0.48);
    sub.stop(now + 0.48);
    buzz.stop(now + 0.48);
  }

  /** Tiếng còi méo slapstick thuần khiết khi trúng sóng/trượt/choáng (không ghép âm khác). */
  public playWarpedHorn(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const bp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(440, now);
    osc1.frequency.exponentialRampToValueAtTime(260, now + 0.22);
    osc1.frequency.exponentialRampToValueAtTime(195, now + 0.42);

    osc2.frequency.setValueAtTime(468, now);
    osc2.frequency.exponentialRampToValueAtTime(235, now + 0.22);
    osc2.frequency.exponentialRampToValueAtTime(182, now + 0.42);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(480, now + 0.42);
    bp.Q.value = 1.9;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    osc1.connect(bp);
    osc2.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.46);
    osc2.stop(now + 0.46);
  }
}

export const audio = new SynthAudio();
