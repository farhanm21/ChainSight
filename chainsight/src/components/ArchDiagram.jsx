import React from 'react';

const NODES = [
  { id: 'auth',        label: 'Auth',      sub: 'Cognito',    color: '#7c3aed', cx: 350, cy: 72  },
  { id: 'notify',      label: 'Notify',    sub: 'SNS',        color: '#ec4899', cx: 350, cy: 308 },
  { id: 'inventory',   label: 'Inventory', sub: 'RDS',        color: '#10b981', cx: 130, cy: 190 },
  { id: 'orders',      label: 'Orders',    sub: 'DynamoDB',   color: '#f59e0b', cx: 570, cy: 190 },
  { id: 'procurement', label: 'Procure',   sub: 'RDS',        color: '#0ea5e9', cx: 175, cy: 72  },
  { id: 'logistics',   label: 'Logistics', sub: 'DynamoDB',   color: '#ef4444', cx: 525, cy: 72  },
  { id: 'forecast',    label: 'Forecast',  sub: 'SageMaker',  color: '#8b5cf6', cx: 175, cy: 308 },
  { id: 'analytics',   label: 'Analytics', sub: 'S3+Athena',  color: '#06b6d4', cx: 525, cy: 308 },
];

const EDGES = [
  ['auth','inventory'], ['auth','orders'], ['auth','procurement'],
  ['inventory','notify'], ['inventory','orders'],
  ['orders','inventory'], ['orders','logistics'],
  ['logistics','notify'], ['procurement','orders'],
  ['forecast','procurement'], ['analytics','forecast'],
];

const CX = 350, CY = 190, R = 26;

function edgePoints(a, b) {
  const dx = b.cx - a.cx, dy = b.cy - a.cy;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / dist, uy = dy / dist;
  return {
    x1: a.cx + ux * R, y1: a.cy + uy * R,
    x2: b.cx - ux * R, y2: b.cy - uy * R,
  };
}

export function ArchDiagram() {
  const nodeMap = Object.fromEntries(NODES.map(n => [n.id, n]));

  return (
    <svg viewBox="0 0 700 380" width="100%" style={{ display: 'block' }}>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5"
          markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M2 1L8 5L2 9" fill="none" stroke="#1e3a5f"
            strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </marker>
      </defs>

      {/* Edges */}
      {EDGES.map(([aId, bId], i) => {
        const a = nodeMap[aId], b = nodeMap[bId];
        if (!a || !b) return null;
        const { x1, y1, x2, y2 } = edgePoints(a, b);
        return (
          <line key={i} x1={x1} y1={y1} x2={x2} y2={y2}
            stroke="#1a2332" strokeWidth="1.2" markerEnd="url(#arrow)" />
        );
      })}

      {/* EKS center hub */}
      <circle cx={CX} cy={CY} r={42} fill="#07090f" stroke="#1e3a5f" strokeWidth="1.5" strokeDasharray="5 3" />
      <text x={CX} y={CY - 10} textAnchor="middle" fill="#38bdf8" fontSize="10" fontFamily="Syne,sans-serif" fontWeight="700">AWS EKS</text>
      <text x={CX} y={CY + 4}  textAnchor="middle" fill="#38bdf8" fontSize="9"  fontFamily="'IBM Plex Mono',monospace">Kubernetes</text>
      <text x={CX} y={CY + 16} textAnchor="middle" fill="#334155" fontSize="8"  fontFamily="Syne,sans-serif">ap-southeast-1</text>

      {/* Service nodes */}
      {NODES.map(n => (
        <g key={n.id}>
          <circle cx={n.cx} cy={n.cy} r={R} fill="#07090f" stroke={n.color} strokeWidth="1.5" />
          <circle cx={n.cx} cy={n.cy} r={R} fill={n.color} fillOpacity="0.1" />
          <text x={n.cx} y={n.cy - 4} textAnchor="middle" fill={n.color}   fontSize="9"  fontFamily="Syne,sans-serif" fontWeight="700">{n.label}</text>
          <text x={n.cx} y={n.cy + 8} textAnchor="middle" fill="#475569" fontSize="7"  fontFamily="'IBM Plex Mono',monospace">{n.sub}</text>
        </g>
      ))}

      {/* Caption */}
      <text x={CX} y={360} textAnchor="middle" fill="#334155" fontSize="9" fontFamily="Syne,sans-serif">
        SQS queues + SNS topics for async inter-service communication
      </text>
    </svg>
  );
}
