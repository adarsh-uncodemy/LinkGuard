import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  Activity, AlertCircle, AlertTriangle, ArrowUpRight, BarChart3, Check,
  CheckCircle2, ChevronRight, Clock3, ExternalLink, Globe2, Headphones,
  History, Home, Info, Link2, LoaderCircle, Menu, Rocket, Search, Settings,
  ShieldCheck, Wrench, X
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis } from "recharts";

const API = import.meta.env.VITE_API_URL || "http://localhost:5080/api";
const sample = [
  { url:"https://example.com/old-page", status:"Broken", statusCode:404, error:"HTTP 404", source:"https://example.com/" },
  { url:"https://example.com/broken-link", status:"Broken", statusCode:404, error:"HTTP 404", source:"https://example.com/" },
  { url:"https://example.com/test-link", status:"Broken", statusCode:null, error:"Request timeout", source:"https://example.com/about" },
  { url:"https://example.com/removed-page", status:"Broken", statusCode:404, error:"HTTP 404", source:"https://example.com/" },
  { url:"https://example.com/invalid-url", status:"Broken", statusCode:400, error:"HTTP 400", source:"https://example.com/contact" }
];
const fmtDate = value => value ? new Date(value).toLocaleString() : "Just now";

export default function App() {
  const [url,setUrl] = useState("");
  const [active,setActive] = useState("Dashboard");
  const [scanning,setScanning] = useState(false);
  const [report,setReport] = useState(null);
  const [history,setHistory] = useState([]);
  const [error,setError] = useState("");
  const [menu,setMenu] = useState(false);
  const [showAll,setShowAll] = useState(false);
  const [selected,setSelected] = useState(null);
  const [notice,setNotice] = useState("");

  async function loadHistory() {
    try { const {data}=await axios.get(`${API}/scans`); setHistory(data); }
    catch { /* API may not be started yet */ }
  }
  useEffect(()=>{ loadHistory(); },[]);
  async function startScan(e) {
    e?.preventDefault();
    if (!url.trim()) { setError("Enter a website URL to start scanning."); return; }
    setError(""); setNotice(""); setScanning(true); setActive("Dashboard");
    try {
      const {data}=await axios.post(`${API}/scan`,{url:url.trim()},{timeout:180000});
      setReport(data); setUrl(data.targetUrl); await loadHistory();
    } catch(err) {
      setError(err.response?.data?.message || (err.code==="ECONNABORTED" ? "The scan took too long. Try a smaller website." : "Could not connect to LinkGuard API. Start the backend server and try again."));
    } finally { setScanning(false); }
  }
  async function openReport(id) {
    try { const {data}=await axios.get(`${API}/scans/${id}`); setReport(data); setActive("Dashboard"); setSelected(null); }
    catch { setError("Unable to open this scan report."); }
  }
  const links = report?.links || [];
  const working = report?.workingLinks ?? 0;
  const broken = report?.brokenLinks ?? 0;
  const total = report?.totalLinks ?? 0;
  const health = report?.health ?? 0;
  const visibleLinks = showAll ? links : links.slice(0,5);
  const chartData = useMemo(()=>[
    {name:"Working",value:working},{name:"Broken",value:broken}
  ],[working,broken]);

  const nav = [
    ["Dashboard",Home],["Scan History",History],["Settings",Settings],["About",Info],["Help & Support",Headphones]
  ];
  return <div className="app-shell">
    <aside className={`sidebar ${menu?"show":""}`}>
      <div className="brand"><div className="brand-shield"><ShieldCheck size={40}/><Link2 size={19}/></div><div className="brand-name">Link<span>Guard</span></div><small>Broken Link Detection System</small></div>
      <nav>{nav.map(([name,Icon])=><button key={name} className={`nav-item ${active===name?"active":""}`} onClick={()=>{setActive(name);setMenu(false);}}><Icon size={19}/><span>{name}</span></button>)}</nav>
      <div className="sidebar-promo"><Rocket size={35}/><strong>Keep Your Website<br/>Healthy & Error-Free!</strong><div className="promo-wave"/></div>
      <div className="copyright">© 2025 LinkGuard<br/><span>All Rights Reserved</span></div>
    </aside>

    <main className="main">
      <header className="topbar">
        <button className="mobile-menu icon-btn" onClick={()=>setMenu(!menu)}><Menu/></button>
        <div className="top-brand"><Activity size={27}/><span>Scan</span><b>·</b><span>Detect</span><b>·</b><span>Fix</span></div>
      </header>

      {active==="Dashboard" && <div className="content">
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="pulse"/> WEBSITE HEALTH MONITOR</div>
            <h1>Link<span>Guard</span></h1><h2>Broken Link Detection System</h2>
            <p className="hero-desc">Scan your website and identify broken URLs,<br className="desktop-only"/> keep your site healthy and SEO-friendly.</p>
            <form className="scan-form" onSubmit={startScan}>
              <Link2 size={21}/><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="Enter Website URL (e.g. https://example.com)" aria-label="Website URL"/>
              <ChevronRight className="input-chevron" size={19}/><button disabled={scanning}>{scanning?<><LoaderCircle className="spin" size={19}/> Scanning</>:<><Search size={20}/> Scan Website</>}</button>
            </form>
            {error && <div className="error-banner"><AlertCircle size={16}/>{error}</div>}
            {notice && <div className="success-banner"><CheckCircle2 size={16}/>{notice}</div>}
            <div className="benefits"><span><b>ϟ</b> Fast Scanning</span><span><ShieldCheck/> Accurate Results</span><span><BarChart3/> Detailed Report</span></div>
          </div>
          <div className="hero-art"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="shield-art"><ShieldCheck size={76}/></div><div className="laptop"><div className="laptop-screen"><div className="screen-dots"><i/><i/><i/></div><div className="broken-symbol"><Link2 size={82}/><b>?</b></div><div className="screen-lines"><i/><i/><i/></div></div><div className="laptop-base"/></div><div className="warning-art"><AlertTriangle size={43}/></div></div>
        </section>

        <section className="stats-grid">
          <Stat icon={<Globe2/>} value={total.toLocaleString()} label="Total Links Found" tone="blue"/>
          <Stat icon={<Check/>} value={working.toLocaleString()} label="Working Links" tone="green"/>
          <Stat icon={<AlertTriangle/>} value={broken.toLocaleString()} label="Broken Links" tone="red"/>
          <Stat icon={<Clock3/>} value={report?`${report.durationSeconds}s`:"—"} label="Scan Time" tone="purple"/>
        </section>

        <section className="dashboard-grid">
          <div className="panel overview">
            <div className="panel-title"><BarChart3/><h3>Scan Overview</h3></div>
            {report ? <><div className="overview-content"><div className="donut" style={{"--health":`${health}%`}}><div><strong>{health}%</strong><span>Healthy</span></div></div><div className="legend"><span><i className="green-dot"/>Working Links <b>({working})</b></span><span><i className="red-dot"/>Broken Links <b>({broken})</b></span></div></div><div className={`health-message ${health>=80?"good":"warn"}`}><CheckCircle2 size={19}/>{health>=80?"Great! Your website is mostly healthy.":"Some links need attention. Review the broken links below."}</div></>
            : <div className="empty-overview"><div className="empty-ring"><Globe2 size={34}/></div><strong>Your website health report</strong><span>Enter a URL above to scan and see your results here.</span></div>}
          </div>
          <div className="panel details">
            <div className="panel-title"><AlertTriangle/><h3>Broken Links Details</h3><button className="view-all" onClick={()=>setShowAll(!showAll)}>{showAll?"Show Less":"View All"} <ArrowUpRight size={16}/></button></div>
            {links.length ? <div className="table-wrap"><table><thead><tr><th>#</th><th>URL</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleLinks.filter(x=>x.status==="Broken").map((link,i)=><tr key={link.url}><td>{i+1}</td><td className="url-cell" title={link.url}>{link.url}</td><td><span className="status-pill">{link.statusCode?`${link.statusCode} ${link.statusCode===404?"Not Found":""}`:link.error||"Failed"}</span></td><td><button className="fix-btn" onClick={()=>setSelected(link)}><Wrench size={14}/> Inspect</button></td></tr>)}</tbody></table>{links.filter(x=>x.status==="Broken").length===0&&<div className="all-good"><CheckCircle2/> No broken links found. Nice work!</div>}</div>
            : <div className="empty-table"><div className="empty-icon"><Link2/></div><strong>No scan results yet</strong><span>Your broken URLs will appear here after scanning.</span></div>}
            {report&&<div className="report-footer"><span>Scanned: {fmtDate(report.createdAt)}</span><span>{report.targetUrl}</span></div>}
          </div>
        </section>
        {report&&<section className="panel trend-panel"><div className="panel-title"><Activity/><h3>Link Status Distribution</h3></div><div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData}><defs><linearGradient id="workingFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#12b981" stopOpacity={.28}/><stop offset="100%" stopColor="#12b981" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e9eef7"/><XAxis dataKey="name" axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="value" stroke="#0b74ff" fill="url(#workingFill)" strokeWidth={3}/></AreaChart></ResponsiveContainer></div></section>}

        <section className="below-content">
          <div className="below-heading"><span className="below-kicker">BUILT FOR HEALTHIER WEBSITES</span><h2>Keep every link working. Keep every visitor moving.</h2><p>Broken links can interrupt a visitor's journey. LinkGuard helps you find those issues so you can review them and keep your website experience smooth.</p></div>
          <div className="value-grid">
            <article className="value-card"><div className="value-icon blue-value"><Globe2/></div><h3>Improve user experience</h3><p>Help visitors reach the pages and resources they expect without running into missing destinations.</p></article>
            <article className="value-card"><div className="value-icon green-value"><ShieldCheck/></div><h3>Support website health</h3><p>Regular link checks make it easier to spot outdated URLs and keep your website well maintained.</p></article>
            <article className="value-card"><div className="value-icon purple-value"><BarChart3/></div><h3>Review clear results</h3><p>See working and broken link counts together, then inspect the URLs that need your attention.</p></article>
          </div>
          <section className="how-panel"><div className="how-copy"><span className="below-kicker">SIMPLE THREE-STEP PROCESS</span><h2>How LinkGuard works</h2><p>Start with a website address and let LinkGuard organize the results for review.</p></div><div className="steps-grid"><div className="step-item"><span>01</span><div><h3>Enter your URL</h3><p>Add the public website address you want to check.</p></div></div><div className="step-item"><span>02</span><div><h3>Scan and detect</h3><p>LinkGuard checks discovered pages and their links.</p></div></div><div className="step-item"><span>03</span><div><h3>Review and fix</h3><p>Inspect broken URLs and the pages where they were found.</p></div></div></div></section>
          <div className="health-tip"><div className="tip-mark"><CheckCircle2/></div><div><strong>A small website maintenance habit</strong><p>Run a link scan after publishing new pages, moving content, or updating navigation. Fixing outdated destinations early can prevent visitor frustration.</p></div></div>
        </section>
      </div>}

      {active==="Scan History"&&<div className="subpage"><PageHeading title="Scan History" subtitle="Review your previous website scans."/><div className="panel history-panel">{history.length?history.map(item=><button className="history-row" key={item._id} onClick={()=>openReport(item._id)}><div className="history-icon"><Globe2/></div><div className="history-info"><strong>{item.targetUrl}</strong><span>{fmtDate(item.createdAt)}</span></div><div className="history-stats"><b>{item.totalLinks} links</b><span className={item.brokenLinks?"bad-text":"good-text"}>{item.brokenLinks} broken</span></div><ChevronRight/></button>):<div className="empty-table"><History size={35}/><strong>No scan history yet</strong><span>Your completed scans will be listed here.</span></div>}</div></div>}
      {active==="Settings"&&<div className="subpage"><PageHeading title="Settings" subtitle="Manage your LinkGuard scanning preferences."/><div className="panel settings-panel"><h3>Scan configuration</h3><div className="setting-row"><div><strong>Maximum pages per scan</strong><span>Current safe default: 12 pages</span></div><b>12</b></div><div className="setting-row"><div><strong>Maximum discovered links</strong><span>Current safe default: 100 links</span></div><b>100</b></div><div className="setting-row"><div><strong>Request timeout</strong><span>Maximum wait for a URL response</span></div><b>9 seconds</b></div><p className="muted-note">These protective limits are configured on the server to keep scans lightweight and reliable.</p></div></div>}
      {active==="About"&&<div className="subpage"><PageHeading title="About LinkGuard" subtitle="A smarter way to monitor website link health."/><div className="panel about-panel"><div className="about-logo"><ShieldCheck size={45}/></div><h2>Link<span>Guard</span></h2><p>LinkGuard crawls a public website, collects links from discovered pages, and checks their HTTP responses to help you find broken URLs.</p><div className="about-chips"><span>React</span><span>Node.js</span><span>Express</span><span>MongoDB</span></div></div></div>}
      {active==="Help & Support"&&<div className="subpage"><PageHeading title="Help & Support" subtitle="Quick guidance for accurate website scans."/><div className="panel help-panel"><h3>How to scan a website</h3><ol><li>Enter a public website URL including its domain.</li><li>Select <b>Scan Website</b> and wait for the crawler to collect links.</li><li>Review working and broken link counts.</li><li>Select <b>Inspect</b> to view a broken URL and its source page.</li></ol><div className="help-note"><Info/> Only scan websites you own or have permission to test. Some websites block automated requests or require browser rendering.</div></div></div>}
      <footer className="main-footer">© 2025 LinkGuard · Built for healthier websites</footer>
    </main>
    {menu&&<button className="mobile-backdrop" onClick={()=>setMenu(false)} aria-label="Close menu"/>}
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setSelected(null)}><X/></button><div className="modal-icon"><AlertTriangle/></div><h3>Broken link details</h3><p className="modal-url">{selected.url}</p><div className="detail-line"><span>Detected status</span><b className="bad-text">{selected.statusCode||selected.error||"Failed"}</b></div><div className="detail-line"><span>Found on page</span><b className="source-url">{selected.source||"—"}</b></div><p className="modal-hint">Open the URL and its source page to inspect the issue. LinkGuard cannot safely guess a replacement URL.</p><div className="modal-actions"><a href={selected.url} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open broken URL</a><a href={selected.source} target="_blank" rel="noreferrer"><ExternalLink size={16}/> Open source page</a></div></div></div>}
  </div>;
}
function Stat({icon,value,label,tone}){return <div className={`stat-card ${tone}`}><div className="stat-icon">{icon}</div><div><strong>{value}</strong><span>{label}</span></div></div>}
function PageHeading({title,subtitle}){return <div className="page-heading"><h1>{title}</h1><p>{subtitle}</p></div>}
