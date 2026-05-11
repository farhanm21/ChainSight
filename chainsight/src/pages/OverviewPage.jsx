import React from 'react';
import { Package, ClipboardList, Truck, TrendingUp, Activity } from 'lucide-react';
import { MetricCard, Card, CardTitle, SectionHeader, LiveDot } from '../components/ui';
import { EventFeed } from '../components/EventFeed';

const ALERTS = [
  { icon: '❄️', color: '#ef4444', title: 'Cold Chain Breach — TRK-077', desc: 'Temperature +1.8°C above threshold on SIN→JKT route. SNS alert dispatched to warehouse manager.', ts: '09:00:04' },
  { icon: '📦', color: '#f59e0b', title: 'Low Stock — SKU-ICE-003',      desc: 'Ice Cream 500ml at 42 units (min: 200). Procurement PO-4821 raised automatically via SQS trigger.', ts: '09:00:02' },
  { icon: '📦', color: '#f59e0b', title: 'Low Stock — SKU-TEA-005',      desc: 'Black Tea 100g at 95 units (min: 250). Reorder pending procurement approval.', ts: '09:00:08' },
];

export function OverviewPage({ events, services }) {
  return (
    <div>
      <SectionHeader title="Supply Chain Overview" sub="Real-time visibility across all 8 microservices — AWS EKS, ap-southeast-1" />

      {/* Metrics */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        <MetricCard label="Active SKUs"    value="6,841" unit="units"  color="#10b981" icon={Package}      sub="↑ 3.2% vs last week" />
        <MetricCard label="Open Orders"    value="47"    unit="POs"    color="#f59e0b" icon={ClipboardList} sub="12 pending approval" />
        <MetricCard label="Active Trucks"  value="24"    unit="routes" color="#0ea5e9" icon={Truck}         sub="1 cold chain alert" />
        <MetricCard label="Forecast Acc."  value="94.1"  unit="%"      color="#8b5cf6" icon={TrendingUp}    sub="Q4 model v3.2" />
      </div>

      {/* Event feed + health */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
        <Card>
          <CardTitle icon={Activity} color="#10b981" right={<LiveDot />}>Event Bus — Live Feed</CardTitle>
          <EventFeed events={events} />
        </Card>

        <Card>
          <CardTitle>Service Health</CardTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {services.map(s => (
              <div key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '8px 10px', background: '#0a0f1a', borderRadius: 6,
                border: `1px solid ${s.health === 'down' ? '#ef444433' : s.health === 'recovering' ? '#f59e0b33' : '#1a2332'}`,
              }}>
                <span style={{ fontSize: 13, color: s.color }}>●</span>
                <span style={{ fontSize: 12, color: '#94a3b8', flex: 1, fontWeight: 500 }}>{s.name}</span>
                <span style={{ fontSize: 10, color: '#475569', fontFamily: 'var(--font-mono)' }}>{s.pods} pod{s.pods !== 1 ? 's' : ''}</span>
                <span style={{
                  width: 7, height: 7, borderRadius: '50%', flexShrink: 0,
                  background: s.health === 'healthy' ? '#10b981' : s.health === 'down' ? '#ef4444' : '#f59e0b',
                  boxShadow: `0 0 6px ${s.health === 'healthy' ? '#10b981' : s.health === 'down' ? '#ef4444' : '#f59e0b'}`,
                  display: 'inline-block',
                }} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Alerts */}
      <Card>
        <CardTitle>⚠ Active Alerts</CardTitle>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {ALERTS.map((a, i) => (
            <div key={i} style={{
              display: 'flex', gap: 12, padding: '12px', background: '#0a0f1a',
              borderRadius: 8, border: `1px solid ${a.color}22`,
            }}>
              <span style={{ fontSize: 20, flexShrink: 0, marginTop: 2 }}>{a.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#f1f5f9' }}>{a.title}</div>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>{a.desc}</div>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: '#334155', flexShrink: 0, marginTop: 2 }}>{a.ts}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
