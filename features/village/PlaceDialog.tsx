'use client'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, ArrowUpRight, X } from 'lucide-react'
import { buildings, conversations, type Section } from '../portfolio/places'
import { Content } from '../portfolio/Content'
export default function PlaceDialog({ id, close }: { id: string; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [line, setLine] = useState(0)
  useEffect(() => {
    const el = ref.current,
      previous = document.activeElement as HTMLElement | null
    if (!el) return
    el.showModal()
    return () => {
      el.close()
      if (previous?.isConnected) previous.focus({ preventScroll: true })
    }
  }, [])
  const building = buildings[id as Section],
    npc = conversations[id]
  return (
    <dialog
      className={'place-dialog ' + (!building ? 'conversation' : '')}
      ref={ref}
      aria-labelledby="place-title"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const b = ref.current.getBoundingClientRect()
          if (
            e.clientX < b.left ||
            e.clientX > b.right ||
            e.clientY < b.top ||
            e.clientY > b.bottom
          )
            close()
        }
      }}
    >
      <header className="dialog-head">
        <div>
          <span>{building ? building[1] : npc.role}</span>
          <h2 id="place-title">{building ? building[0] : npc.name}</h2>
        </div>
        <button className="icon-button" aria-label="Close dialogue" onClick={close} autoFocus>
          <X />
        </button>
      </header>
      <div className="dialog-body">
        {building ? (
          <Content section={id as Section} />
        ) : (
          <>
            <img
              className="portrait"
              src={'/assets/village/portraits/' + (id === 'chai' ? 'chaiwala' : id) + '.png'}
              alt=""
            />
            <blockquote>{npc.lines[line]}</blockquote>
            {npc.link && (
              <a className="primary" href={npc.link} target="_blank" rel="noopener noreferrer">
                {npc.action}
                <ArrowUpRight size={16} />
              </a>
            )}
            {line < npc.lines.length - 1 && (
              <button className="primary" onClick={() => setLine((n) => n + 1)}>
                Continue <ArrowRight size={16} />
              </button>
            )}
            {!npc.link && line === npc.lines.length - 1 && (
              <button className="primary" onClick={close}>
                Back to the village
              </button>
            )}
          </>
        )}
      </div>
    </dialog>
  )
}
