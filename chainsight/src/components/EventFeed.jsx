import React, { useEffect, useRef } from 'react';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

const STATUS_META = {
  ok:   { Icon: CheckCircle,   color: '#10b981' },
  warn: { Icon: AlertTriangle, color: '#f59e0b' },
  err:  { Icon: XCircle,       color: '#ef4444' },
};

export function EventFeed({ events, height = 220 }) {
  const ref = useRef();
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [events]);

  return (
    <div ref={ref} style={{ height, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
      {events.map(e => {
        const { Icon, color } = STATUS_META[e.status] ?? STATUS_META.ok;
        return (
          <div key={e.id} style={{
            display: 'flex', alignItems: 'flex-start', gap: 8,
            padding: '7px 10px', background: '#0a0f1a', borderRadius: 6,
            border: `1px solid ${color}22`, flexShrink: 0,
          }}>
            <Icon size={13} color={color} style={{ marginTop: 2, flexShrink: 0 }} />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 2 }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#475569' }}>{e.ts}</span>
                <span style={{
                  fontSize: 10, padding: '1px 6px', borderRadius: 3, fontWeight: 700,
                  background: `${color}22`, color,
                }}>{e.type}</span>
                <span style={{ fontSize: 10, color: '#64748b' }}>{e.from} → {e.to}</span>
              </div>
              <div style={{ fontSize: 12, color: '#94a3b8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.msg}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
