/**
 * Motafawweq Gemini Live PCM16 16kHz Audio Capture Worklet
 * Runs off the main thread for zero-glitch real-time voice streaming.
 */
class Pcm16CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._targetRate = 16000;
    this._chunkSamples = 1600; // 100ms chunks at 16kHz
    this._outBuffer = new Int16Array(this._chunkSamples);
    this._outIndex = 0;
    this._srcPos = 0;
    this._sumSq = 0;
    this._rmsCount = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || !input[0] || input[0].length === 0) {
      return true;
    }

    const channel = input[0];
    const ratio = sampleRate / this._targetRate;

    while (this._srcPos < channel.length) {
      const idx = Math.floor(this._srcPos);
      const frac = this._srcPos - idx;
      const s0 = channel[idx] || 0;
      const s1 = idx + 1 < channel.length ? channel[idx + 1] : s0;
      const sample = s0 + (s1 - s0) * frac;

      this._sumSq += sample * sample;
      this._rmsCount += 1;

      const clamped = sample < -1 ? -1 : sample > 1 ? 1 : sample;
      this._outBuffer[this._outIndex] = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
      this._outIndex += 1;

      if (this._outIndex >= this._chunkSamples) {
        const rms = this._rmsCount > 0 ? Math.sqrt(this._sumSq / this._rmsCount) : 0;
        const level = Math.min(1, rms * 5.2);
        const copy = this._outBuffer.slice(0);
        this.port.postMessage({ pcm: copy.buffer, level }, [copy.buffer]);
        this._outIndex = 0;
        this._sumSq = 0;
        this._rmsCount = 0;
      }

      this._srcPos += ratio;
    }

    this._srcPos -= channel.length;
    return true;
  }
}

registerProcessor('pcm16-capture-processor', Pcm16CaptureProcessor);
