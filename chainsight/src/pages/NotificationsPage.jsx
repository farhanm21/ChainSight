import React from 'react';
import { Bell, CheckCircle, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
import { Card, CardTitle, SectionHeader, LiveDot } from '../components/ui';
import { useApi, useMutation } from '../hooks/useApi';
import { notificationsApi } from '../api/client';

const SEVERITY_META = {
  CRITICAL: { color: '#ef4444', Icon: XCircle,       bg: '#ef444418' },
  WARNING:  { color: '#f59e0b', Icon: AlertTriangle,  bg: '#f59e0b18' },
  INFO:     { color: '#10b981', Icon: CheckCircle,    bg: '#10b98118' },
};

function NotificationRow({ notif, onRead }) {
  const meta = SEVERITY_META[notif.severity] ?? SEVERITY_META.INFO;
  const { Icon, color, bg } = meta;
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 12,
      padding: '13px 16px', background: notif.read ? 'transparent' : bg,
      borderBottom: '1px solid #0d1117',
      opacity: notif.read ? 0.55 : 1, transition: 'all 0.2s',
    }}>
      <Icon size={16} color={color} style={{ flexShrink: 0, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9' }}>{notif.title}</span>
          <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, fontWeight: 700, background: `${color}22`, color }}>{notif.severity}</span>
          {!notif.read && <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#3b82f6', boxShadow: '0 0 6px #3b82f6', display: 'inline-block' }} />}
        </div>
        <div style={{ fontSize: 12, color: '#64748b', marginBottom: 3 }}>{notif.message}</div>
        <div style={{ fontSize: 10, color: '#334155', fontFamily: 'var(--font-mono)' }}>
          {notif.eventType} · {new Date(notif.createdAt).toLocaleTimeString()}
        </div>
      </div>
      {!notif.read && (
        <button onClick={() => onRead(notif.id)} style={{ background: 'none', border: 'none', color: '#475569', cursor: 'pointer', fontSize: 11, flexShrink: 0, padding: '2px 6px', borderRadius: 4 }}>
          Mark read
        </button>
      )}
    </div>
  );
}

// Fallback mock notifications for when backend isn't connected
const MOCK_NOTIFS = [
  { id: '1', eventType: 'COLD_CHAIN_BREACH', severity: 'CRITICAL', title: '🧊 Cold Chain Alert — TRK-077', message: 'Truck TRK-077 on SIN→JKT: temp -18.2°C (target -20°C, delta +1.8°C)', read: false, createdAt: new Date(Date.now() - 60000).toISOString() },
  { id: '2', eventType: 'LOW_STOCK',          severity: 'WARNING',  title: '📦 Low Stock — SKU-ICE-003',   message: 'Ice Cream 500ml at 42 units (min: 200) in WH-SIN-01', read: false, createdAt: new Date(Date.now() - 120000).toISOString() },
  { id: '3', eventType: 'ORDER_CREATED',       severity: 'INFO',     title: '🛒 New Order — PO-4821',        message: 'Purchase order PO-4821 raised for supplier Walls SG', read: true,  createdAt: new Date(Date.now() - 300000).toISOString() },
  { id: '4', eventType: 'LOW_STOCK',           severity: 'WARNING',  title: '📦 Low Stock — SKU-TEA-005',   message: 'Black Tea 100g at 95 units (min: 250) in WH-SIN-01', read: false, createdAt: new Date(Date.now() - 480000).toISOString() },
  { id: '5', eventType: 'SHIPMENT_DELIVERED',  severity: 'INFO',     title: '🚚 Delivered — TRK-082',        message: 'Truck TRK-082 completed KUL→BKK route', read: true,  createdAt: new Date(Date.now() - 900000).toISOString() },
];

export function NotificationsPage() {
  const { data, loading, error, refetch } = useApi(
    () => notificationsApi.list({ limit: 100 }),
    [],
    { pollInterval: 10000 }
  );
  const { data: statsData } = useApi(() => notificationsApi.stats(), [], { pollInterval: 15000 });

  const { mutate: markRead } = useMutation(
    id => notificationsApi.markRead(id),
    { onSuccess: refetch }
  );

  const notifications = data ?? MOCK_NOTIFS;
  const stats = statsData ?? { unread: 2, bySeverity: { CRITICAL: 1, WARNING: 2, INFO: 2 } };

  const severityOrder = { CRITICAL: 0, WARNING: 1, INFO: 2 };
  const sorted = [...notifications].sort((a, b) => {
    if (!a.read && b.read) return -1;
    if (a.read && !b.read) return 1;
    return (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9);
  });

  return (
    <div>
      <SectionHeader title="Notifications" sub="Real-time alert stream — SNS fan-out → SQS → notifications-service" />

      {/* Stats */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        {[
          { label: 'Unread',    value: stats.unread,                        color: '#3b82f6' },
          { label: 'Critical',  value: stats.bySeverity?.CRITICAL ?? 0,     color: '#ef4444' },
          { label: 'Warning',   value: stats.bySeverity?.WARNING  ?? 0,     color: '#f59e0b' },
          { label: 'Info',      value: stats.bySeverity?.INFO     ?? 0,     color: '#10b981' },
        ].map(s => (
          <div key={s.label} style={{ flex: 1, minWidth: 100, background: '#111827', border: `1px solid ${s.color}33`, borderRadius: 10, padding: '14px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>{s.value}</div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Feed */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #1a2332', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={15} color="#ec4899" />
            <span style={{ fontSize: 13, fontWeight: 600, color: '#94a3b8' }}>Alert Stream</span>
            <LiveDot />
          </div>
          <button onClick={() => refetch()} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: '1px solid #1a2332', borderRadius: 6, color: '#64748b', fontSize: 11, padding: '4px 10px', cursor: 'pointer' }}>
            <RefreshCw size={11} style={loading ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
          </button>
        </div>
        {loading && !data
          ? <div style={{ padding: 32, textAlign: 'center', color: '#475569', fontSize: 13 }}>Loading notifications...</div>
          : sorted.length === 0
            ? <div style={{ padding: 32, textAlign: 'center', color: '#475569', fontSize: 13 }}>No notifications yet</div>
            : sorted.map(n => <NotificationRow key={n.id} notif={n} onRead={markRead} />)
        }
      </Card>

      {/* Architecture note */}
      <div style={{ marginTop: 16, padding: '14px 16px', background: '#111827', border: '1px solid #1a2332', borderRadius: 10, fontSize: 12, color: '#334155', lineHeight: 1.7 }}>
        <strong style={{ color: '#475569' }}>How it works:</strong> logistics-service detects a cold chain breach → publishes to SNS → SQS fan-out → notifications-service consumes the queue → stores alert → this page polls <code style={{ fontFamily: 'var(--font-mono)', color: '#3b82f6' }}>GET /api/v1/notifications</code> every 10s
      </div>
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
