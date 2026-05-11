import React from 'react';
import { HeartPulse, CheckCircle, AlertTriangle, RefreshCw, XCircle, Check, Activity } from 'lucide-react';
import { Card, CardTitle, SectionHeader, LiveDot } from '../components/ui';
import { EventFeed } from '../components/EventFeed';
import { FAULT_STEPS } from '../data';

const STEP_ICONS = [XCircle, AlertTriangle, RefreshCw, CheckCircle, Check];

const PROVES = [
  'Messages never lost — SQS durability guarantee',
  'Zero cascade failure to other services',
  'Kubernetes auto-healing via liveness probes',
  'No manual operator intervention required',
  'Full audit trail preserved in event log',
];

const AWS_SERVICES = [
  ['Amazon EKS',   'Kubernetes pod scheduling & automatic restart'],
  ['Amazon SQS',   'Message queue — holds orders during outage'],
  ['CloudWatch',   'Liveness probe monitoring & alerting'],
  ['IAM',          'Service-to-service auth maintained throughout'],
  ['ECR',          'New container image pulled on pod restart'],
];

export function FaultDemoPage({ events, running, step, onRun }) {
  return (
    <div>
      <SectionHeader title="Fault Tolerance Demo" sub="Simulate a pod failure — watch Kubernetes self-heal and SQS drain the backlog automatically" />

      {/* Trigger */}
      <Card accent="#ef444433" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 50, height: 50, borderRadius: 10, background: '#ef444422', border: '1px solid #ef444444', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <HeartPulse size={26} color="#ef4444" />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#f1f5f9' }}>Kubernetes Self-Healing Simulation</div>
            <div style={{ fontSize: 12, color: '#64748b', marginTop: 3 }}>Kill the Inventory Service pod — orders queue in SQS, pod auto-restarts, backlog drains automatically</div>
          </div>
        </div>
        <button
          onClick={onRun}
          disabled={running}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '11px 22px', border: 'none', borderRadius: 8,
            background: running ? '#1e293b' : '#ef4444',
            color: running ? '#334155' : '#fff',
            fontWeight: 700, fontSize: 13, cursor: running ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s', letterSpacing: '0.02em',
          }}
        >
          {running
            ? <><RefreshCw size={16} style={{ animation: 'spin 1s linear infinite' }} />Simulation running...</>
            : <>▶ Run Fault Simulation</>}
        </button>
      </Card>

      {/* Timeline */}
      <Card style={{ marginBottom: 16 }}>
        <CardTitle>Recovery Timeline</CardTitle>
        <div>
          {FAULT_STEPS.map(({ step: s, color, label, desc }, idx) => {
            const active  = step >= s;
            const current = step === s;
            const Icon    = STEP_ICONS[idx];
            return (
              <div key={s} style={{ display: 'flex', gap: 12, paddingBottom: 16 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
                  <div style={{
                    width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: `2px solid ${active ? color : '#1a2332'}`,
                    background: active ? `${color}20` : '#0a0f1a',
                    boxShadow: current ? `0 0 12px ${color}` : 'none',
                    transition: 'all 0.4s',
                  }}>
                    <Icon size={13} color={active ? color : '#334155'} />
                  </div>
                  {idx < FAULT_STEPS.length - 1 && (
                    <div style={{ width: 1, flex: 1, background: active ? `${color}44` : '#1a2332', marginTop: 3, minHeight: 16, transition: 'background 0.4s' }} />
                  )}
                </div>
                <div style={{ paddingTop: 4 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: active ? '#f1f5f9' : '#334155', transition: 'color 0.4s' }}>{label}</div>
                  <div style={{ fontSize: 12, color: active ? '#64748b' : '#1e293b', marginTop: 2, transition: 'color 0.4s' }}>{desc}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Live log */}
      <Card style={{ marginBottom: 16 }}>
        <CardTitle icon={Activity} color="#10b981" right={<LiveDot />}>Live Recovery Log</CardTitle>
        <EventFeed events={events} height={200} />
      </Card>

      {/* Proof + AWS */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        <Card>
          <CardTitle>What this proves</CardTitle>
          {PROVES.map(p => (
            <div key={p} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 8, fontSize: 12, color: '#64748b' }}>
              <CheckCircle size={14} color="#10b981" style={{ flexShrink: 0, marginTop: 1 }} />
              {p}
            </div>
          ))}
        </Card>
        <Card>
          <CardTitle>AWS services involved</CardTitle>
          {AWS_SERVICES.map(([svc, desc]) => (
            <div key={svc} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 12, color: '#3b82f6', fontFamily: 'var(--font-mono)', flexShrink: 0, minWidth: 110 }}>{svc}</span>
              <span style={{ fontSize: 12, color: '#475569' }}>{desc}</span>
            </div>
          ))}
        </Card>
      </div>

      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
