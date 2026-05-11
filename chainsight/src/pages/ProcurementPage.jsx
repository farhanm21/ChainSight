import React, { useState } from 'react';
import { ShoppingCart, Plus, CheckCircle, ChevronDown, RefreshCw } from 'lucide-react';
import { Card, CardTitle, Badge, SectionHeader, DataTable } from '../components/ui';
import { useApi, useMutation } from '../hooks/useApi';
import { purchaseOrdersApi, suppliersApi } from '../api/client';
import { ORDERS } from '../data'; // fallback mock

function StatusFlow({ current }) {
  const steps = ['DRAFT','PENDING','APPROVED','SENT','CONFIRMED','SHIPPED','DELIVERED'];
  const idx = steps.indexOf(current?.toUpperCase());
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, overflowX: 'auto', paddingBottom: 4 }}>
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <div style={{
            padding: '4px 10px', borderRadius: 6, fontSize: 10, fontWeight: 700,
            background: i < idx ? '#10b98122' : i === idx ? '#3b82f622' : '#0a0f1a',
            color: i < idx ? '#10b981' : i === idx ? '#3b82f6' : '#334155',
            border: `1px solid ${i < idx ? '#10b98133' : i === idx ? '#3b82f633' : '#1a2332'}`,
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>{s}</div>
          {i < steps.length - 1 && (
            <div style={{ width: 12, height: 1, background: i < idx ? '#10b98144' : '#1a2332', flexShrink: 0 }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}

function NewPOModal({ suppliers, onClose, onCreated }) {
  const [supplierId, setSupplierId] = useState('');
  const [skuCode, setSkuCode]       = useState('');
  const [quantity, setQuantity]     = useState('');
  const [unitPrice, setUnitPrice]   = useState('');
  const [notes, setNotes]           = useState('');

  const { mutate, loading, error } = useMutation(
    body => purchaseOrdersApi.create(body),
    { onSuccess: onCreated }
  );

  async function submit(e) {
    e.preventDefault();
    await mutate({
      supplierId,
      lines: [{ skuCode, quantity: parseInt(quantity), unitPrice: parseFloat(unitPrice) }],
      notes,
    });
  }

  const inp = (v, onChange, type = 'text', placeholder = '') => ({
    value: v, onChange: e => onChange(e.target.value), type, placeholder, required: true,
    style: {
      width: '100%', padding: '10px 12px', borderRadius: 7,
      background: '#0a0f1a', border: '1px solid #1a2332',
      color: '#f1f5f9', fontSize: 13, fontFamily: 'var(--font-sans)',
      outline: 'none',
    },
  });

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#00000088',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{ background: '#111827', border: '1px solid #1a2332', borderRadius: 14, padding: 28, width: 460, maxWidth: '90vw' }}>
        <div style={{ fontSize: 17, fontWeight: 700, color: '#f1f5f9', marginBottom: 4 }}>New Purchase Order</div>
        <div style={{ fontSize: 13, color: '#475569', marginBottom: 22 }}>Create a PO → auto-publishes to SQS → inventory reserves stock</div>

        {error && <div style={{ padding: '9px 12px', background: '#ef444422', border: '1px solid #ef444433', borderRadius: 7, color: '#fca5a5', fontSize: 12, marginBottom: 16 }}>{error}</div>}

        <form onSubmit={submit}>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 5 }}>Supplier</div>
            <select value={supplierId} onChange={e => setSupplierId(e.target.value)} required style={{ ...inp('','()').style, appearance: 'none' }}>
              <option value="">Select supplier...</option>
              {(suppliers || []).map(s => <option key={s.id} value={s.id}>{s.name} ({s.country})</option>)}
              {!suppliers?.length && <option value="mock-sup-001">Walls SG (mock)</option>}
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 5 }}>SKU Code</div>
              <input {...inp(skuCode, setSkuCode, 'text', 'SKU-ICE-003')} />
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 5 }}>Quantity</div>
              <input {...inp(quantity, setQuantity, 'number', '500')} min="1" />
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 5 }}>Unit Price (USD)</div>
            <input {...inp(unitPrice, setUnitPrice, 'number', '10.00')} min="0" step="0.01" />
          </div>
          <div style={{ marginBottom: 22 }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, marginBottom: 5 }}>Notes</div>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Optional notes..."
              style={{ ...inp('','()').style, resize: 'vertical', minHeight: 64 }} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="button" onClick={onClose} style={{ flex: 1, padding: '11px', borderRadius: 8, border: '1px solid #1a2332', background: 'transparent', color: '#64748b', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
              Cancel
            </button>
            <button type="submit" disabled={loading} style={{ flex: 2, padding: '11px', borderRadius: 8, border: 'none', background: loading ? '#1e293b' : '#3b82f6', color: loading ? '#334155' : '#fff', fontSize: 13, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Creating...' : 'Create PO →'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

const COLUMNS = [
  { key: 'po_number',      label: 'PO Number',  render: v => <span style={{ color: '#3b82f6', fontFamily: 'var(--font-mono)', fontSize: 12 }}>{v}</span> },
  { key: 'supplier_name',  label: 'Supplier',   style: { color: '#94a3b8' } },
  { key: 'total_amount',   label: 'Value',      render: v => <span style={{ fontFamily: 'var(--font-mono)', color: '#f1f5f9' }}>${parseFloat(v || 0).toLocaleString()}</span> },
  { key: 'status',         label: 'Status',     render: v => <Badge status={v?.toLowerCase()} /> },
  { key: 'expected_date',  label: 'Expected',   render: v => <span style={{ color: '#64748b', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{v ? new Date(v).toLocaleDateString() : '—'}</span> },
  { key: 'line_count',     label: 'Lines',      style: { color: '#475569' } },
];

export function ProcurementPage() {
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter]       = useState('');

  const { data: orders,    loading: ordersLoading,    refetch: refetchOrders }    = useApi(() => purchaseOrdersApi.list(), []);
  const { data: suppliers, loading: suppliersLoading                           }  = useApi(() => suppliersApi.list(), []);
  const { data: stats                                                           }  = useApi(() => purchaseOrdersApi.stats(), [], { pollInterval: 30000 });

  const rows = (orders || ORDERS.map(o => ({ ...o, po_number: o.id, supplier_name: o.supplier, total_amount: o.qty * 10, line_count: 1 })))
    .filter(r => !filter || r.status?.toLowerCase() === filter);

  const statMap = (stats || []).reduce((acc, s) => { acc[s.status] = s; return acc; }, {});
  const summaryItems = [
    { label: 'Pending',   color: '#94a3b8', key: 'PENDING'   },
    { label: 'Approved',  color: '#10b981', key: 'APPROVED'  },
    { label: 'Shipped',   color: '#0ea5e9', key: 'SHIPPED'   },
    { label: 'Delivered', color: '#7c3aed', key: 'DELIVERED' },
  ];

  return (
    <div>
      <SectionHeader title="Procurement" sub="Purchase order lifecycle — RDS PostgreSQL, SQS async publishing to inventory" />

      {/* Summary */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
        {summaryItems.map(s => (
          <div key={s.key} onClick={() => setFilter(f => f === s.key.toLowerCase() ? '' : s.key.toLowerCase())}
            style={{ flex: 1, minWidth: 110, background: '#111827', border: `1px solid ${filter === s.key.toLowerCase() ? s.color : s.color + '33'}`, borderRadius: 10, padding: '14px 16px', textAlign: 'center', cursor: 'pointer', transition: 'all 0.2s' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: s.color }}>
              {statMap[s.key]?.count ?? rows.filter(r => r.status?.toUpperCase() === s.key).length}
            </div>
            <div style={{ fontSize: 12, color: '#475569', marginTop: 4 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
        <div style={{ fontSize: 13, color: '#475569' }}>
          {filter ? `Filtered: ${filter}` : `${rows.length} orders`}
          {filter && <button onClick={() => setFilter('')} style={{ marginLeft: 8, background: 'none', border: 'none', color: '#3b82f6', cursor: 'pointer', fontSize: 12 }}>Clear</button>}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => refetchOrders()} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid #1a2332', background: 'transparent', color: '#64748b', fontSize: 12, cursor: 'pointer' }}>
            <RefreshCw size={13} style={ordersLoading ? { animation: 'spin 1s linear infinite' } : {}} /> Refresh
          </button>
          <button onClick={() => setShowModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: '#3b82f6', color: '#fff', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
            <Plus size={14} /> New PO
          </button>
        </div>
      </div>

      {/* Table */}
      <Card style={{ padding: 0, overflow: 'hidden', marginBottom: 16, borderRadius: 12 }}>
        {ordersLoading
          ? <div style={{ padding: 32, textAlign: 'center', color: '#475569', fontSize: 13 }}>Loading orders...</div>
          : <DataTable columns={COLUMNS} rows={rows} />}
      </Card>

      {/* Suppliers */}
      <Card>
        <CardTitle icon={ShoppingCart} color="#0ea5e9">Suppliers</CardTitle>
        {suppliersLoading
          ? <div style={{ color: '#475569', fontSize: 13 }}>Loading...</div>
          : <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {(suppliers || [{ code: 'SUP-001', name: 'Walls SG', country: 'Singapore', lead_time_days: 3 }, { code: 'SUP-002', name: 'Unilever MY', country: 'Malaysia', lead_time_days: 5 }]).map(s => (
                <div key={s.code} style={{ background: '#0a0f1a', borderRadius: 8, padding: '12px 14px', border: '1px solid #1a2332' }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#f1f5f9', marginBottom: 4 }}>{s.name}</div>
                  <div style={{ display: 'flex', gap: 12 }}>
                    <span style={{ fontSize: 11, color: '#475569' }}>📍 {s.country}</span>
                    <span style={{ fontSize: 11, color: '#475569' }}>⏱ {s.lead_time_days}d lead time</span>
                  </div>
                </div>
              ))}
            </div>}
      </Card>

      {showModal && <NewPOModal suppliers={suppliers} onClose={() => setShowModal(false)} onCreated={() => { setShowModal(false); refetchOrders(); }} />}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
