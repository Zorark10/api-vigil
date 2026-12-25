import { useEffect, useRef } from 'react'

export function Dialog({ title, onClose, children, busy = false }) {
  const ref = useRef(null)
  const onCloseRef = useRef(onClose)
  const busyRef = useRef(busy)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    busyRef.current = busy
  }, [busy])

  useEffect(() => {
    const previous = document.activeElement
    const dialog = ref.current
    const onKey = (e) => {
      if (e.key === 'Tab') {
        const controls = dialog.querySelectorAll('input:enabled, select:enabled, button:enabled, a[href]')
        const first = controls[0]
        const last = controls[controls.length - 1]
        if (!first || !dialog.contains(document.activeElement) ||
            document.activeElement === (e.shiftKey ? first : last)) {
          e.preventDefault()
          const target = e.shiftKey ? last : first
          ;(target ?? dialog).focus()
        }
      }
      if (e.key === 'Escape' && !busyRef.current) onCloseRef.current()
    }
    document.body.classList.add('dialog-open')
    window.addEventListener('keydown', onKey)
    const first = dialog.querySelector('.form input:enabled, .form button:enabled') ?? dialog.querySelector('button:enabled')
    first?.focus()
    return () => {
      document.body.classList.remove('dialog-open')
      previous?.focus()
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className="dialog-backdrop" onMouseDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="dialog" ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog-head">
          <h2>{title}</h2>
          <button type="button" className="btn btn--ghost btn--small" onClick={onClose} disabled={busy} aria-label="Close">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
