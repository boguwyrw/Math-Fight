'use strict';

class SoundEffects {
    enabled = true;
    context = null;
    output = null;

    toggle() {
        this.enabled = !this.enabled;
        if (this.output) this.output.gain.value = this.enabled ? 0.6 : 0;
        if (this.enabled) this.play([[520, 'triangle', 0.1]]);
    }

    play(notes) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!this.enabled || !Audio) return;

        try {
            if (!this.context) {
                this.context = new Audio();
                this.output = this.context.createGain();
                this.output.gain.value = 0.6;
                this.output.connect(this.context.destination);
            }
            const context = this.context;
            if (context.state === 'suspended') context.resume().catch(() => {});
            const start = context.currentTime;

            for (const [frequency, type, duration, offset = 0, slide = frequency] of notes) {
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                const from = start + offset;
                const to = from + duration;
                oscillator.type = type;
                oscillator.frequency.setValueAtTime(frequency, from);
                oscillator.frequency.exponentialRampToValueAtTime(slide, to);
                gain.gain.setValueAtTime(0.22, from);
                gain.gain.exponentialRampToValueAtTime(0.001, to);
                oscillator.connect(gain);
                gain.connect(this.output);
                oscillator.addEventListener('ended', () => {
                    oscillator.disconnect();
                    gain.disconnect();
                }, { once: true });
                oscillator.start(from);
                oscillator.stop(to);
            }
        } catch {
            // Gra działa także wtedy, gdy przeglądarka blokuje dźwięk.
        }
    }
}