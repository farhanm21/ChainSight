import React from 'react';
import { ChevronRight } from 'lucide-react';
import { Card, CardTitle, SectionHeader } from '../components/ui';
import { ArchDiagram } from '../components/ArchDiagram';
import { ARCH_LAYERS, CI_STEPS } from '../data';
import { Network, Server, MessageSquare, Database, Lock, GitBranch } from 'lucide-react';

const LAYER_ICONS = { Compute: Server, Messaging: MessageSquare, Data: Database, Security: Lock };

export function ArchPage() {
  return (
    <div>
      <SectionHeader title="System Architecture" sub="Cloud-native microservices on AWS EKS — event-driven via SQS + SNS" />

      <Card style={{ marginBottom: 16 }}>
        <CardTitle icon={Network} color="#3b82f6">Service Topology — AWS EKS Cluster</CardTitle>
        <ArchDiagram />
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        {ARCH_LAYERS.map(layer => {
          const Icon = LAYER_ICONS[layer.title];
          return (
            <Card key={layer.title}>
              <CardTitle icon={Icon} color={layer.color}>{layer.title} Layer</CardTitle>
              {layer.items.map(item => (
                <div key={item} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, fontSize: 12, color: '#64748b' }}>
                  <div style={{ width: 5, height: 5, borderRadius: '50%', background: layer.color, flexShrink: 0 }} />
                  {item}
                </div>
              ))}
            </Card>
          );
        })}
      </div>

      <Card>
        <CardTitle icon={GitBranch} color="#f59e0b">CI/CD Pipeline — GitHub Actions → ECR → EKS</CardTitle>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
          {CI_STEPS.map((step, i) => (
            <React.Fragment key={step}>
              <div style={{
                background: '#0a0f1a', border: '1px solid #1a2332', borderRadius: 6,
                padding: '8px 12px', flexShrink: 0, fontSize: 12,
                color: i === CI_STEPS.length - 1 ? '#10b981' : '#64748b',
                borderColor: i === CI_STEPS.length - 1 ? '#10b98133' : '#1a2332',
              }}>{step}</div>
              {i < CI_STEPS.length - 1 && <ChevronRight size={14} color="#334155" style={{ flexShrink: 0 }} />}
            </React.Fragment>
          ))}
        </div>
      </Card>
    </div>
  );
}
