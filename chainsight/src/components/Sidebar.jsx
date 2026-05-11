import React from 'react';
import { LayoutDashboard, Server, Package, ClipboardList, ShoppingCart, Truck, Bell, Network, HeartPulse, Link, LogOut, ChevronDown } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'overview',      label: 'Overview',      Icon: LayoutDashboard },
  { id: 'services',      label: 'Services',       Icon: Server          },
  { id: 'inventory',     label: 'Inventory',      Icon: Package         },
  { id: 'orders',        label: 'Orders',         Icon: ClipboardList   },
  { id: 'procurement',   label: 'Procurement',    Icon: ShoppingCart    },
  { id: 'logistics',     label: 'Logistics',      Icon: Truck           },
  { id: 'notifications', label: 'Notifications',  Icon: Bell, badge: 2  },
  { id: 'arch',          label: 'Architecture',   Icon: Network         },
  { id: 'fault',         label: 'Fault Demo',     Icon: HeartPulse      },
];

export function Sidebar({ active, onChange, user, onLogout }) {
  return (
    <aside style={{ width:210, background:'#0d1117', borderRight:'1px solid #1a2332', display:'flex', flexDirection:'column', position:'sticky', top:0, height:'100vh', flexShrink:0, overflowY:'auto' }}>
      <div style={{ padding:'20px 16px 16px', borderBottom:'1px solid #1a2332' }}>
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
          <div style={{ width:32, height:32, borderRadius:8, background:'linear-gradient(135deg,#1d4ed8,#6d28d9)', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <Link size={16} color="#fff"/>
          </div>
          <div>
            <div style={{ fontSize:16, fontWeight:800, color:'#f1f5f9', letterSpacing:'-0.03em' }}>ChainSight</div>
            <div style={{ fontSize:9, color:'#334155', fontWeight:600, letterSpacing:'0.08em', textTransform:'uppercase' }}>Supply Chain OS</div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:6, background:'#080c14', borderRadius:6, padding:'6px 10px', border:'1px solid #1a2332' }}>
          <span style={{ width:6, height:6, borderRadius:'50%', background:'#10b981', boxShadow:'0 0 6px #10b981', flexShrink:0, display:'inline-block' }}/>
          <span style={{ fontSize:11, color:'#475569' }}>All systems operational</span>
        </div>
      </div>

      <nav style={{ padding:'10px 8px', flex:1 }}>
        {NAV_ITEMS.map(({ id, label, Icon, badge }) => {
          const isActive = active === id;
          return (
            <button key={id} onClick={() => onChange(id)} style={{ display:'flex', alignItems:'center', gap:10, width:'100%', padding:'9px 10px', borderRadius:8, border:'none', background:isActive?'#1e293b':'transparent', color:isActive?'#f1f5f9':'#475569', cursor:'pointer', marginBottom:2, fontSize:13, fontWeight:isActive?600:400, textAlign:'left', transition:'all 0.15s' }}>
              <Icon size={16} color={isActive?'#3b82f6':'#334155'}/>
              {label}
              {badge && <span style={{ marginLeft:'auto', background:'#ef4444', color:'#fff', borderRadius:'50%', width:18, height:18, display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, fontWeight:700 }}>{badge}</span>}
            </button>
          );
        })}
      </nav>

      <div style={{ padding:'12px 16px', borderTop:'1px solid #1a2332' }}>
        {user && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:12, fontWeight:600, color:'#94a3b8' }}>{user.name || user.email}</div>
            <div style={{ fontSize:10, color:'#334155', marginTop:2 }}>{user.role || 'warehouse-staff'}</div>
          </div>
        )}
        {[['Region','ap-southeast-1'],['Cluster','chainsight-eks'],['Version','v1.0.0-rc3']].map(([k,v]) => (
          <div key={k} style={{ marginBottom:6 }}>
            <div style={{ fontSize:9, color:'#334155', textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:2 }}>{k}</div>
            <div style={{ fontSize:11, color:'#475569', fontFamily:'var(--font-mono)' }}>{v}</div>
          </div>
        ))}
        {onLogout && (
          <button onClick={onLogout} style={{ display:'flex', alignItems:'center', gap:6, marginTop:10, background:'none', border:'1px solid #1a2332', borderRadius:6, color:'#475569', fontSize:11, padding:'6px 10px', cursor:'pointer', width:'100%' }}>
            <LogOut size={12}/> Sign out
          </button>
        )}
      </div>
    </aside>
  );
}
