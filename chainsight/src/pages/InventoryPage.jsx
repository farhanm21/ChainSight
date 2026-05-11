import React, { useState } from 'react';
import { Database, RefreshCw, AlertTriangle } from 'lucide-react';
import { Card, CardTitle, Badge, ProgressBar, SectionHeader, DataTable } from '../components/ui';
import { useApi, useMutation } from '../hooks/useApi';
import { inventoryApi } from '../api/client';
import { SKUS } from '../data';

const STATUS_COLOR = { ok: '#10b981', warn: '#f59e0b', critical: '#ef4444', out_of_stock: '#ef4444' };

function AdjustModal({ sku, onClose, onDone }) {
  const [type, setType] = useState('INBOUND');
  const [qty, setQty]   = useState('');
  const [ref, setRef]   = useState('');
  const { mutate, loading, error } = useMutation(
    body => inventoryApi.adjust(body), { onSuccess: onDone }
  );
  const inputStyle = { width:'100%',padding:'10px 12px',borderRadius:7,background:'#0a0f1a',border:'1px solid #1a2332',color:'#f1f5f9',fontSize:13,fontFamily:'var(--font-sans)',outline:'none' };
  return (
    <div style={{position:'fixed',inset:0,background:'#00000088',display:'flex',alignItems:'center',justifyContent:'center',zIndex:1000}}>
      <div style={{background:'#111827',border:'1px solid #1a2332',borderRadius:14,padding:26,width:380}}>
        <div style={{fontSize:16,fontWeight:700,color:'#f1f5f9',marginBottom:4}}>Adjust Stock</div>
        <div style={{fontSize:12,color:'#475569',marginBottom:20}}>{sku.sku_code} — {sku.name}</div>
        {error && <div style={{padding:'8px 12px',background:'#ef444422',borderRadius:6,color:'#fca5a5',fontSize:12,marginBottom:14}}>{error}</div>}
        <form onSubmit={async e=>{e.preventDefault();await mutate({skuCode:sku.sku_code,warehouseCode:sku.warehouse_code,transactionType:type,quantity:parseInt(qty),referenceId:ref});}}>
          <div style={{marginBottom:12}}>
            <div style={{fontSize:11,color:'#64748b',fontWeight:600,marginBottom:5}}>Transaction Type</div>
            <div style={{display:'flex',gap:8}}>
              {['INBOUND','OUTBOUND','ADJUSTMENT'].map(t=>(
                <button key={t} type="button" onClick={()=>setType(t)} style={{flex:1,padding:'8px',borderRadius:6,border:`1px solid ${type===t?'#3b82f6':'#1a2332'}`,background:type===t?'#3b82f622':'transparent',color:type===t?'#3b82f6':'#475569',fontSize:11,fontWeight:600,cursor:'pointer'}}>{t}</button>
              ))}
            </div>
          </div>
          <div style={{marginBottom:12}}>
            <div style={{fontSize:11,color:'#64748b',fontWeight:600,marginBottom:5}}>Quantity</div>
            <input type="number" min="1" value={qty} onChange={e=>setQty(e.target.value)} required placeholder="e.g. 200" style={inputStyle}/>
          </div>
          <div style={{marginBottom:20}}>
            <div style={{fontSize:11,color:'#64748b',fontWeight:600,marginBottom:5}}>Reference ID (optional)</div>
            <input type="text" value={ref} onChange={e=>setRef(e.target.value)} placeholder="e.g. PO-4821" style={inputStyle}/>
          </div>
          <div style={{display:'flex',gap:10}}>
            <button type="button" onClick={onClose} style={{flex:1,padding:'10px',borderRadius:8,border:'1px solid #1a2332',background:'transparent',color:'#64748b',fontSize:13,fontWeight:600,cursor:'pointer'}}>Cancel</button>
            <button type="submit" disabled={loading} style={{flex:2,padding:'10px',borderRadius:8,border:'none',background:loading?'#1e293b':'#10b981',color:loading?'#334155':'#fff',fontSize:13,fontWeight:700,cursor:loading?'not-allowed':'pointer'}}>{loading?'Saving...':'Apply'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function InventoryPage() {
  const [adjustSku, setAdjustSku] = useState(null);
  const { data, loading, refetch } = useApi(() => inventoryApi.list(), [], { pollInterval: 15000 });
  const { data: alerts }           = useApi(() => inventoryApi.lowStockAlerts(), [], { pollInterval: 20000 });
  const rows = data ?? SKUS.map(s=>({sku_code:s.sku,name:s.name,warehouse_code:s.location,available:s.stock,quantity:s.stock,min_stock:s.min,status:s.status}));
  const COLUMNS = [
    {key:'sku_code',label:'SKU',style:{color:'#475569',fontFamily:'var(--font-mono)',fontSize:12}},
    {key:'name',label:'Product',style:{color:'#e2e8f0',fontWeight:600}},
    {key:'available',label:'Available',render:(v,row)=>{const color=STATUS_COLOR[row.status]??'#10b981';const pct=Math.min(100,((v??0)/((row.min_stock||1)*2))*100);return(<div><span style={{color,fontWeight:700,fontFamily:'var(--font-mono)',fontSize:13}}>{(v??0).toLocaleString()}</span><ProgressBar pct={pct} color={color} height={3}/></div>);}},
    {key:'min_stock',label:'Min',style:{color:'#64748b'},render:v=>(v??0).toLocaleString()},
    {key:'warehouse_code',label:'Warehouse',style:{color:'#475569',fontFamily:'var(--font-mono)',fontSize:11}},
    {key:'status',label:'Status',render:v=><Badge status={v}/>},
    {key:'_a',label:'',render:(_,row)=><button onClick={()=>setAdjustSku(row)} style={{background:'none',border:'1px solid #1a2332',borderRadius:5,color:'#64748b',fontSize:11,padding:'4px 10px',cursor:'pointer'}}>Adjust</button>},
  ];
  const criticalCount=(alerts??rows.filter(r=>r.status==='critical')).length;
  return (
    <div>
      <SectionHeader title="Inventory Management" sub="Real-time stock levels — RDS PostgreSQL, SNS low-stock alerts"/>
      {criticalCount>0&&<div style={{display:'flex',alignItems:'center',gap:10,padding:'12px 16px',background:'#ef444411',border:'1px solid #ef444433',borderRadius:10,marginBottom:20,fontSize:13,color:'#fca5a5'}}><AlertTriangle size={16} color="#ef4444"/><strong>{criticalCount} SKU{criticalCount!==1?'s':''} below minimum</strong> — raise POs in Procurement</div>}
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
        <div style={{fontSize:13,color:'#475569'}}>{rows.length} SKUs {data&&<span style={{color:'#10b981',fontSize:11}}>● live</span>}</div>
        <button onClick={()=>refetch()} style={{display:'flex',alignItems:'center',gap:6,padding:'8px 14px',borderRadius:8,border:'1px solid #1a2332',background:'transparent',color:'#64748b',fontSize:12,cursor:'pointer'}}><RefreshCw size={13} style={loading?{animation:'spin 1s linear infinite'}:{}}/>Refresh</button>
      </div>
      <Card style={{padding:0,overflow:'hidden',marginBottom:16,borderRadius:12}}>
        <div style={{padding:'12px 16px',borderBottom:'1px solid #1a2332'}}><CardTitle icon={Database} color="#10b981">SKU Stock Levels — Live</CardTitle></div>
        {loading&&!data?<div style={{padding:32,textAlign:'center',color:'#475569',fontSize:13}}>Loading...</div>:<DataTable columns={COLUMNS} rows={rows}/>}
      </Card>
      <Card>
        <CardTitle>Stock vs Minimum Threshold</CardTitle>
        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          {rows.map(row=>{const color=STATUS_COLOR[row.status]??'#10b981';const avail=row.available??row.quantity??0;const min=row.min_stock??0;const max=min*2||1;const pct=Math.min(100,(avail/max)*100);const minPct=Math.min(100,(min/max)*100);return(<div key={row.sku_code} style={{display:'flex',alignItems:'center',gap:12}}><span style={{fontSize:11,color:'#475569',width:130,flexShrink:0,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{row.name}</span><div style={{flex:1,position:'relative',height:14,background:'#0a0f1a',borderRadius:4}}><div style={{position:'absolute',top:0,left:0,height:'100%',borderRadius:4,background:`${color}33`,width:`${pct}%`}}/><div style={{position:'absolute',top:0,left:0,height:'100%',borderRadius:4,background:color,width:`${pct*0.6}%`}}/><div style={{position:'absolute',top:-4,bottom:-4,width:2,background:'#f59e0b',left:`${minPct}%`,borderRadius:1}}/></div><span style={{fontSize:11,color,width:45,textAlign:'right',fontFamily:'var(--font-mono)',flexShrink:0}}>{avail}</span></div>);})}
        </div>
        <div style={{display:'flex',gap:16,marginTop:12}}>{[['#f59e0b','Min threshold'],['#10b981','Current stock'],['#ef4444','Below minimum']].map(([c,l])=>(<div key={l} style={{display:'flex',alignItems:'center',gap:6}}><div style={{width:10,height:10,borderRadius:2,background:c}}/><span style={{fontSize:11,color:'#475569'}}>{l}</span></div>))}</div>
      </Card>
      {adjustSku&&<AdjustModal sku={adjustSku} onClose={()=>setAdjustSku(null)} onDone={()=>{setAdjustSku(null);refetch();}}/>}
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
