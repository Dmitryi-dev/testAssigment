import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ClaimFilter } from '@/entities/claim'
import { glass } from '@/shared/styles'
import { filterLabel } from '../lib/filterLabel'
import { FILTERS, filterTabId } from '../lib/filters'
import styles from './FilterTabs.module.css'

interface FilterTabsProps {
  value: ClaimFilter
  onChange: (filter: ClaimFilter) => void
  panelId: string
}

interface ThumbRect {
  x: number
  width: number
}

export function FilterTabs({ value, onChange, panelId }: FilterTabsProps) {
  const tabRefs = useRef(new Map<ClaimFilter, HTMLButtonElement>())
  const [thumb, setThumb] = useState<ThumbRect | null>(null)
  // Счётчик переключений: перезапускает анимацию «капли»; 0 — без анимации на первом рендере.
  const [moveId, setMoveId] = useState(0)
  const [prevValue, setPrevValue] = useState(value)

  if (prevValue !== value) {
    setPrevValue(value)
    setMoveId((id) => id + 1)
  }

  const setTabRef = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map((filter) => [
          filter,
          (node: HTMLButtonElement | null) => {
            if (node) {
              tabRefs.current.set(filter, node)
            } else {
              tabRefs.current.delete(filter)
            }
          },
        ]),
      ) as Record<ClaimFilter, (node: HTMLButtonElement | null) => void>,
    [],
  )

  useLayoutEffect(() => {
    const measure = () => {
      const tab = tabRefs.current.get(value)
      if (!tab) {
        return
      }
      const next = { x: tab.offsetLeft, width: tab.offsetWidth }
      setThumb((prev) =>
        prev && prev.x === next.x && prev.width === next.width ? prev : next,
      )
    }

    measure()

    if (typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(measure)
    tabRefs.current.forEach((tab) => observer.observe(tab))
    return () => observer.disconnect()
  }, [value])

  const activate = (next: ClaimFilter) => {
    onChange(next)
    tabRefs.current.get(next)?.focus()
  }

  return (
    <div
      className={`${styles.root} ${glass.surface}`}
      role="tablist"
      aria-label="Фильтр обращений"
    >
      {thumb ? (
        <span
          className={
            moveId > 0
              ? `${styles.thumb} ${styles.thumbAnimated}`
              : styles.thumb
          }
          aria-hidden="true"
          style={{
            transform: `translateX(${thumb.x}px)`,
            width: thumb.width,
          }}
        >
          <span key={moveId} className={styles.blob} />
        </span>
      ) : null}

      {FILTERS.map((filter, index) => {
        const selected = filter === value
        return (
          <button
            key={filter}
            ref={setTabRef[filter]}
            type="button"
            role="tab"
            id={filterTabId(filter)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            className={
              selected ? `${styles.tab} ${styles.active}` : styles.tab
            }
            onClick={() => onChange(filter)}
            onKeyDown={(event) => {
              let next: ClaimFilter | null = null

              switch (event.key) {
                case 'ArrowRight':
                  next = FILTERS[(index + 1) % FILTERS.length]
                  break
                case 'ArrowLeft':
                  next = FILTERS[(index - 1 + FILTERS.length) % FILTERS.length]
                  break
                case 'Home':
                  next = FILTERS[0]
                  break
                case 'End':
                  next = FILTERS[FILTERS.length - 1]
                  break
              }

              if (next) {
                event.preventDefault()
                activate(next)
              }
            }}
          >
            {filterLabel(filter)}
          </button>
        )
      })}
    </div>
  )
}
