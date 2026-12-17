import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import styles from './AnimatedHeight.module.css'

interface AnimatedHeightProps {
  children: ReactNode
}

export function AnimatedHeight({ children }: AnimatedHeightProps) {
  const innerRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState<number | null>(null)

  useLayoutEffect(() => {
    const inner = innerRef.current
    if (!inner || typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(() => {
      setHeight(inner.offsetHeight)
    })
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      className={styles.root}
      style={height === null ? undefined : { height }}
    >
      <div ref={innerRef} className={styles.inner}>
        {children}
      </div>
    </div>
  )
}
