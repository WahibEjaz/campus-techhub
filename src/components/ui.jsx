import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { GraduationCap, X } from '@phosphor-icons/react'
import { explain } from '../data/firebase'
import { initials, STATUS } from '../lib/format'

export const Brand = ({ to = '/' }) => (
  <Link className="brand" to={to}><span><GraduationCap size={24} weight="duotone" aria-hidden="true" /></span>Campus TechHub</Link>
)

export function Button({ look = 'main', to, href, wide, className = '', ...rest }) {
  const classes = `btn ${look} ${wide ? 'wide' : ''} ${className}`
  if (to) return <Link className={classes} to={to} {...rest} />
  if (href) return <a className={classes} href={href} {...rest} />
  return <button type="button" className={classes} {...rest} />
}

export function Field({ label, hint, error, as: Tag = 'input', children, ...rest }) {
  const id = useId()
  const about = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Tag id={id} aria-describedby={about} aria-invalid={error ? true : undefined} {...rest}>{children}</Tag>
      {hint && <span className="hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="bad" id={`${id}-error`}>{error}</span>}
    </div>
  )
}

export const Choices = ({ legend, name, value, onChange, options }) => (
  <fieldset className="field">
    <legend>{legend}</legend>
    <div className="choices">
      {options.map(([id, label]) => (
        <label key={id} className="choice"><input type="radio" name={name} value={id} checked={value === id} onChange={() => onChange(id)} /><span>{label}</span></label>
      ))}
    </div>
  </fieldset>
)

export const Badge = ({ tone = '', children }) => <span className={`badge ${tone}`}>{children}</span>
export const StatusBadge = ({ status }) => <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
export const Avatar = ({ name, big }) => <span className={`avatar ${big ? 'big' : ''}`} aria-hidden="true">{initials(name)}</span>
export const Track = ({ value, tone = '' }) => <div className={`track ${tone}`} aria-hidden="true"><i style={{ width: `${Math.min(100, value)}%` }} /></div>

export const Head = ({ title, children, action }) => {
  useEffect(() => { document.title = `${title} | Campus TechHub` }, [title])
  return <div className="head"><div><h1>{title}</h1>{children && <p className="soft">{children}</p>}</div>{action && <div className="row">{action}</div>}</div>
}

export const Empty = ({ icon: Icon, title, children, action }) => (
  <div className="empty">{Icon && <Icon size={36} weight="duotone" aria-hidden="true" />}<h3>{title}</h3>{children && <p>{children}</p>}{action}</div>
)

export function Modal({ title, onClose, children }) {
  const box = useRef(null)
  const id = useId()
  useEffect(() => { const dialog = box.current; dialog.showModal(); return () => dialog.close() }, [])
  return (
    <dialog ref={box} aria-labelledby={id} onCancel={event => { event.preventDefault(); onClose() }} onMouseDown={event => { if (event.target === box.current) onClose() }}>
      <div className="row apart" style={{ alignItems: 'start', flexWrap: 'nowrap' }}>
        <h2 id={id}>{title}</h2>
        <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={20} /></button>
      </div>
      {children}
    </dialog>
  )
}

export const Confirm = ({ title, children, yes, onYes, onClose }) => (
  <Modal title={title} onClose={onClose}>
    <p className="soft">{children}</p>
    <div className="row" style={{ marginTop: 20, justifyContent: 'flex-end' }}>
      <Button look="plain" onClick={onClose}>Keep it</Button>
      <Button look="red" onClick={() => { onYes(); onClose() }}>{yes}</Button>
    </div>
  </Modal>
)

const Toast = createContext(null)
export function ToastProvider({ children }) {
  const [message, setMessage] = useState('')
  useEffect(() => { if (!message) return undefined; const timer = setTimeout(() => setMessage(''), 4500); return () => clearTimeout(timer) }, [message])
  return <Toast.Provider value={setMessage}>{children}<div role="status">{message && <div className="toast">{message}</div>}</div></Toast.Provider>
}
export const useToast = () => useContext(Toast)

// Runs an action, shows what happened, and keeps the button from being pressed twice
export function useAction() {
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const run = useCallback(async (action, done) => {
    setBusy(true)
    try { const result = await action(); if (done) toast(done); return result ?? true }
    catch (error) { console.error(error); toast(explain(error)); return false }
    finally { setBusy(false) }
  }, [toast])
  return [run, busy]
}
