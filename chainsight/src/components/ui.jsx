import React from 'react';

/* ── Badge ─────────────────────────────────────────────── */
const BADGE_STYLES = {
  ok:         { bg: '#10b98118', color: '#10b981', border: '#10b98133' },
  warn:       { bg: '#f59e0b18', color: '#f59e0b', border: '#f59e0b33' },
  critical:   { bg: '#ef444418', color: '#ef4444', border: '#ef444433' },
  err:        { bg: '#ef444418', color: '#ef4444', border: '#ef444433' },
  alert:      { bg: '#ef444418', color: '#ef4444', border: '#ef444433' },
  pending:    { bg: '#94a3b818', color: '#94a3b8', border: '#94a3b833' },
  approved:   { bg: '#10b98118', color: '#10b981', border: '#10b98133' },
  shipped:    { bg: '#0ea5e918', color: '#0ea5e9', border: '#0ea5e933' },
  delivered:  { bg: '#7c3aed18', color: '#7c3aed', border: '#7c3aed33' },
  healthy:    { bg: '#10b98118', color: '#10b981', border: '#10b98133' },
  down:       { bg: '#ef444418', color: '#ef4444', border: '#ef444433' },
  recovering: { bg: '#f59e0b18', color: '#f59e0b', border: '#f59e0b33' },
};

export function Badge({ status }) {
  const s = BADGE_STYLES[status] ?? BADGE_STYLES.pending;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center',
      padding: '2px 8px', borderRadius: 4,
      fontSize: 10, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase',
      background: s.bg, color: s.color, border: `1px solid ${s.border}`,
    }}>{status}</span>
  );
}

/* ── Card ───────────────────────────────────────────────── */
export function Card({ children, style, accent }) {
  return (
    <div style={{
      background: '#111827',
      border: `1px solid ${accent ?? '#1a2332'}`,
      borderRadius: 12,
      padding: 18,
      ...style,
    }}>{children}</div>
  );
}

/* ── CardTitle ──────────────────────────────────────────── */
export function CardTitle({ icon: Icon, color = '#64748b', children, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
      {Icon && <Icon size={15} color={color} />}
      <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8', flex: 1 }}>{children}</span>
      {right}
    </div>
  );
}

/* ── MetricCard ─────────────────────────────────────────── */
export function MetricCard({ label, value, unit, color, icon: Icon, sub }) {
  return (
    <Card style={{ flex: 1, minWidth: 130 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
        {Icon && <Icon size={17} color={color} />}
        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>{label}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 800, color, letterSpacing: '-0.04em', lineHeight: 1 }}>
        {value}
        {unit && <span style={{ fontSize: 13, fontWeight: 400, color: '#64748b', marginLeft: 3 }}>{unit}</span>}
      </div>
      {sub && <div style={{ fontSize: 11, color: '#334155', marginTop: 6 }}>{sub}</div>}
    </Card>
  );
}

/* ── ProgressBar ────────────────────────────────────────── */
export function ProgressBar({ pct, color, height = 4 }) {
  return (
    <div style={{ height, background: '#1e293b', borderRadius: height, overflow: 'hidden' }}>
      <div style={{ height: '100%', borderRadius: height, background: color, width: `${Math.min(100, pct)}%`, transition: 'width .5s' }} />
    </div>
  );
}

/* ── SectionHeader ──────────────────────────────────────── */
export function SectionHeader({ title, sub }) {
  return (
    <div style={{ marginBottom: 22 }}>
      <h1 style={{ fontSize: 24, fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.04em' }}>{title}</h1>
      {sub && <p style={{ fontSize: 13, color: '#475569', marginTop: 4 }}>{sub}</p>}
    </div>
  );
}

/* ── DataTable ──────────────────────────────────────────── */
export function DataTable({ columns, rows }) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ background: '#0d1117' }}>
            {columns.map(c => (
              <th key={c.key} style={{
                padding: '10px 14px', fontSize: 11, color: '#475569', fontWeight: 600,
                textAlign: 'left', textTransform: 'uppercase', letterSpacing: '0.06em',
                borderBottom: '1px solid #1a2332', whiteSpace: 'nowrap',
              }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? '#111827' : '#0f1724' }}>
              {columns.map(c => (
                <td key={c.key} style={{
                  padding: '11px 14px', fontSize: 13,
                  borderBottom: '1px solid #0d1117',
                  ...c.style,
                }}>
                  {c.render ? c.render(row[c.key], row) : row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ── LiveDot ────────────────────────────────────────────── */
export function LiveDot({ color = '#10b981' }) {
  return (
    <span style={{
      display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
      background: color, boxShadow: `0 0 8px ${color}`,
      animation: 'pulse 2s infinite',
    }} />
  );
}
