import { useState, useRef, useCallback } from 'react';

export function useFaultDemo(injectEvent, setServiceHealth) {
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const timers = useRef([]);

  const clear = () => timers.current.forEach(clearTimeout);

  const run = useCallback(() => {
    if (running) return;
    clear();
    setRunning(true);
    setStep(1);
    setServiceHealth('inventory', 'down', 0);
    injectEvent({ from: 'k8s', to: 'inventory', type: 'POD_KILLED', msg: 'kubectl delete pod inventory-7d9f8b — simulating failure', status: 'err' });

    timers.current.push(setTimeout(() => {
      setStep(2);
      injectEvent({ from: 'orders', to: 'sqs', type: 'ORDER_QUEUED', msg: 'PO-4830 queued in SQS — inventory unreachable', status: 'warn' });
      injectEvent({ from: 'orders', to: 'sqs', type: 'ORDER_QUEUED', msg: 'PO-4831 queued in SQS — inventory unreachable', status: 'warn' });
    }, 1800));

    timers.current.push(setTimeout(() => {
      setStep(3);
      setServiceHealth('inventory', 'recovering', 1);
      injectEvent({ from: 'k8s', to: 'inventory', type: 'POD_RESTART', msg: 'Liveness probe failed — Kubernetes restarting pod', status: 'warn' });
    }, 4000));

    timers.current.push(setTimeout(() => {
      setStep(4);
      setServiceHealth('inventory', 'healthy', 2);
      injectEvent({ from: 'inventory', to: 'sqs',    type: 'SERVICE_UP',     msg: 'Inventory service healthy — draining SQS backlog', status: 'ok' });
      injectEvent({ from: 'inventory', to: 'orders', type: 'QUEUE_DRAINED',  msg: 'PO-4830, PO-4831 processed from SQS backlog',      status: 'ok' });
    }, 7000));

    timers.current.push(setTimeout(() => {
      setStep(5);
      injectEvent({ from: 'inventory', to: 'notify', type: 'STOCK_RECONCILED', msg: 'Inventory reconciled — zero data loss confirmed', status: 'ok' });
    }, 8500));

    timers.current.push(setTimeout(() => {
      setRunning(false);
      setStep(0);
    }, 11000));
  }, [running, injectEvent, setServiceHealth]);

  return { running, step, run };
}
