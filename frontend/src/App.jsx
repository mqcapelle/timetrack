import { useState, useEffect } from 'react'

const API = 'http://localhost:8000/api'

// ── small helpers ──────────────────────────────────────────────────────────

function fmt(isoStart, isoStop) {
  const ms = new Date(isoStop) - new Date(isoStart)
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  return `${h}h ${m}m ${s}s`
}

function Card({ children, style }) {
  return (
    <div style={{
      background: 'white', borderRadius: 10, padding: 20,
      boxShadow: '0 1px 4px rgba(0,0,0,0.08)', ...style
    }}>
      {children}
    </div>
  )
}

// ── main app ───────────────────────────────────────────────────────────────

export default function App() {
  const [areas, setAreas]       = useState([])
  const [projects, setProjects] = useState([])
  const [entries, setEntries]   = useState([])
  const [summary, setSummary]   = useState([])

  const [activeEntry, setActiveEntry] = useState(null)   // running timer
  const [elapsed, setElapsed]         = useState(0)      // seconds ticking

  const [selProject, setSelProject] = useState('')
  const [note, setNote]             = useState('')

  const [newArea, setNewArea]       = useState('')
  const [newProject, setNewProject] = useState('')
  const [newAreaId, setNewAreaId]   = useState('')

  // ── fetch all data from the API ──────────────────────────────────────────

  async function loadAll() {
    const [a, p, e, s] = await Promise.all([
      fetch(`${API}/areas`).then(r => r.json()),
      fetch(`${API}/projects`).then(r => r.json()),
      fetch(`${API}/entries`).then(r => r.json()),
      fetch(`${API}/summary`).then(r => r.json()),
    ])
    setAreas(a);  setProjects(p);  setEntries(e);  setSummary(s)
  }

  useEffect(() => { loadAll() }, [])   // run once on page load

  // ── live elapsed timer ───────────────────────────────────────────────────

  useEffect(() => {
    if (!activeEntry) return
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - new Date(activeEntry.started_at)) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [activeEntry])

  // ── timer controls ───────────────────────────────────────────────────────

  async function startTimer() {
    if (!selProject) return alert('Pick a project first')
    const res = await fetch(`${API}/entries/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: Number(selProject), note }),
    })
    const entry = await res.json()
    setActiveEntry(entry)
    setElapsed(0)
  }

  async function stopTimer() {
    const stopped_at = new Date().toISOString()
    await fetch(`${API}/entries/${activeEntry.id}/stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stopped_at }),
    })
    setActiveEntry(null)
    setElapsed(0)
    setNote('')
    loadAll()
  }

  // ── create area / project ────────────────────────────────────────────────

  async function createArea() {
    if (!newArea.trim()) return
    await fetch(`${API}/areas`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newArea.trim() }),
    })
    setNewArea('')
    loadAll()
  }

  async function createProject() {
    if (!newProject.trim() || !newAreaId) return
    await fetch(`${API}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newProject.trim(), area_id: Number(newAreaId) }),
    })
    setNewProject('')
    loadAll()
  }

  // ── render ───────────────────────────────────────────────────────────────

  const fmtElapsed = () => {
    const h = Math.floor(elapsed / 3600)
    const m = Math.floor((elapsed % 3600) / 60)
    const s = elapsed % 60
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`
  }

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '32px 16px' }}>
      <h1 style={{ marginBottom: 24, color: '#4f46e5' }}>⏱ TimeTrack</h1>

      {/* ── TIMER ── */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 16 }}>Timer</h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <select value={selProject} onChange={e => setSelProject(e.target.value)}
            style={{ flex: 2, minWidth: 180 }}>
            <option value=''>— select project —</option>
            {areas.map(a => (
              <optgroup key={a.id} label={a.name}>
                {projects.filter(p => p.area_id === a.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <input placeholder='Note (optional)' value={note}
            onChange={e => setNote(e.target.value)} style={{ flex: 3, minWidth: 180 }} />
        </div>

        {activeEntry ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: 32, fontVariantNumeric: 'tabular-nums',
              color: '#4f46e5', fontWeight: 700 }}>{fmtElapsed()}</span>
            <button onClick={stopTimer}
              style={{ background: '#ef4444', color: 'white', padding: '10px 24px' }}>
              Stop
            </button>
          </div>
        ) : (
          <button onClick={startTimer}
            style={{ background: '#4f46e5', color: 'white', padding: '10px 24px' }}>
            Start
          </button>
        )}
      </Card>

      {/* ── SETUP ── */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 16 }}>Setup</h2>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <input placeholder='New area name' value={newArea}
            onChange={e => setNewArea(e.target.value)} />
          <button onClick={createArea}
            style={{ background: '#4f46e5', color: 'white', whiteSpace: 'nowrap' }}>
            Add Area
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select value={newAreaId} onChange={e => setNewAreaId(e.target.value)}>
            <option value=''>— area —</option>
            {areas.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input placeholder='New project name' value={newProject}
            onChange={e => setNewProject(e.target.value)} />
          <button onClick={createProject}
            style={{ background: '#4f46e5', color: 'white', whiteSpace: 'nowrap' }}>
            Add Project
          </button>
        </div>
      </Card>

      {/* ── SUMMARY ── */}
      <Card style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 16 }}>Summary</h2>
        {summary.length === 0
          ? <p style={{ color: '#888' }}>No completed sessions yet.</p>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #eee', textAlign: 'left' }}>
                  <th style={{ padding: '6px 8px' }}>Area</th>
                  <th style={{ padding: '6px 8px' }}>Project</th>
                  <th style={{ padding: '6px 8px' }}>Hours</th>
                </tr>
              </thead>
              <tbody>
                {summary.map((r, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                    <td style={{ padding: '6px 8px' }}>{r.area}</td>
                    <td style={{ padding: '6px 8px' }}>{r.project}</td>
                    <td style={{ padding: '6px 8px' }}>{Number(r.hours).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )
        }
      </Card>

      {/* ── RECENT ENTRIES ── */}
      <Card>
        <h2 style={{ marginBottom: 16 }}>Recent Entries</h2>
        {entries.length === 0
          ? <p style={{ color: '#888' }}>No entries yet.</p>
          : entries.slice(0, 10).map(e => {
            const proj = projects.find(p => p.id === e.project_id)
            const area = proj ? areas.find(a => a.id === proj.area_id) : null
            return (
              <div key={e.id} style={{ padding: '10px 0', borderBottom: '1px solid #f0f0f0',
                fontSize: 14 }}>
                <strong>{area?.name}</strong> › {proj?.name}
                {e.note && <span style={{ color: '#888' }}> · {e.note}</span>}
                <div style={{ color: '#888', marginTop: 2 }}>
                  {new Date(e.started_at).toLocaleString()}
                  {e.stopped_at
                    ? ` → ${fmt(e.started_at, e.stopped_at)}`
                    : ' → running…'}
                </div>
              </div>
            )
          })
        }
      </Card>
    </div>
  )
}