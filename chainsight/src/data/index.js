export const SERVICES = [
  // { id: 'auth',        name: 'Auth',        icon: 'ShieldCheck',  color: '#7c3aed', desc: 'Identity & RBAC',       db: 'AWS Cognito',      tech: 'JWT / OAuth2',    pods: 2 },
  // { id: 'procurement', name: 'Procurement', icon: 'ShoppingCart', color: '#0ea5e9', desc: 'PO Management',         db: 'RDS PostgreSQL',   tech: 'REST / SQS',      pods: 2 },
  // { id: 'inventory',   name: 'Inventory',   icon: 'Package',      color: '#10b981', desc: 'Stock Visibility',      db: 'RDS PostgreSQL',   tech: 'REST / SNS',      pods: 3 },
  // { id: 'orders',      name: 'Orders',      icon: 'ClipboardList',color: '#f59e0b', desc: 'Order Processing',      db: 'DynamoDB',         tech: 'REST / SQS',      pods: 3 },
  // { id: 'logistics',   name: 'Logistics',   icon: 'Truck',        color: '#ef4444', desc: 'Cold Chain Monitor',    db: 'DynamoDB',         tech: 'REST / SNS',      pods: 2 },
  // { id: 'forecast',    name: 'Forecast',    icon: 'TrendingUp',   color: '#8b5cf6', desc: 'Demand Prediction',     db: 'Amazon Forecast',  tech: 'ML / SageMaker',  pods: 1 },
  // { id: 'notify',      name: 'Notify',      icon: 'Bell',         color: '#ec4899', desc: 'Alert Engine',          db: 'SNS Topics',       tech: 'Email / SMS',     pods: 2 },
  // { id: 'analytics',   name: 'Analytics',   icon: 'BarChart2',    color: '#06b6d4', desc: 'BI & Reporting',        db: 'S3 + Athena',      tech: 'Query / Stream',  pods: 2 },
];

export const SKUS = [
  // { sku: 'SKU-ICE-003', name: 'Ice Cream 500ml',  stock: 42,   min: 200, status: 'critical', location: 'WH-SIN-01' },
  // { sku: 'SKU-SPF-012', name: 'Sunscreen SPF50',  stock: 1840, min: 500, status: 'ok',       location: 'WH-JKT-02' },
  // { sku: 'SKU-DET-008', name: 'Detergent 2kg',    stock: 380,  min: 400, status: 'warn',     location: 'WH-KUL-01' },
  // { sku: 'SKU-SMP-021', name: 'Shampoo 300ml',    stock: 2310, min: 600, status: 'ok',       location: 'WH-BKK-03' },
  // { sku: 'SKU-TEA-005', name: 'Black Tea 100g',   stock: 95,   min: 250, status: 'critical', location: 'WH-SIN-01' },
  // { sku: 'SKU-MRG-014', name: 'Margarine 500g',   stock: 720,  min: 300, status: 'ok',       location: 'WH-JKT-02' },
];

export const ORDERS = [
  // { id: 'PO-4821', sku: 'SKU-ICE-003', qty: 500,  supplier: 'Walls SG',    status: 'approved',  eta: '2d' },
  // { id: 'PO-4822', sku: 'SKU-TEA-005', qty: 1000, supplier: 'Unilever MY', status: 'pending',   eta: '5d' },
  // { id: 'PO-4820', sku: 'SKU-DET-008', qty: 800,  supplier: 'Unilever ID', status: 'shipped',   eta: '1d' },
  // { id: 'PO-4819', sku: 'SKU-SPF-012', qty: 2000, supplier: "Pond's TH",   status: 'delivered', eta: '—'  },
];

export const TRUCKS = [
  // { id: 'TRK-077', route: 'SIN→JKT', temp: -18.2, target: -20, status: 'alert', driver: 'Ali B.',   progress: 68 },
  // { id: 'TRK-082', route: 'KUL→BKK', temp: -19.8, target: -20, status: 'ok',    driver: 'Siti R.',  progress: 34 },
  // { id: 'TRK-091', route: 'JKT→SIN', temp:  22.1, target:  25, status: 'ok',    driver: 'Budi S.',  progress: 81 },
  // { id: 'TRK-056', route: 'BKK→KUL', temp: -20.1, target: -20, status: 'ok',    driver: 'Nong K.',  progress: 12 },
];

export const SEED_EVENTS = [
  // { id: 1, ts: '09:00:01', from: 'orders',      to: 'inventory',   type: 'ORDER_PLACED',   msg: 'PO-4821 placed for 500 units SKU-ICE-003',          status: 'ok'   },
  // { id: 2, ts: '09:00:02', from: 'inventory',   to: 'notify',      type: 'LOW_STOCK',      msg: 'SKU-ICE-003 below threshold (42 units remaining)',  status: 'warn' },
  // { id: 3, ts: '09:00:03', from: 'procurement', to: 'orders',      type: 'PO_APPROVED',    msg: 'Supplier Unilever-SG approved PO-4821',             status: 'ok'   },
  // { id: 4, ts: '09:00:04', from: 'logistics',   to: 'notify',      type: 'COLD_CHAIN',     msg: 'ALERT: temp spike +1.8°C on Truck TRK-077',        status: 'err'  },
  // { id: 5, ts: '09:00:05', from: 'forecast',    to: 'procurement', type: 'DEMAND_SIGNAL',  msg: 'Q4 spike +34% predicted for SKU-SPF-012',          status: 'ok'   },
  // { id: 6, ts: '09:00:06', from: 'analytics',   to: 'forecast',    type: 'DATA_SYNC',      msg: 'Order telemetry batch pushed to S3',               status: 'ok'   },
];

export const ARCH_LAYERS = [
  // {
  //   title: 'Compute', icon: 'Server', color: '#3b82f6',
  //   items: ['Amazon EKS (Kubernetes)', 'Horizontal Pod Autoscaler', 'Multi-AZ node groups', 'ECR container registry'],
  // },
  // {
  //   title: 'Messaging', icon: 'MessageSquare', color: '#8b5cf6',
  //   items: ['Amazon SQS (async queues)', 'Amazon SNS (fan-out topics)', 'Dead letter queues (DLQ)', 'Event-driven decoupling'],
  // },
  // {
  //   title: 'Data', icon: 'Database', color: '#10b981',
  //   items: ['RDS PostgreSQL (transactional)', 'DynamoDB (high-speed reads)', 'S3 + Athena (analytics)', 'Amazon Forecast (ML)'],
  // },
  // {
  //   title: 'Security', icon: 'Lock', color: '#ec4899',
  //   items: ['AWS Cognito (RBAC)', 'API Gateway JWT validation', 'IAM roles per microservice', 'VPC private subnets'],
  // },
];

export const CI_STEPS = [
  // 'Push to main', 'Run tests', 'Build Docker image', 'Push to ECR', 'kubectl rollout', 'Zero-downtime ✓',
];

export const FAULT_STEPS = [
  // { step: 1, color: '#ef4444', label: 'Pod killed',           desc: 'kubectl delete pod inventory-7d9f8b — simulating failure' },
  // { step: 2, color: '#f59e0b', label: 'Orders queued in SQS', desc: 'Inventory unreachable — messages held safely in SQS queue' },
  // { step: 3, color: '#f59e0b', label: 'K8s detects failure',  desc: 'Liveness probe fails — scheduler triggers automatic pod restart' },
  // { step: 4, color: '#10b981', label: 'Service restored',     desc: 'New pod healthy — SQS backlog drained, all orders processed' },
  // { step: 5, color: '#10b981', label: 'Full recovery',        desc: 'Zero messages lost · Zero data corruption · Zero manual intervention' },
];
