import React, { useState } from 'react';
import './styles/global.css';
import { AuthProvider, useAuth }    from './context/AuthContext';
import { Sidebar }                  from './components/Sidebar';
import { LoginPage }                from './pages/LoginPage';
import { OverviewPage }             from './pages/OverviewPage';
import { ServicesPage }             from './pages/ServicesPage';
import { InventoryPage }            from './pages/InventoryPage';
import { OrdersPage }               from './pages/OrdersPage';
import { ProcurementPage }          from './pages/ProcurementPage';
import { LogisticsPage }            from './pages/LogisticsPage';
import { NotificationsPage }        from './pages/NotificationsPage';
import { ArchPage }                 from './pages/ArchPage';
import { FaultDemoPage }            from './pages/FaultDemoPage';
import { useEventBus }              from './hooks/useEventBus';
import { useFaultDemo }             from './hooks/useFaultDemo';
import { useServiceHealth }         from './hooks/useServiceHealth';

function Dashboard() {
  const { user, logout }               = useAuth();
  const [tab, setTab]                  = useState('overview');
  const { services, setServiceHealth } = useServiceHealth();
  const { events, injectEvent }        = useEventBus(50);
  const { running, step, run }         = useFaultDemo(injectEvent, setServiceHealth);

  const pages = {
    overview:      <OverviewPage      events={events} services={services} />,
    services:      <ServicesPage      services={services} />,
    inventory:     <InventoryPage     />,
    orders:        <OrdersPage        />,
    procurement:   <ProcurementPage   />,
    logistics:     <LogisticsPage     />,
    notifications: <NotificationsPage />,
    arch:          <ArchPage          />,
    fault:         <FaultDemoPage     events={events} running={running} step={step} onRun={run} />,
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar active={tab} onChange={setTab} user={user} onLogout={logout} />
      <main style={{ flex: 1, padding: 28, minWidth: 0, overflowX: 'hidden' }}>
        {pages[tab]}
      </main>
    </div>
  );
}

function AppInner() {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight:'100vh', background:'#07090f', display:'flex', alignItems:'center', justifyContent:'center' }}>
      <div style={{ color:'#475569', fontSize:14 }}>Loading...</div>
    </div>
  );
  if (!user) return <LoginPage />;
  return <Dashboard />;
}

export default function App() {
  return <AuthProvider><AppInner /></AuthProvider>;
}
