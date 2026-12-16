"use client";
import ModulePage from "../components/modules/ModulePages";

import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Bell, Building2, CalendarDays,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList,
  Command, CreditCard, FileText, Filter, Home, LayoutDashboard, MapPin,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, SlidersHorizontal,
  Sparkles, Users, Wrench, X
} from "lucide-react";

type Property = {
  id: string;
  name: string;
  address: string;
  type: string;
  rent: string;
  status: "Occupied" | "Available" | "Maintenance";
  occupancy: number;
  image: string;
  initials: string;
  color: string;
};

type ApiProperty = {
  id: string;
  name: string;
  address: string;
  city: string;
  units?: { id: string }[];
  listings?: { monthlyRent: number }[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

function mapProperty(p: ApiProperty): Property {
  const rent = p.listings?.[0]?.monthlyRent;
  return {
    id: p.id,
    name: p.name,
    address: `${p.address}, ${p.city}`,
    type: `${p.units?.length || 0} units`,
    rent: rent ? `₹${rent.toLocaleString("en-IN")}` : "—",
    status: "Available",
    occupancy: 0,
    image: "photo-1600607687939-ce8a6c25118c",
    initials: p.name.slice(0, 2).toUpperCase(),
    color: "mint"
  };
}

const nav = [
  { label: "Workspace", items: [{ name: "Overview", icon: LayoutDashboard }, { name: "Properties", icon: Building2 }, { name: "Leasing", icon: FileText }, { name: "People & CRM", icon: Users }] },
  { label: "Operations", items: [{ name: "Maintenance", icon: Wrench }, { name: "Payments", icon: CreditCard }, { name: "Visits & Calendar", icon: CalendarDays }, { name: "Documents", icon: ClipboardList }] }
];

export default function HomePage() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [propertyName, setPropertyName] = useState("");
  const [propertyCity, setPropertyCity] = useState("");
  const [items, setItems] = useState<Property[]>([]);
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [registerName, setRegisterName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setLoading(false);
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message || "Login failed.");

      if (!["OWNER", "ADMIN"].includes(result.data.user.role)) {
        throw new Error("Owner or Administrator access required.");
      }

      const accessToken = result.data.token;
      const propertyResponse = await fetch(`${API_URL}/api/v1/properties`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });

      const propertyResult = await propertyResponse.json();
      if (!propertyResponse.ok) throw new Error("Unable to load properties.");

      setToken(accessToken);
      setItems((propertyResult.data || []).map(mapProperty));
      setPassword("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Login failed.");
    } finally {
      setAuthLoading(false);
    }
  }
  async function register(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/api/v1/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: registerName, email, password })
      });

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error?.message || "Registration failed.");
      }

      setNotice("Account created. Please sign in. Owner/Admin dashboard access requires an authorized account.");
      setAuthMode("login");
      setPassword("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Registration failed.");
    } finally {
      setAuthLoading(false);
    }
  }
  const visible = useMemo(() => items.filter(p =>
    (filter === "All" || p.status === filter) &&
    `${p.name} ${p.address} ${p.id}`.toLowerCase().includes(query.toLowerCase())
  ), [items, filter, query]);

  async function addProperty(e: React.FormEvent) {
    e.preventDefault();

    if (!propertyName.trim() || !propertyCity.trim() || !token) return;

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/api/v1/properties`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          name: propertyName.trim(),
          address: propertyCity.trim(),
          city: propertyCity.trim().split(",").pop()?.trim() || propertyCity.trim(),
          description: "Created from the PropertySphere dashboard."
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error?.message || "Property creation failed.");
      }

      setItems(current => [mapProperty(result.data), ...current]);
      setPropertyName("");
      setPropertyCity("");
      setShowModal(false);
      setNotice("Property successfully saved to PostgreSQL.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Unable to save property.");
    } finally {
      setSaving(false);
    }
  }

  if (!token) {
    return (
      <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f3f5f8", padding: 24 }}>
        <form onSubmit={authMode === "login" ? login : register} style={{ width: "100%", maxWidth: 420, display: "grid", gap: 16, background: "#fff", padding: 32, borderRadius: 18, boxShadow: "0 16px 50px #14213d18" }}>
          <div>
            <h1 style={{ fontSize: 30, fontWeight: 750, color: "#17233b" }}>PropertySphere</h1>
            <p style={{ color: "#667085", marginTop: 6 }}> {authMode === "login" ? "Sign in to your property workspace." : "Create your PropertySphere account."}</p>
          </div>

          {authMode === "register" && (
            <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
              Full name
              <input required value={registerName} onChange={e => setRegisterName(e.target.value)} style={{ padding: 12, border: "1px solid #d0d5dd", borderRadius: 8 }} />
            </label>
          )}

          <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
            Email
            <input required type="email" value={email} onChange={e => setEmail(e.target.value)} style={{ padding: 12, border: "1px solid #d0d5dd", borderRadius: 8 }} />
          </label>

          <label style={{ display: "grid", gap: 6, fontSize: 14 }}>
            Password
            <input required type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} style={{ padding: 12, border: "1px solid #d0d5dd", borderRadius: 8 }} />
          </label>

          {notice && <p role="alert" style={{ color: "#b42318", fontSize: 13 }}>{notice}</p>}

          <button type="submit" disabled={authLoading} style={{ padding: 13, borderRadius: 8, background: "#172b4d", color: "white", fontWeight: 650, cursor: "pointer" }}>
            {authLoading ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"}
          </button>

          <p style={{ textAlign: "center", fontSize: 14, color: "#667085" }}>
            {authMode === "login" ? "New to PropertySphere?" : "Already have an account?"}
            {" "}
            <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setNotice(""); }} style={{ color: "#2457a7", fontWeight: 650 }}>
              {authMode === "login" ? "Register" : "Sign in"}
            </button>
          </p>

          {authMode === "register" && <p style={{ fontSize: 12, color: "#667085" }}>Public registration creates a standard user account. Owner/Admin workspace access is assigned by an administrator.</p>}
        </form>
      </main>
    );
  }
  return (
    <main className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Home size={19} strokeWidth={2.5}/></div><span>property<span className="brand-light">sphere</span><sup>®</sup></span></div>
        <div className="workspace-switch"><div className="workspace-avatar">N</div><div><b>Northstar Estates</b><small>Workspace · Pro</small></div><ChevronDown size={15}/></div>
        <div className="side-scroll">
          {nav.map(group => <div className="nav-group" key={group.label}><p className="nav-label">{group.label}</p>{group.items.map(item => {
            const Icon = item.icon; return <button key={item.name} onClick={() => {setActive(item.name); setMenuOpen(false);}} className={`nav-item ${active === item.name ? "active" : ""}`}><Icon size={17}/><span>{item.name}</span>{item.name === "Maintenance" && <i className="nav-count">4</i>}</button>;
          })}</div>)}
          <div className="nav-group"><p className="nav-label">Insights</p><button className={`nav-item ${active === "Analytics" ? "active" : ""}`} onClick={() => setActive("Analytics")}><Activity size={17}/>Analytics</button><button className="nav-item" onClick={() => setNotice("Settings are part of the implementation roadmap.")}><Settings size={17}/>Settings</button></div>
        </div>
        <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={16}/></div><b>Need a hand?</b><p>Explore the quick-start guide to get more from your workspace.</p><button onClick={() => setNotice("Quick-start guide: add a property, publish a listing, then create an inquiry.")}>Open guide <ArrowUpRight size={13}/></button></div><div className="profile"><div className="profile-avatar">AM</div><div><b>Alex Morgan</b><small>Property administrator</small></div><MoreHorizontal size={18}/></div></div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <div className="mobile-brand"><button className="icon-btn mobile-menu" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20}/></button><span>property<span className="brand-light">sphere</span></span></div>
          <div className="breadcrumb"><span>Northstar Estates</span><ChevronRight size={14}/><b>{active}</b></div>
          <div className="top-actions"><div className="search-global"><Search size={16}/><span>Search anything...</span><kbd>⌘ K</kbd></div><button className="icon-btn" onClick={() => setNotice("You're all caught up. No new alerts.")}><Bell size={18}/><i className="notification-dot"/></button><div className="top-avatar">AM</div></div>
        </header>

        <div className="content">
          {active === "Overview" ? (
          <>
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> MONDAY, 16 DECEMBER 2026</div><h1>{active === "Overview" ? "Good afternoon, Alex" : active}</h1><p className="subtitle">Here’s what’s happening across your property portfolio today.</p></div><div className="welcome-actions"><button className="btn-secondary" onClick={() => setNotice("Report export is available after connecting portfolio data.")}><FileText size={16}/> Export report</button><button className="btn-primary" onClick={() => setShowModal(true)}><Plus size={17}/> Add property</button></div></div>

          <div className="insight-banner"><div className="insight-symbol"><Sparkles size={18}/></div><div className="insight-copy"><b>Your portfolio pulse</b><span>Occupancy is up <strong>4.8%</strong> this month. Two listings could use a refresh to improve enquiry quality.</span></div><button onClick={() => setActive("Analytics")}>View insights <ArrowUpRight size={14}/></button><button className="banner-close" onClick={() => setNotice("Insight dismissed.")}><X size={15}/></button></div>

          <div className="section-heading"><div><h2>Portfolio at a glance</h2><p>Performance snapshot across all managed properties</p></div><button className="period-select">Last 30 days <ChevronDown size={14}/></button></div>
          <div className="stats-grid">
            <Stat label="Total properties" value="128" delta="+12.5%" trend="up" icon={<Building2 size={18}/>} tint="mint" note="vs. last month"/>
            <Stat label="Occupied units" value="94.2%" delta="+4.8%" trend="up" icon={<Users size={18}/>} tint="lilac" note="vs. last month"/>
            <Stat label="Monthly revenue" value="₹24.8L" delta="+8.2%" trend="up" icon={<CreditCard size={18}/>} tint="peach" note="vs. last month"/>
            <Stat label="Open maintenance" value="07" delta="-2.4%" trend="down" icon={<Wrench size={18}/>} tint="blue" note="vs. last month"/>
          </div>

          <div className="dashboard-grid">
            <section className="panel properties-panel">
              <div className="panel-head"><div><h2>Properties</h2><p>Your portfolio, all in one place</p></div><button className="text-link" onClick={() => setActive("Properties")}>View all <ArrowUpRight size={14}/></button></div>
              <div className="property-toolbar"><div className="search-input"><Search size={15}/><input placeholder="Search properties..." value={query} onChange={e => setQuery(e.target.value)}/></div><div className="filter-wrap"><SlidersHorizontal size={15}/><select value={filter} onChange={e => setFilter(e.target.value)}><option>All</option><option>Occupied</option><option>Available</option><option>Maintenance</option></select></div></div>
              <div className="property-list">{loading ? <div className="empty-state">Loading properties from database...</div> : visible.length ? visible.map(p => <article className="property-row" key={p.id}><div className="property-image" style={{backgroundImage:`url(https://images.unsplash.com/${p.image}?auto=format&fit=crop&w=240&q=80)`}}><span>{p.initials}</span></div><div className="property-info"><b>{p.name}</b><span><MapPin size={12}/>{p.address}</span><small>{p.id} · {p.type}</small></div><div className="property-occupancy"><span>Occupancy</span><b>{p.occupancy}%</b><div className="progress"><i style={{width:`${p.occupancy}%`}}/></div></div><div className="property-rent"><b>{p.rent}</b><span>/ month</span></div><Status status={p.status}/><button className="more-btn" onClick={() => setNotice(`${p.name} · ${p.status} · ${p.rent} monthly rent`)}><MoreHorizontal size={18}/></button></article>) : <div className="empty-state">No properties match your search.</div>}</div>
              <div className="panel-foot"><span>Showing {visible.length} of {items.length} database properties</span><button onClick={() => {setQuery("");setFilter("All");}}>Clear filters</button></div>
            </section>

            <section className="panel activity-panel"><div className="panel-head"><div><h2>Recent activity</h2><p>Latest updates from your team</p></div><button className="more-btn"><MoreHorizontal size={18}/></button></div><div className="activity-list"><ActivityItem initials="RK" color="peach" title="New rental inquiry" desc="Riya Kapoor · The Glasshouse" time="12 min ago" tag="Inquiry"/><ActivityItem initials="DS" color="lilac" title="Lease renewed" desc="Dev Shah · Atelier One" time="48 min ago" tag="Lease"/><ActivityItem initials="MT" color="mint" title="Maintenance updated" desc="Plumbing · Palm & Pine" time="2 hours ago" tag="Work order"/><ActivityItem initials="AS" color="blue" title="Payment received" desc="Aarav Singh · Unit 4B" time="3 hours ago" tag="Payment"/></div><button className="activity-link" onClick={() => setNotice("Activity history will be populated from the API.")}>See all activity <ArrowUpRight size={14}/></button></section>
          </div>

          <div className="bottom-grid">
            <section className="panel rent-panel"><div className="panel-head"><div><h2>Rent collection</h2><p>December 2026 collection overview</p></div><span className="live-pill"><i/> LIVE SNAPSHOT</span></div><div className="rent-summary"><div><small>Collected so far</small><strong>₹18,42,500</strong><span className="positive"><ArrowUpRight size={13}/> 76.4% of expected rent</span></div><div className="donut"><div><b>76%</b><small>collected</small></div></div></div><div className="rent-bar"><i/></div><div className="rent-legend"><span><i className="dot collected"/>Collected <b>₹18.4L</b></span><span><i className="dot pending"/>Pending <b>₹5.7L</b></span><span><i className="dot overdue"/>Overdue <b>₹0.7L</b></span></div></section>
            <section className="panel tasks-panel"><div className="panel-head"><div><h2>Today’s priorities</h2><p>A little focus goes a long way</p></div><span className="task-count">3 tasks</span></div><Task title="Review 2 new applications" meta="Leasing · Due today" checked={false}/><Task title="Approve AC maintenance quote" meta="Facility · Due by 4:00 PM" checked={false}/><Task title="Share lease renewal draft" meta="Documents · Due tomorrow" checked={true}/><button className="activity-link" onClick={() => setActive("Leasing")}>Open task manager <ArrowUpRight size={14}/></button></section>
          </div>
          <footer><span>© 2026 PropertySphere Technologies</span><span><ShieldCheck size={13}/> Secure workspace <i/> Built for better living</span></footer>
                  </>
          ) : (
            <ModulePage
              active={active}
              items={items} token={token}
              onAddProperty={() => setShowModal(true)}
            />
          )}</div>
      </section>

      {notice && <div className="toast"><span>{notice}</span><button onClick={() => setNotice("")}><X size={15}/></button></div>}
      {showModal && <div className="modal-backdrop" onClick={() => setShowModal(false)}><form className="modal" onSubmit={addProperty} onClick={e => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">PORTFOLIO</span><h2>Add a property</h2><p>Create a new property record in this workspace.</p></div><button type="button" className="icon-btn" onClick={() => setShowModal(false)}><X size={18}/></button></div><label>Property name<input required value={propertyName} onChange={e => setPropertyName(e.target.value)} placeholder="e.g. The Willow House"/></label><label>City / location<input required value={propertyCity} onChange={e => setPropertyCity(e.target.value)} placeholder="e.g. Bhopal, Madhya Pradesh"/></label><div className="modal-actions"><button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button><button type="submit" className="btn-primary" disabled={saving || !token}><Plus size={15}/> {saving ? "Saving..." : "Create property"}</button></div></form></div>}
    </main>
  );
}


function Stat({label,value,delta,trend,icon,tint,note}:{label:string;value:string;delta:string;trend:"up"|"down";icon:React.ReactNode;tint:string;note:string}) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${tint}`}>{icon}</div></div><div className="stat-value">{value}</div><div className="stat-foot"><span className={trend === "up" ? "positive" : "negative"}>{trend === "up" ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>} {delta}</span><span>{note}</span></div></div>;
}
function Status({status}:{status:Property["status"]}) { return <span className={`status status-${status.toLowerCase()}`}><i/>{status}</span>; }
function ActivityItem({initials,color,title,desc,time,tag}:{initials:string;color:string;title:string;desc:string;time:string;tag:string}) { return <div className="activity-item"><div className={`activity-avatar ${color}`}>{initials}</div><div className="activity-copy"><b>{title}</b><span>{desc}</span><small>{time}</small></div><span className="activity-tag">{tag}</span></div>; }
function Task({title,meta,checked}:{title:string;meta:string;checked:boolean}) { const [done,setDone] = useState(checked); return <label className={`task ${done?"task-done":""}`}><input type="checkbox" checked={done} onChange={e=>setDone(e.target.checked)}/><span className="fake-check"/><span className="task-copy"><b>{title}</b><small>{meta}</small></span></label>; }
