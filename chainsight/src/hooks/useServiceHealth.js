import { useState, useEffect, useCallback } from 'react';
import { healthApi } from '../api/client';
import { SERVICES }  from '../data';

export function useServiceHealth() {
  // Build initial state from static data
  const initial = SERVICES.reduce((acc, s) => {
    acc[s.id] = { health: 'healthy', pods: s.pods };
    return acc;
  }, {});

  const [services, setServices] = useState(
    SERVICES.map(s => ({ ...s, health: 'healthy' }))
  );

  // Override a single service (used by fault demo)
  const setServiceHealth = useCallback((id, health, pods) => {
    setServices(prev =>
      prev.map(s => s.id === id ? { ...s, health, pods: pods ?? s.pods } : s)
    );
  }, []);

  // Poll real API if available, fall back to mock state gracefully
  useEffect(() => {
    let alive = true;
    async function poll() {
      try {
        const res = await healthApi.services();
        if (!alive) return;
        setServices(prev =>
          prev.map(s => ({
            ...s,
            health: res.data?.[s.id] ?? s.health,
          }))
        );
      } catch {
        // Backend not reachable — keep mock state, no crash
      }
    }
    poll();
    const t = setInterval(poll, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  return { services, setServiceHealth };
}
