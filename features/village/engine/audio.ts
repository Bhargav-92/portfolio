// Short synthesized birds and a low two-note tanpura-like drone. No audio downloads.
export class Ambience {
  private context?: AudioContext
  private timer?: ReturnType<typeof setInterval>
  async play(night: boolean) {
    this.stop()
    const ctx = new AudioContext()
    this.context = ctx
    try {
      await ctx.resume()
    } catch (error) {
      this.stop()
      throw error
    }
    if (this.context !== ctx) return
    const note = (frequency: number, length: number, volume: number, bend: number) => {
      if (ctx.state !== 'running') return
      const now = ctx.currentTime,
        osc = ctx.createOscillator(),
        gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(frequency, now)
      osc.frequency.exponentialRampToValueAtTime(bend, now + length)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(volume, now + Math.min(0.08, length / 3))
      gain.gain.exponentialRampToValueAtTime(0.0001, now + length)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(now + length + 0.02)
      osc.onended = () => {
        osc.disconnect()
        gain.disconnect()
      }
    }
    const phrase = () => {
      note(146.83, 2.2, 0.027, 146.83)
      note(220, 1.8, 0.012, 220)
      if (!night) note(1640 + Math.random() * 400, 0.23, 0.016, 2460)
    }
    phrase()
    this.timer = setInterval(phrase, night ? 3900 : 3100)
  }
  stop() {
    clearInterval(this.timer)
    const ctx = this.context
    this.context = undefined
    if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
  }
}
