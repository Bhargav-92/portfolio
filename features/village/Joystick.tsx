'use client'
import { useRef } from 'react'
import type { GameHandle } from './engine/bridge'
export function Joystick({ engine }: { engine: React.RefObject<GameHandle | null> }) {
  const knob = useRef<HTMLSpanElement>(null)
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
    const b = e.currentTarget.getBoundingClientRect(),
      x = e.clientX - b.left - b.width / 2,
      y = e.clientY - b.top - b.height / 2
    const m = Math.max(20, Math.hypot(x, y)),
      dx = x / m,
      dy = y / m
    if (knob.current)
      knob.current.style.transform = 'translate(' + dx * 15 + 'px,' + dy * 15 + 'px)'
    engine.current?.stick(dx, dy)
  }
  const reset = () => {
    if (knob.current) knob.current.style.transform = ''
    engine.current?.stick(0, 0)
  }
  return (
    <div
      className="joystick"
      role="group"
      aria-label="Movement joystick"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        move(e)
      }}
      onPointerMove={move}
      onLostPointerCapture={reset}
      onPointerCancel={reset}
      onPointerUp={reset}
    >
      <span ref={knob} />
    </div>
  )
}
