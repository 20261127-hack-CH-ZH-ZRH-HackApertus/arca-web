/* AudioWorkletGlobalScope supplies sampleRate, AudioWorkletProcessor and registerProcessor. */
const outputRate = 24_000;
const frameSize = 960;

// Integrate the area covered by each input sample on the 24 kHz output clock.
// Integer clocks carry the partial sample across render quanta without drift.
class ArcaCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.clearFrame();
    this.port.onmessage = ({ data: generation }) => {
      this.clearFrame();
      this.port.postMessage(generation);
    };
  }

  clearFrame() {
    this.frame = new Float32Array(frameSize);
    this.offset = 0;
    this.area = 0;
    this.width = 0;
  }

  process(inputs) {
    const mono = inputs[0]?.[0];
    if (!mono) return true;
    for (const sample of mono) {
      let remaining = outputRate;
      while (remaining > 0) {
        const width = Math.min(remaining, sampleRate - this.width);
        this.area += sample * width;
        this.width += width;
        remaining -= width;
        if (this.width === sampleRate) {
          this.frame[this.offset++] = this.area / sampleRate;
          this.width = 0;
          this.area = 0;
          if (this.offset === frameSize) {
            this.port.postMessage(this.frame, [this.frame.buffer]);
            this.frame = new Float32Array(frameSize);
            this.offset = 0;
          }
        }
      }
    }
    return true;
  }
}

registerProcessor("arca-capture", ArcaCaptureProcessor);
