import React from 'react';
import {
  ShieldCheck, ShoppingCart, Package, ClipboardList,
  Truck, TrendingUp, Bell, BarChart2,
} from 'lucide-react';
import { Card, Badge, ProgressBar, SectionHeader } from '../components/ui';

const ICON_MAP = { ShieldCheck, ShoppingCart, Package, ClipboardList, Truck, TrendingUp, Bell, BarChart2 };

export function ServicesPage({ services }) {
  return (
    <div>
      <SectionHeader title="Microservices" sub="8 independently deployable services on Amazon EKS — each with its own database and scaling policy" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {services.map(s => {
          const Icon = ICON_MAP[s.icon];
          const cpu = 20 + Math.floor(Math.random() * 45);
          return (
            <Card key={s.id} accent={`${s.color}33`}>
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 10, flexShrink: 0,
                  background: `${s.color}22`, border: `1px solid ${s.color}44`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {Icon && <Icon size={22} color={s.color} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#f1f5f9' }}>{s.name} Service</div>
                  <div style={{ fontSize: 12, color: '#475569', marginTop: 2 }}>{s.desc}</div>
                </div>
                <Badge status={s.health} />
              </div>

              {/* KV grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
                {[['Database', s.db], ['Protocol', s.tech], ['Pods', `${s.pods} running`], ['Region', 'ap-southeast-1']].map(([k, v]) => (
                  <div key={k} style={{ background: '#0a0f1a', borderRadius: 6, padding: '8px 10px' }}>
                    <div style={{ fontSize: 9, color: '#334155', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 2 }}>{k}</div>
                    <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'var(--font-mono)' }}>{v}</div>
                  </div>
                ))}
              </div>

              {/* CPU bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ fontSize: 11, color: '#334155' }}>CPU utilisation</span>
                  <span style={{ fontSize: 11, color: '#475569', fontFamily: 'var(--font-mono)' }}>{cpu}%</span>
                </div>
                <ProgressBar pct={cpu} color={s.color} />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
