import React from 'react';
import { Truck, AlertTriangle } from 'lucide-react';
import { Card, Badge, ProgressBar, SectionHeader } from '../components/ui';
import { TRUCKS } from '../data';

export function LogisticsPage() {
  return (
    <div>
      <SectionHeader title="Logistics & Cold Chain" sub="Real-time fleet telemetry — SNS alerts on temperature violations" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {TRUCKS.map(t => {
          const isAlert = t.status === 'alert';
          const delta   = (t.temp - t.target).toFixed(1);
          const barColor = isAlert ? '#ef4444' : '#0ea5e9';
          return (
            <Card key={t.id} accent={isAlert ? '#ef444433' : '#1a2332'}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{
                  width: 46, height: 46, borderRadius: 10, flexShrink: 0,
                  background: `${barColor}22`, border: `1px solid ${barColor}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Truck size={24} color={barColor} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{t.id}</span>
                    <Badge status={t.status} />
                  </div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 3 }}>{t.route} · Driver: {t.driver}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 26, fontWeight: 800, color: isAlert ? '#ef4444' : '#10b981', fontFamily: 'var(--font-mono)', letterSpacing: '-0.04em' }}>
                    {t.temp}°C
                  </div>
                  <div style={{ fontSize: 11, color: '#334155' }}>Target: {t.target}°C</div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: isAlert ? 10 : 0 }}>
                <span style={{ fontSize: 11, color: '#334155', flexShrink: 0 }}>Route progress</span>
                <ProgressBar pct={t.progress} color={barColor} />
                <span style={{ fontSize: 11, color: '#475569', fontFamily: 'var(--font-mono)', flexShrink: 0 }}>{t.progress}%</span>
              </div>

              {isAlert && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '8px 12px', background: '#ef444411',
                  borderRadius: 6, border: '1px solid #ef444422',
                  fontSize: 12, color: '#fca5a5',
                }}>
                  <AlertTriangle size={14} color="#ef4444" style={{ flexShrink: 0 }} />
                  SNS alert dispatched — delta {delta > 0 ? '+' : ''}{delta}°C above safe threshold. Warehouse manager notified.
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
