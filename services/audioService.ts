
/**
 * Synthesizes a bright, cheerful 3-note ascending chime using the Web Audio API.
 * Designed to sound like a digital school bell or accomplishment sound.
 */
export const playSuccessSound = () => {
  try {
    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const now = audioCtx.currentTime;

    const playNote = (freq: number, start: number, duration: number, volume: number = 0.1) => {
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      // Triangle wave gives a pleasant, slightly softer percussive sound
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(freq, start);

      // Simple ADSR envelope
      gainNode.gain.setValueAtTime(0, start);
      gainNode.gain.linearRampToValueAtTime(volume, start + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, start + duration);

      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      oscillator.start(start);
      oscillator.stop(start + duration);
    };

    // Ascending C Major triad (C5, E5, G5)
    playNote(523.25, now, 0.4);       // C5
    playNote(659.25, now + 0.1, 0.4); // E5
    playNote(783.99, now + 0.2, 0.6); // G5
    
    // Auto-close context after sounds finish to save resources
    setTimeout(() => {
      if (audioCtx.state !== 'closed') audioCtx.close();
    }, 1000);
  } catch (e) {
    console.warn("Audio synthesis failed. User might need to interact with the page first.", e);
  }
};
