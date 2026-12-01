import { useEffect, useMemo, useState } from 'react'
import {
  apiJson,
  authenticate,
  clearSession,
  downloadLeads,
  getLeadHistory,
  getMetrics,
  listLeads,
  readSession,
  saveSession,
} from './lib/api'
import './App.css'

const STATUSES = ['NUEVO', 'EN_SEGUIMIENTO', 'CLIENTE', 'PERDIDO']
const STATUS_LABELS = {
  NUEVO: 'Nuevo',
  EN_SEGUIMIENTO: 'En seguimiento',
  CLIENTE: 'Cliente',
  PERDIDO: 'Perdido',
}

function today() {
  const date = new Date()
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10)
}

function monthStart() {
  return `${today().slice(0, 7)}-01`
}

function Icon({ name, size = 20 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <><path d="m5 12 4 4L19 6" /></>,
    alert: <><path d="M10.3 3.9 1.8 18.5A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.5L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></>,
    phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.8L7.7 9.6a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.8-.6l2.8.5a2 2 0 0 1 1.7 2Z" /></>,
  }

  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}

function AuthScreen({ onAuthenticated, sessionError }) {
  const [registering, setRegistering] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [values, setValues] = useState({ firstName: '', lastName: '', email: '', password: '' })

  async function submit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)

    try {
      const path = registering ? '/api/v1/auth/register' : '/api/v1/auth/login'
      const credentials = registering
        ? values
        : { email: values.email, password: values.password }
      const tokens = await authenticate(path, credentials)
      const session = { ...tokens, email: values.email }
      saveSession(session)
      onAuthenticated(session)
    } catch (requestError) {
      setError(requestError.message || 'No se pudo iniciar sesión. Inténtalo de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <main className="auth-page">
      <section className="auth-art">
        <a className="brand brand-light" href="/" aria-label="Nexo CRM">
          <span className="brand-mark">n</span><span>Nexo<span className="brand-muted">CRM</span></span>
        </a>
        <div className="art-copy">
          <span className="eyebrow">RELACIONES QUE CRECEN</span>
          <h1>Tu próximo gran cliente empieza con una buena conversación.</h1>
          <p>Organiza tus contactos, sigue cada oportunidad y convierte las relaciones en resultados.</p>
        </div>
        <div className="art-card">
          <span className="avatar avatar-lavender">MR</span>
          <div><strong>María Ríos</strong><small>Oportunidad · En seguimiento</small></div>
          <span className="art-card-tag">ACTIVA</span>
        </div>
        <span className="art-orbit orbit-one" />
        <span className="art-orbit orbit-two" />
        <p className="auth-footnote">Una vista clara de cada oportunidad.</p>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="eyebrow">{registering ? 'EMPIEZA AQUÍ' : 'BIENVENIDO DE NUEVO'}</span>
          <h2>{registering ? 'Crea tu espacio' : 'Inicia sesión'}</h2>
          <p className="auth-subtitle">
            {registering ? 'Crea tu cuenta para organizar tus oportunidades.' : 'Ingresa a tu cuenta para continuar.'}
          </p>

          <form onSubmit={submit} className="auth-form">
            {registering && (
              <div className="form-grid">
                <label>Nombre<input name="firstName" value={values.firstName} onChange={update} autoComplete="given-name" required /></label>
                <label>Apellido<input name="lastName" value={values.lastName} onChange={update} autoComplete="family-name" required /></label>
              </div>
            )}
            <label>Correo electrónico<input name="email" type="email" value={values.email} onChange={update} autoComplete="email" required /></label>
            <label>Contraseña<input name="password" type="password" value={values.password} onChange={update} autoComplete={registering ? 'new-password' : 'current-password'} minLength={registering ? 8 : undefined} required /></label>
            {(error || sessionError) && <p className="form-error" role="alert">{error || sessionError}</p>}
            <button className="button button-primary auth-submit" disabled={busy}>
              {busy ? 'Un momento…' : registering ? 'Crear cuenta' : 'Entrar a mi cuenta'}
              {!busy && <Icon name="arrow" size={18} />}
            </button>
          </form>

          <p className="auth-switch">
            {registering ? '¿Ya tienes una cuenta?' : '¿Primera vez por aquí?'}{' '}
            <button type="button" onClick={() => { setRegistering((current) => !current); setError('') }}>
              {registering ? 'Inicia sesión' : 'Crea una cuenta'}
            </button>
          </p>
          <p className="auth-security">Tus datos se mantienen protegidos con autenticación segura.</p>
        </div>
      </section>
    </main>
  )
}

function MetricCard({ label, value, note, icon, tone }) {
  return (
    <article className="metric-card">
      <div className={`metric-icon ${tone}`}><Icon name={icon} /></div>
      <p>{label}</p>
      <strong>{value}</strong>
      <span>{note}</span>
    </article>
  )
}

function LeadForm({ lead, busy, onClose, onSubmit }) {
  const [values, setValues] = useState({
    nombre: lead?.nombre || '',
    email: lead?.email || '',
    telefono: lead?.telefono || '',
  })

  function update(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="lead-form-title">
        <div className="modal-heading">
          <div><span className="eyebrow">{lead ? 'ACTUALIZA LA INFORMACIÓN' : 'NUEVA OPORTUNIDAD'}</span><h2 id="lead-form-title">{lead ? 'Editar contacto' : 'Añadir un contacto'}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
        </div>
        <form className="lead-form" onSubmit={(event) => { event.preventDefault(); onSubmit(values) }}>
          <label>Nombre completo<input name="nombre" value={values.nombre} onChange={update} placeholder="Ej. Camila Torres" required autoFocus /></label>
          <label>Correo electrónico<input name="email" type="email" value={values.email} onChange={update} placeholder="camila@empresa.com" /></label>
          <label>Teléfono<input name="telefono" type="tel" value={values.telefono} onChange={update} placeholder="+54 9 11 1234 5678" /></label>
          <div className="modal-actions"><button type="button" className="button button-quiet" onClick={onClose}>Cancelar</button><button className="button button-primary" disabled={busy}>{busy ? 'Guardando…' : lead ? 'Guardar cambios' : 'Crear contacto'}</button></div>
        </form>
      </section>
    </div>
  )
}

function LeadDetails({ lead, onClose, onEdit, onAttend }) {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    getLeadHistory(lead.id)
      .then((page) => { if (active) setHistory(page.content || []) })
      .catch((requestError) => { if (active) setError(requestError.message || 'No se pudo cargar el historial.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [lead.id])

  return (
    <div className="modal-backdrop details-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <aside className="details-panel" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <div className="details-top">
          <button className="icon-button" onClick={onClose} aria-label="Cerrar"><Icon name="close" /></button>
          <button className="button button-outline button-small" onClick={() => onEdit(lead)}>Editar contacto</button>
        </div>
        <div className="detail-profile">
          <span className="avatar avatar-large">{lead.nombre?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
          <span className={`status-pill status-${lead.estado?.toLowerCase()}`}>{STATUS_LABELS[lead.estado] || lead.estado}</span>
          <h2 id="detail-title">{lead.nombre}</h2>
          <p>Contacto desde {formatDate(lead.createdAt)}</p>
        </div>
        <div className="contact-details">
          {lead.email && <a href={`mailto:${lead.email}`}><Icon name="mail" size={17} />{lead.email}</a>}
          {lead.telefono && <a href={`tel:${lead.telefono}`}><Icon name="phone" size={17} />{lead.telefono}</a>}
          {!lead.email && !lead.telefono && <span className="muted-copy">Todavía no hay datos de contacto.</span>}
        </div>
        {lead.stale && <button className="button button-soft attend-button" onClick={() => onAttend(lead)}><Icon name="check" size={17} /> Marcar como atendido</button>}
        <div className="timeline-section">
          <div className="section-title-row"><h3>Actividad reciente</h3><span>{history.length}</span></div>
          {loading && <p className="muted-copy">Cargando actividad…</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {!loading && !error && history.length === 0 && <p className="empty-copy">Aún no hay actividad registrada para este contacto.</p>}
          {!loading && !error && history.length > 0 && (
            <ol className="timeline">
              {history.map((item) => (
                <li key={item.id}>
                  <span className={`timeline-dot dot-${item.type?.toLowerCase().includes('whatsapp') ? 'green' : item.type?.toLowerCase().includes('email') ? 'blue' : 'purple'}`} />
                  <div><div className="timeline-meta"><strong>{eventLabel(item.type)}</strong><time>{formatDateTime(item.createdAt)}</time></div><p>{item.content}</p></div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </aside>
    </div>
  )
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date)
}

function eventLabel(type = '') {
  if (type.includes('WHATSAPP')) return 'WhatsApp'
  if (type === 'EMAIL') return 'Correo enviado'
  if (type === 'CAMBIO_ESTADO') return 'Cambio de estado'
  return type.replaceAll('_', ' ').toLowerCase()
}

function App() {
  const [session, setSession] = useState(() => readSession())
  const [view, setView] = useState('dashboard')
  const [leads, setLeads] = useState([])
  const [metrics, setMetrics] = useState(null)
  const [range, setRange] = useState({ from: monthStart(), to: today() })
  const [workspaceLoading, setWorkspaceLoading] = useState(Boolean(readSession()))
  const [workspaceError, setWorkspaceError] = useState('')
  const [reloadVersion, setReloadVersion] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('TODOS')
  const [leadForm, setLeadForm] = useState(null)
  const [showLeadForm, setShowLeadForm] = useState(false)
  const [formBusy, setFormBusy] = useState(false)
  const [selectedLead, setSelectedLead] = useState(null)
  const [toast, setToast] = useState('')
  const [exportBusy, setExportBusy] = useState(false)

  useEffect(() => {
    function expireSession() {
      clearSession()
      setSession(null)
      setWorkspaceError('Tu sesión terminó. Vuelve a iniciar sesión.')
    }
    window.addEventListener('crm:session-expired', expireSession)
    return () => window.removeEventListener('crm:session-expired', expireSession)
  }, [])

  useEffect(() => {
    if (!session?.accessToken) {
      setWorkspaceLoading(false)
      return
    }

    let active = true
    setWorkspaceLoading(true)
    setWorkspaceError('')
    Promise.all([listLeads(), getMetrics(range.from, range.to)])
      .then(([leadData, metricData]) => {
        if (!active) return
        setLeads(leadData)
        setMetrics(metricData)
      })
      .catch((requestError) => {
        if (active) setWorkspaceError(requestError.message || 'No se pudo conectar con el CRM.')
      })
      .finally(() => { if (active) setWorkspaceLoading(false) })

    return () => { active = false }
  }, [session?.accessToken, range.from, range.to, reloadVersion])

  useEffect(() => {
    if (!toast) return undefined
    const timer = window.setTimeout(() => setToast(''), 3500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const visibleLeads = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('es')
    return leads.filter((lead) => {
      const matchesStatus = statusFilter === 'TODOS' || lead.estado === statusFilter
      const matchesQuery = !query || [lead.nombre, lead.email, lead.telefono].some((value) => value?.toLocaleLowerCase('es').includes(query))
      return matchesStatus && matchesQuery
    })
  }, [leads, search, statusFilter])

  function handleAuthenticated(nextSession) {
    setSession(nextSession)
    setWorkspaceError('')
    setWorkspaceLoading(true)
  }

  function logout() {
    clearSession()
    setSession(null)
    setLeads([])
    setMetrics(null)
    setSelectedLead(null)
    setWorkspaceError('')
  }

  function startCreate() {
    setLeadForm(null)
    setShowLeadForm(true)
  }

  function startEdit(lead) {
    setSelectedLead(null)
    setLeadForm(lead)
    setShowLeadForm(true)
  }

  async function saveLead(values) {
    setFormBusy(true)
    try {
      const editing = Boolean(leadForm)
      const lead = await apiJson(editing ? `/api/v1/leads/${leadForm.id}` : '/api/v1/leads', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(values),
      })
      setLeads((current) => editing ? current.map((item) => item.id === lead.id ? lead : item) : [lead, ...current])
      setReloadVersion((version) => version + 1)
      setShowLeadForm(false)
      setToast(editing ? 'Contacto actualizado.' : 'Contacto creado.')
    } catch (requestError) {
      setToast(requestError.message || 'No se pudo guardar el contacto.')
    } finally {
      setFormBusy(false)
    }
  }

  async function changeStatus(lead, status) {
    try {
      const updated = await apiJson(`/api/v1/leads/${lead.id}/status?nuevoEstado=${encodeURIComponent(status)}`, { method: 'PATCH' })
      setLeads((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedLead((current) => current?.id === updated.id ? updated : current)
      setReloadVersion((version) => version + 1)
      setToast('Estado actualizado.')
    } catch (requestError) {
      setToast(requestError.message || 'No se pudo actualizar el estado.')
    }
  }

  async function attendLead(lead) {
    try {
      const updated = await apiJson(`/api/v1/leads/${lead.id}/atender`, { method: 'PATCH' })
      setLeads((current) => current.map((item) => item.id === updated.id ? updated : item))
      setSelectedLead(updated)
      setReloadVersion((version) => version + 1)
      setToast('Contacto marcado como atendido.')
    } catch (requestError) {
      setToast(requestError.message || 'No se pudo actualizar el contacto.')
    }
  }

  async function deleteLead(lead) {
    if (!window.confirm(`¿Eliminar a ${lead.nombre}?`)) return
    try {
      await apiJson(`/api/v1/leads/${lead.id}`, { method: 'DELETE' })
      setLeads((current) => current.filter((item) => item.id !== lead.id))
      setReloadVersion((version) => version + 1)
      setSelectedLead(null)
      setToast('Contacto eliminado.')
    } catch (requestError) {
      setToast(requestError.message || 'No se pudo eliminar el contacto.')
    }
  }

  async function exportCsv() {
    setExportBusy(true)
    try {
      await downloadLeads(range.from, range.to)
      setToast('Tu archivo CSV se descargó.')
    } catch (requestError) {
      setToast(requestError.message || 'No se pudo exportar el archivo.')
    } finally {
      setExportBusy(false)
    }
  }

  if (!session?.accessToken) {
    return <><AuthScreen onAuthenticated={handleAuthenticated} sessionError={workspaceError} />{toast && <div className="toast" role="status">{toast}</div>}</>
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Nexo CRM inicio"><span className="brand-mark">n</span><span>Nexo<span className="brand-muted">CRM</span></span></a>
        <div className="workspace-label">ESPACIO DE TRABAJO</div>
        <div className="workspace-chip"><span className="workspace-avatar">N</span><span><strong>Mi espacio</strong><small>Plan gratuito</small></span><span className="workspace-chevron">⌄</span></div>
        <nav className="main-nav" aria-label="Navegación principal">
          <span className="nav-caption">MENÚ</span>
          <button className={view === 'dashboard' ? 'nav-item active' : 'nav-item'} onClick={() => setView('dashboard')}><Icon name="grid" /><span>Resumen</span></button>
          <button className={view === 'leads' ? 'nav-item active' : 'nav-item'} onClick={() => setView('leads')}><Icon name="users" /><span>Contactos</span><span className="nav-count">{leads.length}</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-mark">?</span><div><strong>¿Necesitas ayuda?</strong><small>Estamos para apoyarte</small></div><Icon name="arrow" size={16} /></div>
          <div className="account-row"><span className="avatar avatar-account">{session.email?.slice(0, 1).toUpperCase() || 'U'}</span><span className="account-copy"><strong>{session.email || 'Mi cuenta'}</strong><small>Cuenta personal</small></span><button className="icon-button logout-button" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><Icon name="logout" size={18} /></button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span>/</span><strong>{view === 'dashboard' ? 'Resumen' : 'Contactos'}</strong></div>
          <div className="topbar-actions"><span className="connection-indicator"><i /> Conectado</span><button className="avatar avatar-top" title={session.email}>{session.email?.slice(0, 1).toUpperCase() || 'U'}</button></div>
        </header>

        <div className="page-content">
          {workspaceError && <div className="notice notice-error" role="alert"><Icon name="alert" size={18} /><span>{workspaceError}</span><button onClick={() => { setWorkspaceError(''); setReloadVersion((version) => version + 1) }}>Reintentar</button></div>}
          {view === 'dashboard' ? (
            <>
              <section className="page-heading">
                <div><span className="eyebrow">TU NEGOCIO, EN PERSPECTIVA</span><h1>Resumen</h1><p>Una mirada clara a tus relaciones y oportunidades.</p></div>
                <div className="heading-actions"><label className="date-field"><span>Desde</span><input aria-label="Desde" type="date" value={range.from} max={range.to} onChange={(event) => setRange((current) => ({ ...current, from: event.target.value }))} /></label><label className="date-field"><span>Hasta</span><input aria-label="Hasta" type="date" value={range.to} min={range.from} max={today()} onChange={(event) => setRange((current) => ({ ...current, to: event.target.value }))} /></label><button className="button button-outline" onClick={exportCsv} disabled={exportBusy || workspaceLoading}><Icon name="download" size={17} />{exportBusy ? 'Exportando…' : 'Exportar'}</button></div>
              </section>

              {workspaceLoading && <div className="loading-panel"><span className="spinner" />Cargando tu espacio de trabajo…</div>}
              {!workspaceLoading && !workspaceError && metrics && (
                <>
                  <section className="metrics-grid" aria-label="Indicadores del periodo">
                    <MetricCard label="Contactos en el periodo" value={metrics.totalLeads ?? 0} note="Nuevos contactos registrados" icon="users" tone="tone-purple" />
                    <MetricCard label="Tasa de conversión" value={`${Number(metrics.conversionRate || 0).toLocaleString('es', { maximumFractionDigits: 1 })}%`} note="Contactos que son clientes" icon="check" tone="tone-green" />
                    <MetricCard label="Requieren atención" value={metrics.staleLeadsCount ?? 0} note="Sin actividad reciente" icon="clock" tone="tone-orange" />
                    <MetricCard label="En seguimiento" value={metrics.leadsByStatus?.EN_SEGUIMIENTO ?? 0} note="Oportunidades activas" icon="arrow" tone="tone-blue" />
                  </section>

                  <section className="dashboard-grid">
                    <article className="content-card pipeline-card">
                      <div className="card-heading"><div><span className="eyebrow">OPORTUNIDADES</span><h2>Etapas del proceso</h2></div><button className="text-button" onClick={() => setView('leads')}>Ver contactos <Icon name="arrow" size={16} /></button></div>
                      <div className="pipeline-total"><strong>{Object.values(metrics.leadsByStatus || {}).reduce((sum, value) => sum + Number(value || 0), 0)}</strong><span>contactos en total</span></div>
                      <div className="pipeline-list">
                        {STATUSES.map((status) => {
                          const count = Number(metrics.leadsByStatus?.[status] || 0)
                          const total = Math.max(Number(metrics.totalLeads || 0), 1)
                          return <div className="pipeline-row" key={status}><div className="pipeline-label"><span className={`pipeline-dot status-dot-${status.toLowerCase()}`} /><span>{STATUS_LABELS[status]}</span><strong>{count}</strong></div><div className="pipeline-track"><span className={`pipeline-fill fill-${status.toLowerCase()}`} style={{ width: `${Math.min(count / total * 100, 100)}%` }} /></div></div>
                        })}
                      </div>
                    </article>

                    <article className="content-card recent-card">
                      <div className="card-heading"><div><span className="eyebrow">AL DÍA</span><h2>Contactos recientes</h2></div><button className="icon-button" onClick={() => setView('leads')} aria-label="Ver contactos"><Icon name="arrow" /></button></div>
                      {leads.length === 0 ? <div className="empty-state"><span className="empty-icon"><Icon name="users" size={22} /></span><strong>Tu espacio empieza aquí</strong><p>Añade un contacto para comenzar a organizar tus oportunidades.</p><button className="button button-primary button-small" onClick={startCreate}><Icon name="plus" size={16} /> Añadir contacto</button></div> : (
                        <div className="recent-list">{[...leads].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)).slice(0, 5).map((lead) => <button className="recent-item" key={lead.id} onClick={() => setSelectedLead(lead)}><span className="avatar">{lead.nombre?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span className="recent-copy"><strong>{lead.nombre}</strong><small>{lead.email || lead.telefono || 'Sin datos de contacto'}</small></span><span className={`status-pill status-${lead.estado?.toLowerCase()}`}>{STATUS_LABELS[lead.estado] || lead.estado}</span></button>)}</div>
                      )}
                    </article>
                  </section>

                  <section className="welcome-strip"><div className="welcome-orb">✳</div><div><strong>Las buenas relaciones se construyen paso a paso.</strong><p>Registra cada contacto y mantén tus oportunidades en movimiento.</p></div><button className="button button-primary button-small" onClick={startCreate}><Icon name="plus" size={16} /> Añadir contacto</button></section>
                </>
              )}
            </>
          ) : (
            <>
              <section className="page-heading leads-heading">
                <div><span className="eyebrow">TU RED DE RELACIONES</span><h1>Contactos</h1><p>Organiza tus oportunidades y mantén cada conversación en marcha.</p></div>
                <button className="button button-primary" onClick={startCreate}><Icon name="plus" size={18} /> Añadir contacto</button>
              </section>
              <section className="content-card contacts-card">
                <div className="contacts-toolbar"><div className="search-field"><Icon name="search" size={18} /><input type="search" placeholder="Buscar por nombre, correo o teléfono" aria-label="Buscar contactos" value={search} onChange={(event) => setSearch(event.target.value)} /></div><label className="filter-field"><span>Etapa</span><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="TODOS">Todas las etapas</option>{STATUSES.map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></label><button className="button button-outline" onClick={exportCsv} disabled={exportBusy}><Icon name="download" size={17} />{exportBusy ? 'Exportando…' : 'Exportar CSV'}</button></div>
                {workspaceLoading ? <div className="loading-panel"><span className="spinner" />Cargando contactos…</div> : workspaceError ? <div className="empty-copy">No se pudieron cargar los contactos. Revisa la conexión e inténtalo de nuevo.</div> : visibleLeads.length === 0 ? (
                  <div className="empty-state contacts-empty"><span className="empty-icon"><Icon name="search" size={22} /></span><strong>{leads.length ? 'No encontramos contactos' : 'Todavía no hay contactos'}</strong><p>{leads.length ? 'Prueba con otros términos o cambia el filtro de etapa.' : 'Añade tu primer contacto para empezar a gestionar oportunidades.'}</p>{!leads.length && <button className="button button-primary button-small" onClick={startCreate}><Icon name="plus" size={16} /> Añadir contacto</button>}</div>
                ) : (
                  <div className="table-scroll"><table className="leads-table"><thead><tr><th>Contacto</th><th>Etapa</th><th>Última actividad</th><th>Creado</th><th><span className="visually-hidden">Acciones</span></th></tr></thead><tbody>
                    {visibleLeads.map((lead) => (
                      <tr key={lead.id}>
                        <td><button className="contact-cell" onClick={() => setSelectedLead(lead)}><span className="avatar">{lead.nombre?.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span><span><strong>{lead.nombre}</strong><small>{lead.email || lead.telefono || 'Sin datos de contacto'}</small></span></button>{lead.stale && <span className="stale-label"><Icon name="alert" size={13} /> Atención pendiente</span>}</td>
                        <td><select className={`status-select status-${lead.estado?.toLowerCase()}`} value={lead.estado || 'NUEVO'} aria-label={`Etapa de ${lead.nombre}`} onChange={(event) => changeStatus(lead, event.target.value)}>{STATUSES.map((status) => <option value={status} key={status}>{STATUS_LABELS[status]}</option>)}</select></td>
                        <td className="table-date">{formatDate(lead.lastActivity)}</td><td className="table-date">{formatDate(lead.createdAt)}</td>
                        <td><div className="row-actions"><button className="icon-button" onClick={() => setSelectedLead(lead)} title="Ver historial" aria-label={`Ver historial de ${lead.nombre}`}><Icon name="arrow" size={18} /></button><button className="icon-button delete-action" onClick={() => deleteLead(lead)} title="Eliminar contacto" aria-label={`Eliminar ${lead.nombre}`}><Icon name="close" size={17} /></button></div></td>
                      </tr>
                    ))}
                  </tbody></table></div>
                )}
                {!workspaceLoading && !workspaceError && leads.length > 0 && <div className="table-footer"><span>Mostrando <strong>{visibleLeads.length}</strong> de <strong>{leads.length}</strong> contactos</span><span>Los cambios se guardan automáticamente</span></div>}
              </section>
            </>
          )}
        </div>
        <footer className="page-footer"><span>© 2026 Nexo CRM</span><span>Relaciones que crecen.</span></footer>
      </main>

      {showLeadForm && <LeadForm lead={leadForm} busy={formBusy} onClose={() => setShowLeadForm(false)} onSubmit={saveLead} />}
      {selectedLead && <LeadDetails lead={selectedLead} onClose={() => setSelectedLead(null)} onEdit={startEdit} onAttend={attendLead} />}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}

export default App
