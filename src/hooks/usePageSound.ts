import { useCallback, useEffect, useRef } from 'react';
import { useBookStore } from '../store/useBookStore';

export type SoundKind = 'flip' | 'cover' | 'prop' | 'lift';

export function usePageSound() {
  const enabled = useBookStore((s) => s.soundEnabled);
  const toggleStore = useBookStore((s) => s.toggleSound);
  const ctxRef = useRef<AudioContext | null>(null);

  const ensureContext = useCallback((): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const play = useCallback(
    (kind: SoundKind = 'flip', rapid = false) => {
      if (!useBookStore.getState().soundEnabled) return;
      const ctx = ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime;

      if (kind === 'prop') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(240, now + 0.065);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.07, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.072);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
        return;
      }

      if (kind === 'lift') {
        // Warm soft hardcover lift + rising air swoosh
        const osc = ctx.createOscillator();
        const oscGain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(76, now);
        osc.frequency.exponentialRampToValueAtTime(142, now + 0.16);
        osc.frequency.exponentialRampToValueAtTime(92, now + 0.34);

        oscGain.gain.setValueAtTime(0.001, now);
        oscGain.gain.linearRampToValueAtTime(0.08, now + 0.04);
        oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);

        osc.connect(oscGain);
        oscGain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.38);

        const duration = 0.36;
        const sampleCount = Math.floor(ctx.sampleRate * duration);
        const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          const env = Math.sin((i / sampleCount) * Math.PI);
          data[i] = (Math.random() * 2 - 1) * env * 0.25;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(420, now);
        filter.frequency.exponentialRampToValueAtTime(1280, now + duration * 0.55);
        filter.frequency.exponentialRampToValueAtTime(520, now + duration);
        filter.Q.value = 0.9;

        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.001, now);
        nGain.gain.linearRampToValueAtTime(0.11, now + 0.08);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        noise.connect(filter);
        filter.connect(nGain);
        nGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + duration);
        return;
      }

      if (kind === 'cover') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(116, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.14);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.18);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
        return;
      }

      // Filtered white-noise envelope for crisp tactile paper-turn rustle
      const duration = rapid ? 0.18 : 0.28;
      const sampleCount = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = buffer.getChannelData(0);

      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < sampleCount; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        const env = Math.sin((i / sampleCount) * Math.PI);
        data[i] = (b0 + b1 + b2 + white * 0.12) * env * 0.55;
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(1450, now);
      bandpass.frequency.exponentialRampToValueAtTime(2600, now + duration * 0.42);
      bandpass.frequency.exponentialRampToValueAtTime(980, now + duration);
      bandpass.Q.value = 1.1;

      const gain = ctx.createGain();
      const peakGain = rapid ? 0.14 : 0.22;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      source.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(ctx.destination);
      source.start(now);
      source.stop(now + duration);
    },
    [ensureContext]
  );

  const toggle = useCallback(() => {
    const nextEnabled = !useBookStore.getState().soundEnabled;
    if (nextEnabled) {
      ensureContext();
    }
    toggleStore();
  }, [ensureContext, toggleStore]);

  useEffect(() => {
    return () => {
      if (ctxRef.current) {
        void ctxRef.current.close();
        ctxRef.current = null;
      }
    };
  }, []);

  return { enabled, toggle, play };
}
