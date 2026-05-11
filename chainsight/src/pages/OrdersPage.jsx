import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, CardTitle, Badge, SectionHeader, DataTable } from '../components/ui';
import { ORDERS } from '../data';

const COLUMNS = [
  { key: 'id',       label: 'Order ID',  style: { color: '#3b82f6', fontFamily: 'var(--font-mono)' } },
  { key: 'sku',      label: 'SKU',       style: { color: '#475569', fontFamily: 'var(--font-mono)', fontSize: 11 } },
  { key: 'qty',      label: 'Qty',       style: { color: '#94a3b8' }, render: v => v.toLocaleString() },
  { key: 'supplier', label: 'Supplier',  style: { color: '#64748b' } },
  { key: 'status',   label: 'Status',    render: v => <Badge status={v} /> },
  { key: 'eta',      label: 'ETA',       style: { color: '#475569', fontFamily: 'var(--font-mono)' } },
];

const FLOW = [
  { label: 'Order API',    color: '#f59e0b' },
  { label: 'SQS Queue',   color: '#0ea5e9' },
  { label: 'Inventory',   color: '#10b981' },
  { label: 'SNS Topic',   color: '#8b5cf6' },
  { label: 'Notify',      color: '#ec4899' },
  { label: 'Analytics',   color: '#06b6d4' },
];

const SUMMARY = [
  { label: 'Pending',   count: 1, color: '#94a3b8' },
  { label: 'Approved',  count: 1, color: '#10b981' },
  { label: 'Shipped',   count: 1, color: '#0ea5e9' },
  { label: 'Delivered', count: 1, color: '#7c3aed' },
];

export function OrdersPage() {
  return (
    <div>
      <SectionHeader title="Order Processing" sub="Purchase orders — DynamoDB backend, SQS async queue decoupling" />

      {/* Summary pills */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        {SUMMARY.map(s => (
          <div key={s.label} style={{
            flex: 1, minWidth: 110, background: '#111827',
            border: `1px solid ${s.color}33`, borderRadius: 10,
            padding: '14px 16px', textAlign: 'center',
          }}>
            <div style={{ fontSize: 30, fontWeight: 800, color: s.color }}>{s.count}</div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <Card style={{ padding: 0, overflow: 'hidden', borderRadius: 12, marginBottom: 16 }}>
        <DataTable columns={COLUMNS} rows={ORDERS} />
      </Card>

      {/* Async flow */}
      <Card>
        <CardTitle>Async SQS Order Flow</CardTitle>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
          {FLOW.map((s, i) => (
            <React.Fragment key={s.label}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                <div style={{
                  width: 46, height: 46, borderRadius: 10,
                  background: `${s.color}22`, border: `1px solid ${s.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, color: s.color, fontWeight: 700,
                }}>{s.label.slice(0, 4)}</div>
                <span style={{ fontSize: 11, color: '#475569', textAlign: 'center', maxWidth: 60 }}>{s.label}</span>
              </div>
              {i < FLOW.length - 1 && <ChevronRight size={18} color="#334155" style={{ flexShrink: 0 }} />}
            </React.Fragment>
          ))}
        </div>
        <p style={{ marginTop: 12, fontSize: 12, color: '#334155', lineHeight: 1.7 }}>
          Orders publish to SQS → Inventory consumes asynchronously → SNS fan-out triggers Notification + Analytics simultaneously. Zero direct service coupling — if any downstream service is down, orders queue safely.
        </p>
      </Card>
    </div>
  );
}
