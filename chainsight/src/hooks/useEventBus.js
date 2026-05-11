import { useState, useEffect, useRef } from 'react';
import { SEED_EVENTS } from '../data';

const RANDOM_EVENTS = [
  { from: 'orders',      to: 'inventory',   type: 'ORDER_PLACED',  msg: 'New order placed SKU-{n}',                    status: 'ok'   },
  { from: 'inventory',   to: 'notify',      type: 'STOCK_CHECK',   msg: 'Stock check passed — WH-SIN-01',              status: 'ok'   },
  { from: 'procurement', to: 'orders',      type: 'QUOTE_RECEIVED',msg: 'Supplier quote received — lead time 3d',       status: 'ok'   },
  { from: 'analytics',   to: 'forecast',    type: 'DATA_SYNC',     msg: 'Telemetry batch synced to S3',                status: 'ok'   },
  { from: 'logistics',   to: 'notify',      type: 'MILESTONE',     msg: 'Shipment milestone reached — TRK-082',        status: 'ok'   },
  { from: 'forecast',    to: 'procurement', type: 'DEMAND_SIGNAL', msg: 'Seasonal demand spike detected — SKU-{n}',   status: 'warn' },
];

function nowTs() {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()]
    .map(n => String(n).padStart(2, '0')).join(':');
}

export function useEventBus(maxEvents = 40) {
  const [events, setEvents] = useState(SEED_EVENTS);
  const idRef = useRef(100);

  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() > 0.45) return;
      const template = RANDOM_EVENTS[Math.floor(Math.random() * RANDOM_EVENTS.length)];
      const sku = 'SKU-' + String(Math.floor(Math.random() * 999)).padStart(3, '0');
      const event = {
        id: idRef.current++,
        ts: nowTs(),
        from: template.from,
        to: template.to,
        type: template.type,
        msg: template.msg.replace('{n}', sku),
        status: template.status,
      };
      setEvents(prev => [...prev.slice(-(maxEvents - 1)), event]);
    }, 3000);
    return () => clearInterval(interval);
  }, [maxEvents]);

  function injectEvent(event) {
    setEvents(prev => [...prev.slice(-(maxEvents - 1)), { id: idRef.current++, ts: nowTs(), ...event }]);
  }

  return { events, injectEvent };
}
