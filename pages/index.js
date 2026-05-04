import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

export default function Dashboard() {
  const [market, setMarket]     = useState([])
  const [airdna, setAirdna]     = useState([])
  const [listings, setListings] = useState([])
  const [today, setToday]       = useState(null)
  const [loading, setLoading]   = useState(true)
  const [page, setPage]         = useState('overview')

  useEffect(() => { loadAll() }, [])

  async function loadAll() {
    setLoading(true)
    // Market history (last 90 days from scraper)
    const { data: mkt } = await supabase
      .from('market_daily')
      .select('*')
      .order('snapshot_date', { ascending: true })
      .limit(90)

    // AirDNA historical data (3 years)
    const { data: airdna } = await supabase
      .from('airdna_monthly')
      .select('*')
      .order('month_date', { ascending: true })

    // Today's listings
    const { data: lst } = await supabase
      .from('listings')
      .select('*, daily_snapshots(status, price_per_night, snapshot_date)')
      .eq('is_active', true)
      .order('review_count', { ascending: false })
      .limit(100)

    setMarket(mkt || [])
    setAirdna(airdna || [])
    setListings(lst || [])
    setToday(mkt && mkt.length > 0 ? mkt[mkt.length - 1] : null)
    setLoading(false)
  }

  const navItems = [
    { id: 'overview',   label: 'Overview' },
    { id: 'occupancy',  label: 'Πληρότητα' },
    { id: 'listings',   label: 'Listings' },
    { id: 'investment', label: 'Επένδυση' },
  ]

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', background: '#f7f6f2', color: '#1a1a18' }}>

      {/* Sidebar */}
      <aside style={{ width: 200, background: '#fff', borderRight: '1px solid #e2e0d8', display: 'flex', flexDirection: 'column', position: 'fixed', top: 0, left: 0, height: '100vh' }}>
        <div style={{ padding: '20px 16px', borderBottom: '1px solid #e2e0d8' }}>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#1a5c2a' }}>NavpaktosSTR</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>Market Dashboard</div>
        </div>
        <nav style={{ padding: '12px 0' }}>
          {navItems.map(item => (
            <div
              key={item.id}
              onClick={() => setPage(item.id)}
              style={{
                padding: '9px 16px', cursor: 'pointer', fontSize: 13,
                color: page === item.id ? '#1a5c2a' : '#666',
                background: page === item.id ? '#e8f5e9' : 'transparent',
                borderLeft: `2px solid ${page === item.id ? '#1a5c2a' : 'transparent'}`,
                fontWeight: page === item.id ? 500 : 400,
              }}
            >
              {item.label}
            </div>
          ))}
        </nav>
        <div style={{ marginTop: 'auto', padding: '12px 16px', fontSize: 11, color: '#aaa', borderTop: '1px solid #e2e0d8' }}>
          Ναύπακτος · {new Date().toLocaleDateString('el-GR')}
        </div>
      </aside>

      {/* Main */}
      <main style={{ marginLeft: 200, flex: 1, padding: '0 24px 40px' }}>
        {/* Topbar */}
        <div style={{ background: '#fff', borderBottom: '1px solid #e2e0d8', padding: '14px 0', marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 50 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>
              {page === 'overview' && 'Market Overview — Ναύπακτος'}
              {page === 'occupancy' && 'Πληρότητα'}
              {page === 'listings' && 'Listings'}
              {page === 'investment' && 'Ανάλυση Επένδυσης'}
            </div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
              {today ? `Τελευταία ενημέρωση: ${today.snapshot_date}` : 'Φορτώνω...'}
            </div>
          </div>
          <button onClick={loadAll} style={{ padding: '6px 14px', background: '#1a5c2a', color: '#fff', border: 'none', borderRadius: 6, fontSize: 12, cursor: 'pointer' }}>
            ↺ Ανανέωση
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Φορτώνω δεδομένα...</div>
        ) : (
          <>
            {page === 'overview'   && <Overview   market={market} airdna={airdna} today={today} listings={listings} />}
            {page === 'occupancy'  && <Occupancy  market={market} airdna={airdna} />}
            {page === 'listings'   && <Listings   listings={listings} />}
            {page === 'investment' && <Investment market={market} airdna={airdna} today={today} />}
          </>
        )}
      </main>
    </div>
  )
}

// ── KPI Card ──
function KPI({ label, value, change, sub, color = '#1a5c2a' }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e0d8', borderRadius: 10, padding: '14px 18px' }}>
      <div style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 600, letterSpacing: -1, color }}>{value}</div>
      {change && <div style={{ fontSize: 11, marginTop: 4, color: change.startsWith('+') ? '#2d7a3a' : '#a32d2d' }}>{change}</div>}
      {sub && <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>{sub}</div>}
    </div>
  )
}

// ── Chart Card ──
function Card({ title, sub, children, style = {} }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e2e0d8', borderRadius: 10, padding: '16px 20px', ...style }}>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 2 }}>{title}</div>
      {sub && <div style={{ fontSize: 11, color: '#888', marginBottom: 12 }}>{sub}</div>}
      {children}
    </div>
  )
}

const GREEN = '#1a5c2a'
const AMBER = '#e0860a'
const BLUE  = '#1e5fa8'
const RED   = '#c0392b'

// ── OVERVIEW PAGE ──
function Overview({ market, airdna, today, listings }) {
  const total    = today?.total_listings || 0
  const booked   = today?.booked_count   || 0
  const avail    = today?.available_count || 0
  const unknown  = total - booked - avail
  const occ      = total > 0 ? Math.round((booked / total) * 100) : 0

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        <KPI label="Συνολικά Listings" value={total} sub="ενεργά σήμερα" />
        <KPI label="Κρατημένα" value={booked} change={`${occ}% πληρότητα`} color={RED} />
        <KPI label="Διαθέσιμα" value={avail} sub="για κράτηση" color={GREEN} />
        <KPI label="Άγνωστο" value={unknown} sub="δεν απάντησαν" color="#888" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card title="Πληρότητα — τελευταίες 30 μέρες" sub="% κρατημένα listings">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={market.slice(-30)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="snapshot_date" tick={{ fontSize: 10 }} tickFormatter={d => d?.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} />
              <Tooltip formatter={v => [v + '%', 'Πληρότητα']} labelFormatter={l => `Ημ: ${l}`} />
              <Line type="monotone" dataKey="occupancy_rate" stroke={GREEN} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Listings ανά κατάσταση" sub="σήμερα">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 20 }}>
            {[
              { label: 'Κρατημένα', val: booked, color: RED, pct: total > 0 ? Math.round(booked/total*100) : 0 },
              { label: 'Διαθέσιμα', val: avail,  color: GREEN, pct: total > 0 ? Math.round(avail/total*100) : 0 },
              { label: 'Άγνωστο',   val: unknown, color: '#ccc', pct: total > 0 ? Math.round(unknown/total*100) : 0 },
            ].map(item => (
              <div key={item.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                  <span style={{ color: '#666' }}>{item.label}</span>
                  <span style={{ fontWeight: 600 }}>{item.val} ({item.pct}%)</span>
                </div>
                <div style={{ height: 8, background: '#f0efe9', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${item.pct}%`, height: '100%', background: item.color, borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card title="Ιστορικό πληρότητας scraper" sub="Ημερήσια % κρατημένων listings">
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={market}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
            <XAxis dataKey="snapshot_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(5)} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} />
            <Tooltip formatter={v => [v + '%', 'Πληρότητα']} />
            <Bar dataKey="occupancy_rate" fill={GREEN} radius={[2,2,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <Card title="Πληρότητα AirDNA — 3 χρόνια" sub="Μηνιαίος μέσος % (Απρ 2023 – Απρ 2026)">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={airdna}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="month_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(0,7)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} domain={[0, 100]} />
              <Tooltip formatter={v => [v + '%', 'Πληρότητα']} labelFormatter={l => l?.slice(0,7)} />
              <Line type="monotone" dataKey="occupancy_pct" stroke={GREEN} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Μέση τιμή/νύχτα AirDNA — 3 χρόνια" sub="ADR € (Απρ 2023 – Απρ 2026)">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={airdna}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="month_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(0,7)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '€' + v} />
              <Tooltip formatter={v => ['€' + v, 'ADR']} labelFormatter={l => l?.slice(0,7)} />
              <Line type="monotone" dataKey="adr" stroke={AMBER} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title="RevPAR AirDNA — 3 χρόνια" sub="Revenue Per Available Rental €">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={airdna}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="month_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(0,7)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '€' + v} />
              <Tooltip formatter={v => ['€' + v, 'RevPAR']} labelFormatter={l => l?.slice(0,7)} />
              <Bar dataKey="revpar" fill={BLUE} radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Μέσο εισόδημα/listing AirDNA" sub="Μηνιαίο μέσο € ανά listing">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={airdna}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="month_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(0,7)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '€' + v} />
              <Tooltip formatter={v => ['€' + v, 'Εισόδημα']} labelFormatter={l => l?.slice(0,7)} />
              <Bar dataKey="avg_revenue" fill={AMBER} radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}

// ── OCCUPANCY PAGE ──
function Occupancy({ market, airdna }) {
  const maxOcc  = market.length > 0 ? Math.max(...market.map(m => m.occupancy_rate || 0)) : 0
  const minOcc  = market.length > 0 ? Math.min(...market.map(m => m.occupancy_rate || 0)) : 0
  const avgOcc  = market.length > 0 ? Math.round(market.reduce((s,m) => s + (m.occupancy_rate||0), 0) / market.length) : 0
  const bestDay = market.find(m => m.occupancy_rate === maxOcc)
  const worstDay= market.find(m => m.occupancy_rate === minOcc)

  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        <KPI label="Μέση Πληρότητα" value={avgOcc + '%'} sub="όλο το διάστημα" />
        <KPI label="Μέγιστη" value={maxOcc + '%'} sub={bestDay?.snapshot_date} color={GREEN} />
        <KPI label="Ελάχιστη" value={minOcc + '%'} sub={worstDay?.snapshot_date} color={RED} />
        <KPI label="Ημέρες δεδομένων" value={market.length} sub="στη βάση" color={BLUE} />
      </div>

      <Card title="Πληρότητα ανά ημέρα" sub="% κρατημένων listings" style={{ marginBottom: 16 }}>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={market}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
            <XAxis dataKey="snapshot_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(5)} />
            <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} domain={[0, 100]} />
            <Tooltip formatter={v => [v + '%', 'Πληρότητα']} labelFormatter={l => `${l}`} />
            <Line type="monotone" dataKey="occupancy_rate" stroke={GREEN} strokeWidth={2} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title="Σύνολο listings ανά μέρα" sub="active listings">
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={market}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="snapshot_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Line type="monotone" dataKey="total_listings" stroke={BLUE} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Κρατημένα vs Διαθέσιμα" sub="αριθμός listings">
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={market.slice(-30)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="snapshot_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="booked_count" name="Κρατημένα" fill={RED} radius={[2,2,0,0]} />
              <Bar dataKey="available_count" name="Διαθέσιμα" fill={GREEN} radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}

// ── LISTINGS PAGE ──
function Listings({ listings }) {
  const [search, setSearch] = useState('')
  const filtered = listings.filter(l =>
    l.name?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Αναζήτηση listing..."
          style={{ padding: '8px 14px', border: '1px solid #e2e0d8', borderRadius: 8, fontSize: 13, width: 280, outline: 'none' }}
        />
        <span style={{ marginLeft: 12, fontSize: 12, color: '#888' }}>{filtered.length} listings</span>
      </div>

      <div style={{ background: '#fff', border: '1px solid #e2e0d8', borderRadius: 10, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
          <thead>
            <tr style={{ background: '#1a5c2a' }}>
              {['Τίτλος', 'Τύπος', 'ΥΔ', 'Βαθμ.', 'Αξιολ.', 'Κατάσταση', 'Link'].map(h => (
                <th key={h} style={{ padding: '10px 12px', color: '#fff', textAlign: 'left', fontWeight: 500, fontSize: 11 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((l, i) => {
              const snap = l.daily_snapshots?.[0]
              const status = snap?.status || 'unknown'
              const statusColor = status === 'booked' ? '#c0392b' : status === 'available' ? '#1a5c2a' : '#888'
              const statusBg = status === 'booked' ? '#fdecea' : status === 'available' ? '#e8f5e9' : '#f5f5f5'
              return (
                <tr key={l.id} style={{ borderBottom: '1px solid #f0efe9', background: i % 2 === 0 ? '#fff' : '#fafaf8' }}>
                  <td style={{ padding: '9px 12px', maxWidth: 220 }}>
                    <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l.name}</div>
                  </td>
                  <td style={{ padding: '9px 12px', color: '#666' }}>{l.room_type === 'entire_home' ? 'Ολόκληρο' : l.room_type || '-'}</td>
                  <td style={{ padding: '9px 12px', color: '#666' }}>{l.bedrooms || '-'}</td>
                  <td style={{ padding: '9px 12px' }}>{l.rating ? `${l.rating} ★` : '-'}</td>
                  <td style={{ padding: '9px 12px', color: '#666' }}>{l.review_count || 0}</td>
                  <td style={{ padding: '9px 12px' }}>
                    <span style={{ background: statusBg, color: statusColor, padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 500 }}>
                      {status === 'booked' ? 'Κρατημένο' : status === 'available' ? 'Ελεύθερο' : 'Άγνωστο'}
                    </span>
                  </td>
                  <td style={{ padding: '9px 12px' }}>
                    <a href={l.url} target="_blank" rel="noreferrer" style={{ color: BLUE, textDecoration: 'none', fontSize: 11 }}>Airbnb ↗</a>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

// ── INVESTMENT PAGE ──
function Investment({ market, today }) {
  const total = today?.total_listings || 0
  const booked = today?.booked_count || 0
  const occ = total > 0 ? Math.round(booked / total * 100) : 0
  const avgOcc = market.length > 0
    ? Math.round(market.reduce((s,m) => s + (m.occupancy_rate||0), 0) / market.length)
    : 0

  // AirDNA real data
  const lastYear = airdna.filter(d => d.month_date >= '2025-01-01')
  const avgADR = lastYear.length > 0 ? Math.round(lastYear.reduce((s,d) => s + (d.adr||0), 0) / lastYear.length) : 87
  const avgOccAirdna = lastYear.length > 0 ? Math.round(lastYear.reduce((s,d) => s + (d.occupancy_pct||0), 0) / lastYear.length) : 41
  const annualRev = lastYear.length > 0 ? Math.round(lastYear.reduce((s,d) => s + (d.avg_revenue||0), 0)) : 11592
  const netRev = Math.round(annualRev * 0.67)
  const currentADR = avgADR

  return (
    <>
      <div style={{ background: '#e8f5e9', border: '1px solid #a7d7b5', borderRadius: 10, padding: '14px 18px', marginBottom: 20 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: GREEN, marginBottom: 6 }}>AI Ανάλυση Επένδυσης — Ναύπακτος</div>
        <div style={{ fontSize: 13, color: '#1a3d22', lineHeight: 1.7 }}>
          Με βάση πραγματικά δεδομένα AirDNA + scraper: η αγορά έχει <strong>{total} active listings</strong> με τρέχουσα πληρότητα <strong>{occ}%</strong> και ιστορικό μέσο <strong>{avgOcc}%</strong>. Μέση τιμή τώρα <strong>€{currentADR}/νύχτα</strong>. Εκτιμώμενο καθαρό ετήσιο εισόδημα: <strong>€{netRev.toLocaleString()}</strong>.
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
        <KPI label="Τρέχουσα πληρότητα" value={occ + '%'} sub="scraper σήμερα" />
        <KPI label="AirDNA μέση πληρ." value={avgOccAirdna + '%'} sub="2025 ιστορικό" color={BLUE} />
        <KPI label="Ετήσιο εισόδημα" value={'€' + annualRev.toLocaleString()} sub="AirDNA 2025" color={AMBER} />
        <KPI label="Εκτ. καθαρό" value={'€' + netRev.toLocaleString()} sub="μετά έξοδα 33%" color={GREEN} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card title="Πληρότητα αγοράς — ιστορικό" sub="από τον scraper">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={market}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="snapshot_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} domain={[0,100]} />
              <Tooltip formatter={v => [v + '%', 'Πληρότητα']} />
              <Line type="monotone" dataKey="occupancy_rate" stroke={GREEN} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card title="Μέση τιμή/νύχτα AirDNA" sub="ADR € — πραγματικά δεδομένα 3 χρόνων">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={airdna}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0efe9" />
              <XAxis dataKey="month_date" tick={{ fontSize: 9 }} tickFormatter={d => d?.slice(0,7)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => '€' + v} />
              <Tooltip formatter={v => ['€' + v, 'ADR']} labelFormatter={l => l?.slice(0,7)} />
              <Line type="monotone" dataKey="adr" stroke={AMBER} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </>
  )
}
