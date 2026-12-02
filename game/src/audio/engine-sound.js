// Engine and skid sound from oscillators only — no audio files, and the
// context starts on the first user gesture so nothing autoplays.

export function createEngineSound() {
  let ctx = null, osc = null, gain = null, skidGain = null;
  return {
    start() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 70;
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
        gain = ctx.createGain(); gain.gain.value = 0.0;
        osc.connect(filter).connect(gain).connect(ctx.destination);
        osc.start();
        const noise = ctx.createBufferSource();
        const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buf; noise.loop = true;
        const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1400;
        skidGain = ctx.createGain(); skidGain.gain.value = 0;
        noise.connect(band).connect(skidGain).connect(ctx.destination);
        noise.start();
      } catch { ctx = null; }
    },
    update(speedKmh, drifting, racing) {
      if (!ctx || !osc) return;
      const t = ctx.currentTime;
      osc.frequency.setTargetAtTime(65 + speedKmh * 1.15, t, 0.06);
      gain.gain.setTargetAtTime(racing ? 0.035 + Math.min(0.05, speedKmh / 4000) : 0.012, t, 0.1);
      skidGain.gain.setTargetAtTime(drifting ? 0.05 : 0, t, 0.05);
    },
    beep(final) {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = final ? 880 : 440;
      g.gain.setValueAtTime(0.06, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (final ? 0.5 : 0.18));
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.55);
    },
  };
}
