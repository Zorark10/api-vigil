import { useCallback, useState } from 'react'
import * as api from '../lib/api.js'
import { fmtMs, fmtRelative } from '../lib/format.js'
import { usePolling, useNow } from '../lib/hooks.js'
import { Icon } from '../components/mark.jsx'
import { StatusBadge, StatusPulse } from '../components/status.jsx'
import { MonitorForm } from '../components/monitor-form.jsx'
import { DeleteMonitorDialog } from '../components/delete-monitor-dialog.jsx'
import { EmptyState, ErrorBlock, LoadingRows } from '../components/states.jsx'
import { IncidentRows } from './monitor-detail-page.jsx'

export function MonitorsPage({ openIncidents }) {
  const [data, setData] = useState({ monitors: [], statusById: {}, resultsById: {} })
  const [recentIncidents, setRecentIncidents] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [freshness, setFreshness] = useState(null)
  const [editing, setEditing] = useState(null) // null | "new" | monitor
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(null)
  const now = useNow(5000)

  const load = useCallback(async () => {
    try {
      const [monitors, incidents] = await Promise.all([
        api.getMonitors(),
        api.getIncidents(null, 0, 3).catch(() => null),
      ])
      setRecentIncidents(incidents)
      const [statuses, results] = await Promise.all([
        Promise.all(monitors.map((m) => api.getMonitorStatus(m.id).catch(() => null))),
        Promise.all(monitors.map((m) => api.getResults(m.id, 0, 16).catch(() => null))),
      ])
      const statusById = {}
      const resultsById = {}
      monitors.forEach((m, i) => {
        const raw = statuses[i]
        const status = raw?.status ? raw : null
        if (status) statusById[m.id] = status
        resultsById[m.id] = results[i]
      })
      setData({ monitors, statusById, resultsById })
      setError(null)
      setFreshness(new Date())
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  usePolling(load, 10000)

  const saveMonitor = async (values) => {
    setSaving(true)
    try {
      if (editing === 'new') await api.createMonitor(values)
      else await api.updateMonitor(editing.id, values)
      setEditing(null)
      await load()
    } finally {
      setSaving(false)
    }
  }

  const monitorDeleted = async () => {
    setConfirmingDelete(null)
    await load()
  }

  return (
    <section className="page" aria-label="Monitors">
      <header className="title-row">
        <div>
          <h1>Monitor fleet</h1>
          {freshness && <p className="finding">Updated {fmtRelative(freshness, now)}</p>}
        </div>
        <div className="title-actions">
          <button className="btn btn--secondary" onClick={load}><Icon name="Refresh" />Refresh</button>
          <button className="btn btn--primary" onClick={() => setEditing('new')}><Icon name="Add" />Add monitor</button>
        </div>
      </header>
      {loading ? <LoadingRows rows={4} /> : error ? (
        <ErrorBlock error={error} onRetry={load} context="Couldn't load monitors" />
      ) : (
        <Fleet data={data} now={now} incidents={openIncidents} onEdit={setEditing} onDelete={setConfirmingDelete} />
      )}

      {confirmingDelete && (
        <DeleteMonitorDialog
          monitor={confirmingDelete}
          onClose={() => setConfirmingDelete(null)}
          onDeleted={monitorDeleted}
        />
      )}

      {recentIncidents?.content?.length > 0 && (
        <div className="panel">
          <header className="panel-head">
            <h2>Latest incidents</h2>
            <a className="panel-meta panel-link" href="#/incidents">
              View all {openIncidents.length > 0 && <>({openIncidents.length} open)</>}
            </a>
          </header>
          <IncidentRows
            content={recentIncidents.content.slice(0, 3)}
            withMonitorName={(monitorId) => {
              const monitor = data.monitors.find((m) => m.id === monitorId)
              return monitor ? monitor.name : `Monitor #${monitorId}`
            }}
          />
        </div>
      )}

      {editing && (
        <MonitorForm
          initial={editing === 'new' ? null : editing}
          saving={saving}
          onSubmit={saveMonitor}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  )
}

function Fleet({ data, now, incidents, onEdit, onDelete }) {
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const { monitors, statusById, resultsById } = data
  const state = m => !m.enabled ? 'Paused' : statusById[m.id]?.status ?? 'Pending'
  const count = key => monitors.filter(m => state(m) === key).length
  const checks = monitors.flatMap(m => resultsById[m.id]?.content ?? [])
    .filter(r => ['UP', 'DOWN'].includes(r.status))
  const times = monitors.filter(m => m.enabled).map(m => statusById[m.id]?.responseTime).filter(Number.isFinite)
  const mean = times.length ? fmtMs(times.reduce((a,b) => a + b, 0) / times.length) : '—'
  const uptime = checks.length ? (100 * checks.filter(r => r.status === 'UP').length / checks.length).toFixed(2) + '%' : '—'
  const visible = monitors.filter(m => (filter === 'All' || state(m) === filter) &&
    (m.name + ' ' + m.url).toLowerCase().includes(query.trim().toLowerCase()))

  if (!monitors.length) return (
    <EmptyState action={<button className="btn btn--secondary" onClick={() => onEdit('new')}>Add your first monitor</button>}>
      Add an HTTP endpoint to start recording response times and uptime.
    </EmptyState>
  )
  return (
    <>
      <dl className="metrics">
        <div><dt>Recent uptime</dt><dd>{uptime}</dd><small>Across {checks.length} checks</small></div>
        <div><dt>Operational</dt><dd>{count('UP')} <small>of {monitors.length}</small></dd></div>
        <div><dt>Failing</dt><dd className={count('DOWN') ? 'failure' : ''}>{count('DOWN')}</dd></div>
        <div><dt>Mean response</dt><dd>{mean}</dd></div>
      </dl>
      {incidents.length > 0 && (
        <a className="outage" href="#/incidents">
          <Icon name="Incidents" /><strong>{incidents.length} open incident{incidents.length > 1 ? 's' : ''}</strong>
          <span>{incidents.slice(0, 3).map(i => monitors.find(m => m.id === i.monitorId)?.name ?? 'Monitor #' + i.monitorId).join(', ')}</span>
          <Icon name="Arrow" />
        </a>
      )}
      <section>
        <header className="inventory">
          <h2>Endpoints <small>{visible.length} / {monitors.length}</small></h2>
          <div className="tools">
            <input type="search" aria-label="Search endpoints" placeholder="Search name or URL" value={query} onChange={e => setQuery(e.target.value)} />
            <select aria-label="Filter by status" value={filter} onChange={e => setFilter(e.target.value)}>
              {['All','UP','DOWN','Paused','Pending'].map(k => <option key={k} value={k}>{k === 'All' ? 'All states' : k}</option>)}
            </select>
          </div>
        </header>
        {!visible.length && <EmptyState action={<button className="btn btn--secondary" onClick={() => {setQuery(''); setFilter('All')}}>Clear filters</button>}>No matching endpoints.</EmptyState>}
        {visible.map(m => {
          const status = statusById[m.id]
          const recent = resultsById[m.id]?.content ?? []
          return (
            <article className="endpoint" key={m.id}>
              <div className="endpoint-name">
                <a href={'#/monitors/' + m.id}>{m.name}</a>
                {m.enabled ? <StatusBadge status={status?.status} /> : <span className="pill pill--warning">Paused</span>}
                <p title={m.url}><strong>{m.httpMethod}</strong> {m.url}</p>
              </div>
              <div className="history">
                <StatusPulse results={recent} />
                <small>{recent.length ? recent.filter(r => r.status === 'UP').length + '/' + recent.length + ' passed' : 'No results'} · Every {m.interval}s</small>
              </div>
              <div className="reading">{fmtMs(status?.responseTime)}<small>{status?.checkedAt ? fmtRelative(status.checkedAt, now) : 'Awaiting check'}</small></div>
              <div className="actions">
                <button className="btn btn--ghost" onClick={() => onEdit(m)}>Edit</button>
                <button className="btn btn--ghost btn--danger-text" onClick={() => onDelete(m)}>Delete</button>
              </div>
            </article>
          )
        })}
      </section>
    </>
  )
}
