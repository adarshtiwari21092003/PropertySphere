"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, AlertCircle, ArrowDownRight, ArrowUpRight, BedDouble, Building2,
  CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3, CreditCard,
  Download, FileText, Filter, Mail, MapPin, MoreHorizontal, Plus, Search,
  Users, Wallet, Wrench
} from "lucide-react";

type Props = {
  active: string;
  items: any[];
  token: string;
  onAddProperty: () => void;
};

const API = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/$/, "");
const C = {
  ink: "#172b4d", muted: "#667085", line: "#e4e7ec", white: "#fff",
  green: "#087f5b", pale: "#ecfdf3", blue: "#175cd3", bluePale: "#eff8ff",
  orange: "#b54708", orangePale: "#fffaeb", red: "#b42318", redPale: "#fef3f2",
  purple: "#6941c6", purplePale: "#f4f3ff", bg: "#f5f7fb"
};
const panel: React.CSSProperties = { background: C.white, border: `1px solid ${C.line}`, borderRadius: 16, padding: 20 };
const btn: React.CSSProperties = { border: 0, borderRadius: 9, padding: "11px 15px", background: C.ink, color: "white", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 8 };
const outline: React.CSSProperties = { ...btn, background: "white", color: C.ink, border: `1px solid ${C.line}` };
const input: React.CSSProperties = { width: "100%", padding: "11px 12px", border: `1px solid ${C.line}`, borderRadius: 9, outline: "none", color: C.ink, background: "white" };
const muted: React.CSSProperties = { color: C.muted, fontSize: 12 };
const title: React.CSSProperties = { color: C.ink, fontSize: 28, fontWeight: 800, letterSpacing: -0.8, margin: 0 };
const grid = (min = 180): React.CSSProperties => ({ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(${min}px,1fr))`, gap: 14 });
const money = (v: any) => v == null ? "—" : `₹${Number(v).toLocaleString("en-IN")}`;
const unwrap = (v: any) => v?.data ?? v;
const statusColor = (s: string) => /RESOLVED|APPROVED|ACTIVE|PAID/i.test(s) ? [C.green, C.pale] : /REJECTED|CANCELLED|OVERDUE/i.test(s) ? [C.red, C.redPale] : /PROGRESS|REVIEW|PENDING|ASSIGNED/i.test(s) ? [C.orange, C.orangePale] : [C.blue, C.bluePale];

function Tag({ children }: { children: React.ReactNode }) {
  const [fg, bg] = statusColor(String(children ?? ""));
  return <span style={{ display: "inline-block", padding: "5px 9px", borderRadius: 30, background: bg, color: fg, fontSize: 10, fontWeight: 800 }}>{children}</span>;
}
function PageHead({ eyebrow, heading, desc, action, onAction }: any) {
  return <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14, marginBottom: 22 }}>
    <div><div style={{ color: C.blue, fontSize: 10, letterSpacing: 1.6, fontWeight: 900, marginBottom: 7 }}>{eyebrow}</div><h1 style={title}>{heading}</h1><p style={{ ...muted, margin: "7px 0 0" }}>{desc}</p></div>
    {action && <button style={btn} onClick={onAction}><Plus size={16}/>{action}</button>}
  </div>;
}
function Metric({ label, value, hint, accent = C.blue, icon }: any) {
  return <div style={{ ...panel, borderTop: `3px solid ${accent}`, padding: 17 }}><div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}><span style={muted}>{label}</span>{icon}</div><div style={{ color: C.ink, fontSize: 27, fontWeight: 850, marginTop: 10 }}>{value}</div>{hint && <div style={{ ...muted, marginTop: 5 }}>{hint}</div>}</div>;
}
function Empty({ text }: { text: string }) { return <div style={{ padding: 30, textAlign: "center", color: C.muted, border: `1px dashed ${C.line}`, borderRadius: 12 }}>{text}</div>; }

function useApi(token: string) {
  const request = useCallback(async (path: string) => {
    const res = await fetch(`${API}/api/v1${path}`, {
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      credentials: "include",
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(body?.message || body?.error || `Request failed (${res.status})`);
    return unwrap(body);
  }, [token]);
  return request;
}

function Properties({ items, onAdd }: any) {
  const [q, setQ] = useState("");
  const filtered = (items || []).filter((p: any) => `${p.name || ""} ${p.address || ""} ${p.city || ""}`.toLowerCase().includes(q.toLowerCase()));
  return <div style={{ background: "#f7f9fc", borderRadius: 18, padding: 4 }}>
    <PageHead eyebrow="ASSET MANAGEMENT / 01" heading="Property portfolio" desc="Your buildings, locations and managed real-estate assets." action="Add property" onAction={onAdd}/>
    <div style={grid(190)}><Metric label="Total properties" value={items?.length ?? 0} accent={C.blue}/><Metric label="Portfolio view" value="All assets" accent={C.purple}/><Metric label="Directory status" value="Live records" accent={C.green}/></div>
    <div style={{ ...panel, marginTop: 18 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 17 }}><div><h2 style={{ margin: 0, color: C.ink, fontSize: 17 }}>Asset directory</h2><p style={muted}>Search and review property records</p></div><div style={{ width: 260, maxWidth: "100%", position: "relative" }}><Search size={15} style={{ position: "absolute", left: 11, top: 12, color: C.muted }}/><input style={{ ...input, paddingLeft: 34 }} value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, address, city"/></div></div>
      <div style={grid(245)}>{filtered.map((p: any, i: number) => <article key={p.id || i} style={{ border: `1px solid ${C.line}`, borderRadius: 13, overflow: "hidden", background: "white" }}>
        <div style={{ height: 115, background: i % 3 === 0 ? "linear-gradient(135deg,#dbeafe,#93c5fd)" : i % 3 === 1 ? "linear-gradient(135deg,#dcfce7,#86efac)" : "linear-gradient(135deg,#ede9fe,#c4b5fd)", display: "grid", placeItems: "center" }}><Building2 size={42} color="#344054"/></div>
        <div style={{ padding: 15 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}><b style={{ color: C.ink }}>{p.name || "Property"}</b><Tag>{p.status || "RECORDED"}</Tag></div><p style={{ ...muted, display: "flex", gap: 5, alignItems: "center" }}><MapPin size={13}/>{p.address || p.city || "Location not provided"}</p><div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 10, marginTop: 12, ...muted }}>Record ID <b style={{ color: C.ink }}>{p.id || "—"}</b></div></div>
      </article>)}{!filtered.length && <Empty text="No matching properties. Try another search or add a property."/>}</div>
    </div>
  </div>;
}

function Leasing({ token }: { token: string }) {
  const api = useApi(token); const [apps, setApps] = useState<any[]>([]); const [leases, setLeases] = useState<any[]>([]);
  const [error, setError] = useState(""); const [busy, setBusy] = useState("");
  const load = useCallback(async () => { try { setError(""); const [a,l] = await Promise.all([api("/applications"), api("/leases")]); setApps(Array.isArray(a) ? a : a?.applications || []); setLeases(Array.isArray(l) ? l : l?.leases || []); } catch(e:any) { setError(e.message); } }, [api]);
  useEffect(() => { load(); }, [load]);
  async function update(id: string, status: string) {
    try {
      let payload: any = { status };
      if (status === "APPROVED") {
        const startDate = window.prompt("Lease start date (YYYY-MM-DD):");
        if (!startDate) return;
        const endDate = window.prompt("Lease end date (YYYY-MM-DD):");
        if (!endDate) return;
        const rent = window.prompt("Monthly rent amount (number):");
        if (!rent || !Number.isFinite(Number(rent)) || Number(rent) <= 0) return;
        payload = { status, startDate, endDate, rent: Number(rent) };
      }
      setBusy(id);
      const res = await fetch(`${API}/api/v1/applications/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        credentials: "include",
        body: JSON.stringify(payload)
      });
      const b = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(b.message || "Could not update application");
      await load();
    } catch (e: any) { setError(e.message); } finally { setBusy(""); }
  }
  const stages = ["SUBMITTED","UNDER_REVIEW","APPROVED","REJECTED"];
  return <div style={{ background:"#f4f6fb", borderRadius:18, padding:4 }}>
    <PageHead eyebrow="RESIDENT JOURNEY / 02" heading="Leasing command center" desc="Review applications and monitor active tenancy agreements."/>
    <div style={grid(180)}><Metric label="Applications" value={apps.length} accent={C.blue}/><Metric label="Under review" value={apps.filter(x=>x.status==="UNDER_REVIEW").length} accent={C.orange}/><Metric label="Approved" value={apps.filter(x=>x.status==="APPROVED").length} accent={C.green}/><Metric label="Lease records" value={leases.length} accent={C.purple}/></div>
    {error && <p role="alert" style={{color:C.red,fontSize:12}}>{error}</p>}
    <div style={{ marginTop:18, display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))", gap:12 }}>{stages.map((s,i)=><section key={s} style={{background:"#eef2f8",borderRadius:13,padding:13,borderTop:`3px solid ${[C.blue,C.orange,C.green,C.red][i]}`}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><b style={{fontSize:12,color:C.ink}}>{s.replace("_"," ")}</b><Tag>{apps.filter(a=>a.status===s).length}</Tag></div>
      {apps.filter(a=>a.status===s).map((a:any)=><article key={a.id} style={{background:"white",border: `1px solid ${C.line}`,borderRadius:10,padding:12,marginBottom:9}}><b style={{fontSize:13,color:C.ink}}>{a.user?.name || a.user?.email || `Application ${String(a.id).slice(-6)}`}</b><p style={muted}>{a.unit?.property?.name || a.unit?.unitNumber || "Unit details"}</p><small style={muted}>{a.user?.email || ""}</small>{s!=="APPROVED" && s!=="REJECTED" && <div style={{display:"flex",gap:6,flexWrap:"wrap",marginTop:10}}>{(s==="SUBMITTED"?["UNDER_REVIEW","REJECTED"]:["APPROVED","REJECTED"]).map(next=><button key={next} disabled={busy===a.id} onClick={()=>update(a.id,next)} style={{...outline,padding:"7px 9px",fontSize:10}}>{next==="UNDER_REVIEW"?"Review":next==="APPROVED"?"Approve":"Reject"}</button>)}</div>}</article>)}
      {!apps.some(a=>a.status===s)&&<div style={{fontSize:11,color:C.muted,padding:"15px 4px"}}>No applications in this stage.</div>}</section>)}</div>
    <section style={{...panel,marginTop:18}}><h2 style={{fontSize:17,color:C.ink,marginTop:0}}>Lease register</h2>{leases.length?leases.map((l:any)=><div key={l.id} style={{display:"flex",justifyContent:"space-between",gap:10,flexWrap:"wrap",padding:"12px 0",borderBottom:`1px solid ${C.line}`}}><div><b style={{color:C.ink,fontSize:13}}>{l.tenant?.name || l.tenant?.email || "Tenant"}</b><div style={muted}>{l.unit?.property?.name || "Property"} · {l.unit?.unitNumber || "Unit"}</div></div><div><b>{money(l.rent)}</b><div style={muted}>{l.status}</div></div></div>):<Empty text="No lease records returned by the API."/>}</section>
  </div>;
}

function Maintenance({ token }: { token: string }) {
  const api=useApi(token); const [rows,setRows]=useState<any[]>([]); const [error,setError]=useState("");
  const load=useCallback(async()=>{try{const d=await api("/maintenance");setRows(Array.isArray(d)?d:d?.requests||d?.maintenanceRequests||[]);setError("");}catch(e:any){setError(e.message);}},[api]);
  useEffect(()=>{load();},[load]);
  const cols=["OPEN","ASSIGNED","IN_PROGRESS","RESOLVED"];
  return <div style={{background:"#101828",borderRadius:18,padding:20,color:"white"}}>
    <PageHead eyebrow="FACILITIES / SERVICE OPERATIONS" heading="Maintenance control room" desc="Track service requests and property upkeep across your portfolio."/>
    <div style={grid(170)}>{cols.map((s,i)=><div key={s} style={{background:"#1d2939",border:"1px solid #344054",borderRadius:12,padding:15}}><div style={{fontSize:11,color:"#d0d5dd"}}>{s.replace("_"," ")}</div><div style={{fontSize:28,fontWeight:850,marginTop:8}}>{rows.filter(r=>r.status===s).length}</div><div style={{fontSize:10,color:"#98a2b3"}}>Work orders</div></div>)}</div>
    {error&&<p style={{color:"#fda29b",fontSize:12}}>{error}</p>}
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12,marginTop:18}}>{cols.map((s,i)=><section key={s} style={{background:"#1d2939",border:"1px solid #344054",borderRadius:12,padding:12}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:12}}><b style={{fontSize:12}}>{s.replace("_"," ")}</b><span style={{color:"#d0d5dd",fontSize:11}}>{rows.filter(r=>r.status===s).length}</span></div>{rows.filter(r=>r.status===s).map((r:any)=><article key={r.id} style={{background:"#344054",borderRadius:9,padding:12,marginBottom:9}}><div style={{fontWeight:750,fontSize:13}}>{r.title}</div><p style={{fontSize:11,color:"#d0d5dd"}}>{r.property?.name || r.unitLabel || "Property request"}</p><div style={{fontSize:10,color:"#98a2b3"}}>{r.description || "No description supplied"}</div></article>)}{!rows.some(r=>r.status===s)&&<div style={{fontSize:11,color:"#98a2b3",padding:12}}>No work orders</div>}</section>)}</div>
  </div>;
}

function Analytics({ token }: { token: string }) {
  const api=useApi(token); const [data,setData]=useState<any>(null); const [error,setError]=useState("");
  useEffect(()=>{api("/analytics/summary").then(setData).catch((e:any)=>setError(e.message));},[api]);
  const metrics=[["Properties",data?.properties,C.blue],["Units",data?.units,C.purple],["Active leases",data?.activeLeases,C.green],["Open maintenance",data?.openMaintenance,C.orange]];
  const occupancy=Number(data?.occupancyRate||0);
  return <div style={{background:"#f8f7ff",borderRadius:18,padding:4}}>
    <PageHead eyebrow="INTELLIGENCE / PORTFOLIO PERFORMANCE" heading="Portfolio intelligence" desc="Operational indicators from your connected property portfolio."/>
    {error&&<p style={{color:C.red,fontSize:12}}>{error}</p>}
    <div style={grid(180)}>{metrics.map(([l,v,c]:any)=><Metric key={l} label={l} value={v??"—"} accent={c}/>)}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(260px,1fr))",gap:15,marginTop:17}}>
      <section style={{...panel,display:"grid",placeItems:"center",minHeight:250}}><h2 style={{fontSize:16,color:C.ink,justifySelf:"start",margin:"0 0 8px"}}>Occupancy rate</h2><div style={{width:155,height:155,borderRadius:"50%",background:`conic-gradient(${C.purple} ${Math.max(0,Math.min(100,occupancy))}%,#eaecf0 0)`,display:"grid",placeItems:"center"}}><div style={{width:118,height:118,borderRadius:"50%",background:"white",display:"grid",placeItems:"center",textAlign:"center"}}><div><b style={{fontSize:28,color:C.ink}}>{data?`${occupancy}%`:"—"}</b><div style={muted}>occupied</div></div></div></div></section>
      <section style={panel}><h2 style={{fontSize:16,color:C.ink,marginTop:0}}>Portfolio health</h2>{metrics.map(([l,v,c]:any)=><div key={l} style={{margin:"18px 0"}}><div style={{display:"flex",justifyContent:"space-between",fontSize:12,color:C.ink,marginBottom:7}}><b>{l}</b><span>{v??"—"}</span></div><div style={{height:8,background:"#eaecf0",borderRadius:10}}><div style={{height:8,width:`${data?Math.min(100,Number(v||0)*5):0}%`,background:c,borderRadius:10}}/></div></div>)}</section>
    </div>
  </div>;
}

function CRM() {
  const groups=[["Tenants","Current residents","TENANT"],["Prospective tenants","Applicants and leads","PROSPECTIVE_TENANT"],["Property owners","Portfolio ownership","OWNER"],["Service partners","Facilities and vendors","PARTNERS"]];
  return <div style={{background:"#f0f9ff",borderRadius:18,padding:4}}>
    <PageHead eyebrow="RELATIONSHIP MANAGEMENT / 05" heading="People & relationships" desc="A structured workspace for residents, prospects and property partners."/>
    <div style={grid(220)}>{groups.map((g,i)=><div key={g[0]} style={{...panel,borderTop:`4px solid ${[C.blue,C.purple,C.green,C.orange][i]}`}}><div style={{width:42,height:42,borderRadius:12,background:[C.bluePale,C.purplePale,C.pale,C.orangePale][i],display:"grid",placeItems:"center",color:[C.blue,C.purple,C.green,C.orange][i]}}><Users size={20}/></div><h3 style={{color:C.ink,margin:"14px 0 5px"}}>{g[0]}</h3><p style={muted}>{g[1]}</p><span style={{fontSize:10,fontWeight:800,color:C.muted,letterSpacing:1}}>{g[2]}</span></div>)}</div>
    <div style={{...panel,marginTop:17}}><h2 style={{fontSize:17,color:C.ink,marginTop:0}}>Relationship directory</h2><Empty text="Your current API does not expose a CRM contacts-list endpoint. This screen is ready for that integration; no sample people are presented as real contacts."/></div>
  </div>;
}

function Payments() {
  return <div style={{background:"#f0fdf4",borderRadius:18,padding:4}}>
    <PageHead eyebrow="FINANCE / COLLECTIONS / 06" heading="Finance & payments" desc="A finance workspace for rent collections, balances and transaction reconciliation."/>
    <div style={grid(190)}><Metric label="Collected" value="—" accent={C.green} icon={<ArrowDownRight color={C.green}/>}/><Metric label="Outstanding" value="—" accent={C.orange} icon={<Clock3 color={C.orange}/>}/><Metric label="Overdue" value="—" accent={C.red} icon={<AlertCircle color={C.red}/>}/><Metric label="Transactions" value="—" accent={C.blue} icon={<CreditCard color={C.blue}/>}/></div>
    <div style={{...panel,marginTop:17}}><div style={{display:"flex",alignItems:"center",gap:12}}><div style={{width:48,height:48,borderRadius:14,background:C.pale,color:C.green,display:"grid",placeItems:"center"}}><Wallet size={24}/></div><div><h2 style={{fontSize:17,color:C.ink,margin:0}}>Collection ledger</h2><p style={muted}>Payment API integration required</p></div></div><Empty text="No payment or rent-collection endpoint is currently available in the supplied backend routes. This ledger will display verified transactions once that API is implemented."/></div>
  </div>;
}

function CalendarModule() {
  const [month,setMonth]=useState(new Date(2026,11,1));
  const first=new Date(month.getFullYear(),month.getMonth(),1).getDay();
  const days=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const monthName=month.toLocaleString("en",{month:"long",year:"numeric"});
  return <div style={{background:"#fffaf5",borderRadius:18,padding:4}}>
    <PageHead eyebrow="SCHEDULING / VISITS / 07" heading="Visits & calendar" desc="Plan property tours, inspections and important dates."/>
    <div style={{...panel, padding:18}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}><div><h2 style={{color:C.ink,margin:0,fontSize:20}}>{monthName}</h2><p style={muted}>Monthly planning view</p></div><div style={{display:"flex",gap:7}}><button style={outline} onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()-1,1))}><ChevronLeft size={16}/></button><button style={outline} onClick={()=>setMonth(new Date(month.getFullYear(),month.getMonth()+1,1))}><ChevronRight size={16}/></button></div></div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,minmax(0,1fr))",gap:5}}>{["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d} style={{textAlign:"center",fontSize:11,fontWeight:800,color:C.muted,padding:8}}>{d}</div>)}{Array.from({length:first},(_,i)=><div key={`blank-${i}`}/>)}{Array.from({length:days},(_,i)=><div key={i} style={{minHeight:68,border:`1px solid ${C.line}`,borderRadius:8,padding:8,background:"white"}}><b style={{fontSize:12,color:C.ink}}>{i+1}</b></div>)}</div>
    </div><div style={{...panel,marginTop:15}}><h3 style={{color:C.ink,marginTop:0}}>Upcoming visits</h3><Empty text="No calendar or visit API is configured yet. Calendar navigation works; events are not persisted." /></div>
  </div>;
}

function Documents() {
  const docs=[["Lease agreements","Contracts","PDF"],["Property inspections","Operations","PDF"],["Tenant applications","Leasing","DOC"],["Maintenance records","Facilities","PDF"]];
  return <div style={{background:"#f8fafc",borderRadius:18,padding:4}}>
    <PageHead eyebrow="RECORDS / DOCUMENT CONTROL / 08" heading="Document vault" desc="A categorized workspace for property and tenancy records."/>
    <div style={grid(190)}>{[["Lease files","Contracts"],["Property records","Assets"],["Operations","Reports"],["Shared files","Team"]].map((x,i)=><div key={x[0]} style={{...panel,display:"flex",gap:12,alignItems:"center"}}><div style={{width:42,height:42,borderRadius:11,background:["#eff8ff","#ecfdf3","#fffaeb","#f4f3ff"][i],display:"grid",placeItems:"center",color:[C.blue,C.green,C.orange,C.purple][i]}}><FileText size={20}/></div><div><b style={{fontSize:13,color:C.ink}}>{x[0]}</b><div style={muted}>{x[1]}</div></div></div>)}</div>
    <div style={{...panel,marginTop:17}}><div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2 style={{fontSize:17,color:C.ink,margin:0}}>Document categories</h2><span style={muted}>Illustrative categories</span></div>{docs.map((d,i)=><div key={d[0]} style={{display:"flex",alignItems:"center",gap:12,padding:"15px 0",borderBottom:`1px solid ${C.line}`}}><div style={{width:38,height:42,borderRadius:8,background:"#f2f4f7",display:"grid",placeItems:"center",color:C.blue}}><FileText size={19}/></div><div style={{flex:1}}><b style={{fontSize:13,color:C.ink}}>{d[0]}</b><div style={muted}>{d[1]}</div></div><Tag>{d[2]}</Tag><MoreHorizontal size={18} color={C.muted}/></div>)}<p style={muted}>These are category examples only. File upload, storage and retrieval are not implemented in the current API.</p></div>
  </div>;
}

export default function ModulePage({ active, items, token, onAddProperty }: Props) {
  switch (active) {
    case "Properties": return <Properties items={items} onAdd={onAddProperty}/>;
    case "Leasing": return <Leasing token={token}/>;
    case "Maintenance": return <Maintenance token={token}/>;
    case "Analytics": return <Analytics token={token}/>;
    case "People & CRM": return <CRM/>;
    case "Payments": return <Payments/>;
    case "Visits & Calendar": return <CalendarModule/>;
    case "Documents": return <Documents/>;
    default: return <div style={panel}><h2 style={{color:C.ink}}>{active}</h2><p style={muted}>This module is not configured.</p></div>;
  }
}
