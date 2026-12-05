'use client'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Compass,
  Hand,
  MapPin,
  Maximize,
  Minimize,
  Moon,
  MousePointer2,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { buildings, placeName, sections } from '../portfolio/places'
import type { GameHandle } from './engine/bridge'
import { Ambience } from './engine/audio'
import { Joystick } from './Joystick'

const PlaceDialog = dynamic(() => import('./PlaceDialog'))
function getSetting(key: string) {
  try {
    return localStorage.getItem('mohalla-' + key)
  } catch {
    return null
  }
}
function storeSetting(key: string, value: boolean) {
  try {
    localStorage.setItem('mohalla-' + key, String(value))
  } catch {}
}
export default function Village() {
  const host = useRef<HTMLDivElement>(null),
    frame = useRef<HTMLElement>(null),
    engine = useRef<GameHandle | null>(null),
    audio = useRef<Ambience | null>(null)
  const [ready, setReady] = useState(false),
    [progress, setProgress] = useState(0),
    [error, setError] = useState(false),
    [night, setNight] = useState(false)
  const [sound, setSound] = useState(false),
    [full, setFull] = useState(false),
    [notice, setNotice] = useState(''),
    [near, setNear] = useState(''),
    [opened, setOpened] = useState(''),
    [guide, setGuide] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const open = useCallback((id: string) => {
    engine.current?.pause(true)
    setGuide(false)
    setOpened(id)
  }, [])
  const close = () => {
    setOpened('')
    engine.current?.pause(false)
  }
  useEffect(() => {
    let active = true
    const saved = getSetting('night') === 'true'
    const start = async () => {
      try {
        const [mod] = await Promise.all([
          import('./engine/VillageScene'),
          document.fonts.load('8px "Press Start 2P"'),
        ])
        if (!active || !host.current) return
        setNight(saved)
        engine.current = mod.startVillage(
          host.current,
          {
            progress: setProgress,
            ready: () => setReady(true),
            nearby: setNear,
            open,
            error: () => setError(true),
          },
          saved,
        )
      } catch {
        if (active) setError(true)
      }
    }
    void start()
    const ambiance = new Ambience()
    audio.current = ambiance
    const fullscreen = () => setFull(Boolean(document.fullscreenElement))
    const visibility = () => {
      if (document.hidden) {
        ambiance.stop()
        setSound(false)
      }
    }
    document.addEventListener('fullscreenchange', fullscreen)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      active = false
      engine.current?.destroy()
      engine.current = null
      ambiance.stop()
      document.removeEventListener('fullscreenchange', fullscreen)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [attempt, open])
  async function toggleNight() {
    const next = !night
    setNight(next)
    storeSetting('night', next)
    engine.current?.night(next)
    if (sound)
      try {
        await audio.current?.play(next)
      } catch {
        setSound(false)
        setNotice('Audio is unavailable in this browser.')
      }
  }
  async function toggleSound() {
    if (sound) {
      audio.current?.stop()
      setSound(false)
      return
    }
    try {
      await audio.current?.play(night)
      setSound(true)
    } catch {
      setNotice('Audio is unavailable in this browser.')
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await frame.current?.requestFullscreen()
    } catch {
      setNotice('Fullscreen is unavailable in this browser.')
    }
  }
  function toggleGuide() {
    setGuide(!guide)
    engine.current?.pause(!guide)
  }
  function go(id: string) {
    setGuide(false)
    engine.current?.pause(false)
    engine.current?.visit(id)
  }
  return (
    <main ref={frame} className={'village-app' + (night ? ' night' : '')}>
      <a className="skip" href="/portfolio">
        Skip to Quick Portfolio
      </a>
      <header className="masthead">
        <div className="brand">
          <span className="avatar-box">
            <img src="/assets/village/visitor.png" alt="" />
          </span>
          <div>
            <h1>Pixel Mohalla</h1>
            <p>
              Bhargav Thakar <span>/</span> Front-End Developer
            </p>
          </div>
        </div>
        <nav aria-label="Village controls">
          <button
            className="icon-button"
            onClick={toggleSound}
            aria-label={sound ? 'Mute sound' : 'Enable sound'}
            title={sound ? 'Mute sound' : 'Enable sound'}
            aria-pressed={sound}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            className="icon-button"
            onClick={toggleNight}
            aria-label={night ? 'Switch to day' : 'Switch to night'}
            title={night ? 'Switch to day' : 'Switch to night'}
            aria-pressed={night}
          >
            {night ? <Moon /> : <Sun />}
          </button>
          <button
            className="icon-button full"
            onClick={fullscreen}
            aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
            title="Fullscreen"
          >
            {full ? <Minimize /> : <Maximize />}
          </button>
          <Link className="quick-link" prefetch={false} href="/portfolio">
            <BookOpen size={17} />
            <span>Quick Portfolio</span>
            <ArrowUpRight size={15} />
          </Link>
        </nav>
      </header>
      <div className="village-map" aria-label="Interactive village">
        <div
          ref={host}
          className="engine"
          role="application"
          tabIndex={0}
          aria-label="Explore Pixel Mohalla"
          aria-describedby="movement-help"
        />
        <div className="map-stamp">
          <MapPin size={15} /> Rajkot, Gujarat
        </div>
        <button
          className="guide-toggle"
          aria-expanded={guide}
          aria-controls="guide"
          onClick={toggleGuide}
          disabled={!ready}
        >
          <Compass size={16} /> Village guide <ChevronDown size={14} />
        </button>
        {guide && (
          <div
            id="guide"
            className="guide"
            onKeyDown={(e) => {
              if (e.key === 'Escape') toggleGuide()
            }}
          >
            <b>Walk to a place</b>
            {sections.map((id) => (
              <button key={id} onClick={() => go(id)}>
                {buildings[id][0]}
                <small>{buildings[id][1]}</small>
              </button>
            ))}
            <button onClick={() => go('chai')}>Chai Pe Charcha Chowk</button>
            <button className="mobile-full" onClick={fullscreen}>
              {full ? 'Exit fullscreen' : 'Enter fullscreen'}
            </button>
          </div>
        )}
        {(!ready || error) && (
          <div className="load-panel" role="status">
            {error ? (
              <>
                <h2>The village couldn’t load</h2>
                <button
                  onClick={() => {
                    setError(false)
                    setReady(false)
                    setProgress(0)
                    setAttempt((n) => n + 1)
                  }}
                >
                  Try again
                </button>
                <Link href="/portfolio">Open Quick Portfolio</Link>
              </>
            ) : (
              <>
                <img src="/assets/village/visitor.png" width="36" height="36" alt="" />
                <h2>Opening the village</h2>
                <progress max={1} value={progress} />
                <small>{Math.round(progress * 100)}%</small>
              </>
            )}
          </div>
        )}
        {ready && (
          <>
            <Joystick engine={engine} />
            {near && !guide && (
              <button className="near-action" onClick={() => engine.current?.interact()}>
                <kbd>E</kbd>
                <Hand size={16} />
                {placeName(near)}
              </button>
            )}
          </>
        )}
        {notice && (
          <div role="status" className="notice">
            {notice}
            <button onClick={() => setNotice('')} aria-label="Dismiss message">
              <X size={14} />
            </button>
          </div>
        )}
      </div>
      <footer className="field-notes">
        <div className="tagline">
          <span aria-hidden="true">✦</span> A little village. A developer&apos;s world.
        </div>
        <div id="movement-help">
          <span className="keys">
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> or arrows to move
          </span>
          <span className="desktop-help">
            <MousePointer2 size={14} /> Click to walk
          </span>
          <span className="mobile-help">Drag to walk · Tap a place</span>
          <span className="keys">
            <kbd>E</kbd> Interact
          </span>
        </div>
      </footer>
      {opened && <PlaceDialog key={opened} id={opened} close={close} />}
      <noscript>
        <a href="/portfolio">Explore Bhargav’s portfolio in HTML</a>
      </noscript>
    </main>
  )
}
