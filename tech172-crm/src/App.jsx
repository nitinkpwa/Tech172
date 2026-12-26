import { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { LogoMark, Wordmark, NavIcon } from "./brand.jsx";
import { DARK_THEME, LIGHT_THEME } from "./theme.js";


// ─── BRAND ASSETS ───────────────────────────────────────────

const API         = "https://engine.tech172.workers.dev";
const STORAGE_KEY = "qgensun_key";

// Tags are always same colors — they have semantic meaning regardless of theme
const TAG = {
  open:          { bg:"rgba(109,40,217,.10)", border:"rgba(109,40,217,.28)",  text:"#6D28D9", dot:"#7C3AED", label:"Open"          },
  cold:          { bg:"rgba(2,132,199,.10)", border:"rgba(2,132,199,.28)",  text:"#0369A1", dot:"#0284C7", label:"Cold"          },
  warm:          { bg:"rgba(194,65,12,.10)",  border:"rgba(194,65,12,.28)",   text:"#C2410C", dot:"#EA580C", label:"Warm"          },
  hot:           { bg:"rgba(220,38,38,.10)",  border:"rgba(220,38,38,.28)",   text:"#DC2626", dot:"#EF4444", label:"Hot"           },
  acquired:      { bg:"rgba(21,128,61,.10)", border:"rgba(21,128,61,.24)",  text:"#15803D", dot:"#16A34A", label:"Acquired"      },
  disqualified:  { bg:"rgba(75,85,99,.10)",border:"rgba(75,85,99,.24)", text:"#4B5563",    dot:"#6B7280",    label:"Disqualified"  },
};
const STATUS = {
  APPROVED:{ bg:"rgba(0,217,126,0.12)", border:"rgba(0,217,126,0.3)", text:"#00c977", label:"Active"   },
  PENDING: { bg:"rgba(255,152,0,0.12)", border:"rgba(255,152,0,0.3)", text:"#ffb300", label:"Pending"  },
  REJECTED:{ bg:"rgba(255,59,59,0.12)", border:"rgba(255,59,59,0.3)", text:"#ff4444", label:"Rejected" },
  PAUSED:  { bg:"rgba(41,182,246,0.1)", border:"rgba(41,182,246,0.3)",text:"#29b6f6", label:"Paused"  },
};
const CAT_ICON = { MARKETING:"📣", UTILITY:"🔧", AUTHENTICATION:"🔐" };
const NAV = [
  { id:"inbox",     icon:"inbox", label:"Inbox"     },
  { id:"contacts",  icon:"contacts", label:"Contacts"  },
  { id:"campaigns", icon:"campaigns", label:"Campaigns" },
  { id:"templates", icon:"templates", label:"Templates" },
  { id:"ai_agent",  icon:"ai_agent", label:"AI Agent"  },
  { id:"people",    icon:"people", label:"People"    },
  { id:"chatbox",   icon:"chatbox", label:"Chatbox"   },
  { id:"profile",   icon:"profile", label:"Profile"   },
  { id:"reminders", icon:"reminders", label:"Reminders" },
];
const PALETTE = ["#2e7d32","#1565c0","#ad1457","#6a1b9a","#e65100","#00838f"];

// relTime defined in msgTime block above

// Parse any timestamp string → JS Date (UTC)
const toIST = (ts) => {
  if(!ts) return null;
  const s = typeof ts==="string"
    ? (ts.includes("T") ? ts : ts.replace(" ","T") + (ts.endsWith("Z")?"":"Z"))
    : ts;
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
};

// Format time using IST offset arithmetic (safe everywhere — no timeZone option)
const fmtTime = (d) => {
  // IST = UTC + 5:30
  const ist = new Date(d.getTime() + 5.5*60*60*1000);
  let h = ist.getUTCHours(), m = ist.getUTCMinutes();
  const ap = h>=12?"pm":"am";
  h = h%12||12;
  return h+":"+(m<10?"0"+m:m)+" "+ap;
};

const fmtDate = (d) => {
  const ist = new Date(d.getTime() + 5.5*60*60*1000);
  const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return ist.getUTCDate()+" "+months[ist.getUTCMonth()];
};

const msgTime = (ts) => {
  if (!ts) return "";
  const d = toIST(ts);
  if(!d) return "";
  const now = new Date();
  const istOff = 5.5*60*60*1000;
  const dD   = new Date(d.getTime()+istOff).toISOString().slice(0,10);
  const nowD = new Date(now.getTime()+istOff).toISOString().slice(0,10);
  const yest = new Date(now.getTime()+istOff-86400000).toISOString().slice(0,10);
  const t = fmtTime(d);
  if(dD===nowD)   return t;
  if(dD===yest)   return "Yesterday "+t;
  return fmtDate(d)+" "+t;
};

const relTime = iso => {
  if (!iso) return "";
  const d = toIST(iso);
  if(!d) return "";
  const s = Math.floor((Date.now()-d.getTime())/1000);
  if(s<60)    return "just now";
  if(s<3600)  return Math.floor(s/60)+"m ago";
  if(s<86400) return Math.floor(s/3600)+"h ago";
  if(s<172800) return "Yesterday";
  return fmtDate(d);
};
// Extract industry/category/license from conversation messages
const extractLeadInfo = (msgs=[]) => {
  const text = msgs.map(m=>m.text||m.content||"").join(" ").toLowerCase();
  
  // Industry detection from conversation content
  let industry = "";
  if(/pharma|pcd|medicine|medical|drug|distributor|franchise/.test(text))  industry="💊 Pharma";
  else if(/real estate|property|plot|flat|builder|realty|land/.test(text)) industry="🏠 Real Estate";
  else if(/immigrat|visa|passport|canada|australia|uk|pr |study abroad/.test(text)) industry="✈️ Immigration";
  else if(/automobile|car|bike|vehicle|motor|dealer/.test(text))            industry="🚗 Automobile";
  else if(/school|college|institute|education|coaching|academy/.test(text)) industry="🎓 Education";
  else if(/restaurant|food|cafe|hotel|hospitality/.test(text))              industry="🍽️ F&B";
  else if(/software|it |tech|app|website|digital|saas/.test(text))          industry="💻 Tech";
  else if(/ecommerce|e-commerce|amazon|flipkart|online store/.test(text))   industry="🛒 E-Commerce";

  // Category — business type
  let category = "";
  if(/franchise|franchis/.test(text))       category="Franchise";
  else if(/wholesale|bulk|b2b/.test(text))  category="B2B";
  else if(/retail|shop|store/.test(text))   category="Retail";
  else if(/startup|new business/.test(text)) category="Startup";
  else if(/agency/.test(text))              category="Agency";

  // License — mentioned documents or licenses
  let license = "";
  if(/drug license|dl number|fda/.test(text))      license="Drug License";
  else if(/gst|gstin/.test(text))                  license="GST";
  else if(/rera|realty license/.test(text))         license="RERA";
  else if(/import export|iec code/.test(text))      license="IEC";

  return { industry, category, license };
};
const initials = (n="") => { const s=(n==="undefined"||!n)?"?":n; return s.split(" ").slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"?"; };
const aColor   = (p="") => PALETTE[p.split("").reduce((a,c)=>a+c.charCodeAt(0),0)%PALETTE.length];

// ─── ATOMS ───────────────────────────────────────────────────
const Spin = ({sz=18,c="var(--accent)"})=>(
  <span style={{display:"inline-block",width:sz,height:sz,border:"2px solid "+c+"18",borderTop:"2px solid "+c,borderRadius:"50%",animation:"spin .7s cubic-bezier(.42,0,.58,1) infinite",flexShrink:0}}/>
);
const Toast = ({msg,type})=>(
  <div className="toast-wrap" style={{position:"fixed",bottom:80,left:"50%",transform:"translateX(-50%)",zIndex:9999,padding:"12px 22px",borderRadius:28,fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:8,boxShadow:"0 8px 32px rgba(0,0,0,0.4)",animation:"fadeUp .22s cubic-bezier(.22,1,.36,1)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",background:type==="error"?"var(--redbg)":"var(--greenbg)",border:"1px solid "+(type==="error"?"var(--red)":"var(--green)"),color:type==="error"?"var(--red)":"var(--green)",maxWidth:"90vw",wordBreak:"break-word"}}>
    {type==="error"?"⚠️":"✅"} {msg}
  </div>
);

// ─── LOGIN ────────────────────────────────────────────────────
function Login({onSuccess,dark,onToggle}){
  const [k,setK]=useState(""); const [ld,setLd]=useState(false); const [er,setEr]=useState("");
  const go=async()=>{
    if(!k.trim())return; setLd(true); setEr("");
    try{
      const r=await fetch(`${API}/auth`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({key:k.trim()})});
      const d=await r.json().catch(()=>({}));
      if(d.valid){
        localStorage.setItem(STORAGE_KEY,k.trim()); onSuccess(k.trim());
      } else if(r.status===500 && d.error) {
        // Worker misconfiguration — missing env vars, DB not bound, etc.
        setEr("Worker config error: " + d.error);
      } else {
        setEr("Invalid key. Please try again."); setK("");
      }
    }catch(e){
      console.error("Auth error:", e);
      setEr("Cannot reach server. Check API URL in App.jsx is correct.");
    }
    setLd(false);
  };
  return(
    <div className="ho-login">
      <div className="ho-theme-float">
        <ThemeToggle dark={dark} onToggle={onToggle}/>
      </div>
      <section className="ho-login-brand">
        <div>
          <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:28}}>
            <LogoMark size={48}/>
            <div>
              <Wordmark/>
              <div style={{fontSize:11,color:"var(--txt3)",marginTop:4,letterSpacing:".08em",textTransform:"uppercase"}}>Tech 172 Intelligence</div>
            </div>
          </div>
          <div className="ho-login-kicker">Lead operations platform</div>
          <h1>You focus on business. AI handles the leads.</h1>
          <p>Capture leads. Understand conversations. Follow up automatically. Convert opportunities.</p>
          <div className="ho-login-points">
            <div className="ho-login-point"><div><strong>Inbox intelligence</strong><span>Read every WhatsApp conversation with context, scores, and next actions.</span></div></div>
            <div className="ho-login-point"><div><strong>Automated follow-up</strong><span>Keep opportunities moving with reminders, templates, and campaign control.</span></div></div>
            <div className="ho-login-point"><div><strong>Qualified pipeline</strong><span>See hot, warm, and cold demand clearly before your team spends time.</span></div></div>
          </div>
        </div>
        <div className="ho-login-parent">A Tech 172 Intelligence product</div>
      </section>
      <section className="ho-login-panel">
        <div className="ho-login-card fadeUp">
          <h2>Sign in to HandsOff.ai</h2>
          <div className="sub">Enter your dashboard access key to open the workspace.</div>
          <label className="ho-login-label" htmlFor="access-key">Access key</label>
          <input id="access-key" className="focus-in ho-login-input" type="password" placeholder="••••••••••••"
            value={k} onChange={e=>{setK(e.target.value);setEr("");}} onKeyDown={e=>e.key==="Enter"&&go()}
            autoComplete="current-password"/>
          {er&&<div className="ho-login-error">{er}</div>}
          <button className="ho-login-btn" onClick={go} disabled={ld||!k.trim()}>
            {ld?<><Spin sz={14} c="#fff"/> Verifying…</>:"Continue"}
          </button>
          <div className="ho-login-foot">Authorized personnel only</div>
        </div>
      </section>
    </div>
  );
}

// ─── APP ROOT ─────────────────────────────────────────────────
// ─── THEME TOGGLE COMPONENT ──────────────────────────────────
function ThemeToggle({dark, onToggle}){
  return(
    <button className={`theme-toggle ${dark?"dark":"light"}`} onClick={onToggle} title={dark?"Switch to Light Mode":"Switch to Dark Mode"} aria-label={dark?"Switch to light mode":"Switch to dark mode"}>
      <div className="theme-toggle-thumb"/>
    </button>
  );
}

export default function App(){
  const [key,setKey]=useState(()=>localStorage.getItem(STORAGE_KEY)||"");
  const [authed,setAuthed]=useState(false);
  const [checked,setChecked]=useState(false);
  const [dark,setDark]=useState(()=>localStorage.getItem("t172_theme")==="dark");

  // Apply CSS variables to :root whenever theme changes
  useEffect(()=>{
    const root = document.documentElement;
    const vars = dark ? DARK_THEME : LIGHT_THEME;
    // Parse CSS variable declarations: --name: value;
    const matches = vars.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g);
    for(const m of matches){
      root.style.setProperty("--"+m[1].trim(), m[2].trim());
    }
    document.documentElement.setAttribute("data-theme", dark?"dark":"light");
    const bg = dark ? "#090B10" : "#F5F7F8";
    document.documentElement.style.background = bg;
    document.body.style.background = bg;
    localStorage.setItem("t172_theme", dark?"dark":"light");
  },[dark]);

  useEffect(()=>{
    // Trust localStorage completely on load — no background re-validation.
    // The key is validated once at login. After that, only explicit logout
    // or 3 consecutive 401s from the API will clear it.
    const s=localStorage.getItem(STORAGE_KEY);
    if(s){ setKey(s); setAuthed(true); }
    setChecked(true);
  },[]);

  // ← hooks must be declared before any early returns
  const handleLogout = useCallback(()=>{
    localStorage.removeItem(STORAGE_KEY);
    setAuthed(false);
    setKey("");
  }, []);

  if(!checked) return(
    <div style={{minHeight:"100vh",background:"var(--bg)",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <Spin sz={28} c="var(--accent)"/>
    </div>
  );
  if(!authed) return(
    <><Login onSuccess={k=>{setKey(k);setAuthed(true);}} dark={dark} onToggle={()=>setDark(d=>!d)}/></>
  );
  return(
    <><CRM ak={key} dark={dark} onToggle={()=>setDark(d=>!d)} onLogout={handleLogout}/></>
  );
}

// ─── MESSAGE STATUS TICKS ────────────────────────────────────
// Single grey tick = sent (delivered to WhatsApp server)
// Double grey tick = delivered (reached recipient's phone)
// Double blue tick = read (recipient opened it)
function Ticks({status, ts}){
  if (!status) return null;

  const label = status==="sending"?"Sending…"
    : status==="sent"?"Sent"
    : status==="delivered"?"Delivered"
    : status==="read"?"Seen"
    : status==="failed"?"Failed"
    : "";
  const timeStr = ts ? msgTime(ts) : "";
  const title = timeStr ? `${label} · ${timeStr}` : label;

  // Sending — clock
  if (status==="sending") return(
    <span title={title} style={{flexShrink:0,display:"flex",alignItems:"center"}}>
      <svg width="12" height="12" viewBox="0 0 12 12" style={{opacity:.5}}>
        <circle cx="6" cy="6" r="5" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" fill="none"/>
        <path d="M6 3.5v2.5l1.8 1.1" stroke="rgba(255,255,255,0.7)" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
      </svg>
    </span>
  );

  // Failed — red !
  if (status==="failed") return(
    <span title={title} style={{flexShrink:0,display:"flex",alignItems:"center"}}>
      <svg width="12" height="12" viewBox="0 0 12 12">
        <circle cx="6" cy="6" r="5" stroke="var(--red)" strokeWidth="1.4" fill="none"/>
        <path d="M6 3.5v3" stroke="var(--red)" strokeWidth="1.4" strokeLinecap="round"/>
        <circle cx="6" cy="8.5" r=".8" fill="var(--red)"/>
      </svg>
    </span>
  );

  const delivered = status==="delivered"||status==="read";
  const read      = status==="read";
  const col       = read ? "#53bdeb" : "rgba(255,255,255,0.65)";

  if (!delivered) {
    // Single grey tick — sent to WhatsApp server
    return(
      <span title={title} style={{flexShrink:0,display:"flex",alignItems:"center"}}>
        <svg width="14" height="11" viewBox="0 0 14 11">
          <path d="M2 6l3.5 3.5L12 2" stroke={col} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
    );
  }
  // Double tick — delivered (grey) or read (blue)
  return(
    <span title={title} style={{flexShrink:0,display:"flex",alignItems:"center"}}>
      <svg width="20" height="11" viewBox="0 0 20 11">
        <path d="M1.5 6l3.5 3.5L12.5 2"  stroke={col} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
        <path d="M7 6l3.5 3.5L18 2"      stroke={col} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </span>
  );
}

// ─── LEAD SCORE BAR ──────────────────────────────────────────
// Score helpers
const scoreColor = s => s>=70?"var(--red)":s>=40?"#fb923c":s>=15?"#29b6f6":"var(--txt3)";
const scoreLabel = s => s>=70?"Hot":s>=40?"Warm":s>=15?"Cool":"New";
const scoreTip   = s => s>=70?"High intent — contact now!":s>=40?"Engaged — nurture this lead":s>=15?"Warming up — keep following up":"Just started — needs engagement";

// ── Tiny inline score badge for contact list rows ──
function ScorePill({score=0}){
  const s = Math.min(Math.max(score,0),100);
  if(s===0) return null;
  const color = scoreColor(s);
  const pct   = s;
  return(
    <div title={"Score: "+s+"/100 · "+scoreTip(s)}
      style={{display:"flex",alignItems:"center",gap:4,flexShrink:0}}>
      {/* Mini arc track */}
      <div style={{position:"relative",width:22,height:22,flexShrink:0}}>
        <svg width="22" height="22" viewBox="0 0 22 22" style={{transform:"rotate(-90deg)"}}>
          <circle cx="11" cy="11" r="8" fill="none" stroke="var(--border2)" strokeWidth="3"/>
          <circle cx="11" cy="11" r="8" fill="none" stroke={color} strokeWidth="3"
            strokeDasharray={String(2*Math.PI*8)}
            strokeDashoffset={String(2*Math.PI*8*(1-pct/100))}
            strokeLinecap="round"
            style={{transition:"stroke-dashoffset .5s cubic-bezier(.22,1,.36,1)"}}/>
        </svg>
        <span style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",
          fontSize:6,fontWeight:800,color,lineHeight:1}}>{s}</span>
      </div>
    </div>
  );
}

// ── Full score card for summary panel ──
function ScoreCard({score=0, aiReason="", aiScored=0}){
  const s = Math.min(Math.max(score,0),100);
  const color = scoreColor(s);
  const label = scoreLabel(s);
  const tip   = scoreTip(s);
  const r = 26;
  const circ = 2*Math.PI*r;

  // Score breakdown segments — visual only (estimated from score ranges)
  const segments = [
    {label:"Intent signals",val: Math.min(Math.round(s*0.40), 40), max:40, color:"var(--accent)"},
    {label:"Engagement",    val: Math.min(Math.round(s*0.25), 25), max:25, color:"var(--accent2)"},
    {label:"Recency",       val: Math.min(Math.round(s*0.20), 20), max:20, color:"#29b6f6"},
    {label:"Response rate", val: Math.min(Math.round(s*0.15), 15), max:15, color:"var(--green)"},
  ];

  return(
    <div style={{display:"flex",flexDirection:"column",gap:12}}>
      {/* Big ring + score */}
      <div style={{display:"flex",alignItems:"center",gap:14}}>
        <div style={{position:"relative",width:72,height:72,flexShrink:0}}>
          <svg width="72" height="72" viewBox="0 0 72 72">
            {/* Background track */}
            <circle cx="36" cy="36" r={r} fill="none" stroke="var(--border2)" strokeWidth="5"
              transform="rotate(-90 36 36)"/>
            {/* Score arc */}
            <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="5"
              strokeDasharray={circ}
              strokeDashoffset={circ*(1-s/100)}
              strokeLinecap="round"
              transform="rotate(-90 36 36)"
              style={{transition:"stroke-dashoffset .7s cubic-bezier(.22,1,.36,1),stroke .3s"}}/>
            {/* Glow circle behind */}
            <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="8" opacity=".08"
              strokeDasharray={circ} strokeDashoffset={circ*(1-s/100)}
              transform="rotate(-90 36 36)"/>
          </svg>
          {/* Center text */}
          <div style={{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
            <span style={{fontSize:18,fontWeight:900,color,lineHeight:1}}>{s}</span>
            <span style={{fontSize:7,color:"var(--txt3)",letterSpacing:.5,marginTop:1}}>/100</span>
          </div>
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:13,fontWeight:800,color}}>{label}</div>
          <div style={{fontSize:10,color:"var(--txt2)",marginTop:3,lineHeight:1.4}}>{tip}</div>
          {/* Priority badge + AI/keyword indicator */}
          <div style={{display:"flex",alignItems:"center",gap:5,flexWrap:"wrap",marginTop:6}}>
            <div style={{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 8px",borderRadius:8,border:"1px solid "+color+"44",background:color+"11"}}>
              <div style={{width:5,height:5,borderRadius:"50%",background:color}}/>
              <span style={{fontSize:9,fontWeight:700,color,letterSpacing:.4}}>
                {s>=70?"CONTACT NOW":s>=40?"FOLLOW UP":s>=15?"NURTURE":"ENGAGE"}
              </span>
            </div>
            <div style={{display:"inline-flex",alignItems:"center",gap:3,padding:"3px 7px",borderRadius:8,border:"1px solid var(--border2)",background:"var(--surface)"}}>
              <span style={{fontSize:9}}>{aiScored?"🧠":"🔤"}</span>
              <span style={{fontSize:8,fontWeight:700,color:"var(--txt3)",letterSpacing:.3}}>{aiScored?"AI SCORED":"KEYWORD"}</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI reason */}
      {aiReason&&(
        <div style={{padding:"8px 11px",borderRadius:9,background:"var(--accentbg)",border:"1px solid var(--accent)22",display:"flex",gap:7,alignItems:"flex-start"}}>
          <span style={{fontSize:11,flexShrink:0}}>{aiScored?"🧠":"🔤"}</span>
          <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5,fontStyle:"italic"}}>"{aiReason}"</div>
        </div>
      )}
      {/* Score breakdown bars */}
      <div style={{display:"flex",flexDirection:"column",gap:7}}>
        <div style={{fontSize:8,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:1}}>Score Breakdown</div>
        {segments.map(seg=>(
          <div key={seg.label} style={{display:"flex",alignItems:"center",gap:7}}>
            <span style={{fontSize:9,color:"var(--txt2)",minWidth:88,lineHeight:1}}>{seg.label}</span>
            <div style={{flex:1,height:4,background:"var(--border2)",borderRadius:2,overflow:"hidden"}}>
              <div style={{
                height:"100%",borderRadius:2,
                width:Math.round((seg.val/seg.max)*100)+"%",
                background:seg.color,
                transition:"width .6s cubic-bezier(.22,1,.36,1)",
                boxShadow:"0 0 6px "+seg.color+"66"
              }}/>
            </div>
            <span style={{fontSize:9,fontWeight:700,color:seg.color,minWidth:22,textAlign:"right"}}>{seg.val}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Legacy ScoreBar kept for hot alert popup ──
function ScoreBar({score=0, size="sm"}){
  const s = Math.min(Math.max(score,0),100);
  const color = scoreColor(s);
  const label = scoreLabel(s);
  if(size==="lg") return(
    <div style={{display:"flex",alignItems:"center",gap:8}}>
      <div style={{flex:1,height:6,background:"var(--bg2)",borderRadius:3,overflow:"hidden"}}>
        <div style={{width:s+"%",height:"100%",background:"linear-gradient(90deg,"+color+"88,"+color+")",borderRadius:3,transition:"width .4s"}}/>
      </div>
      <span style={{fontSize:11,fontWeight:700,color,minWidth:60}}>{s}{"/"}100 {label}</span>
    </div>
  );
  return(
    <div title={"Score: "+s+"/100 · "+scoreTip(s)} style={{display:"flex",alignItems:"center",gap:4}}>
      <div style={{width:36,height:4,background:"var(--bg2)",borderRadius:2,overflow:"hidden"}}>
        <div style={{width:s+"%",height:"100%",background:color,borderRadius:2,transition:"width .4s"}}/>
      </div>
      <span style={{fontSize:9,fontWeight:700,color,lineHeight:1}}>{s}</span>
    </div>
  );
}

// ─── ANALYTICS DASHBOARD COMPONENT ──────────────────────────
function AnalyticsDashboard({data,loading,onRefresh,range,onRangeChange,fromDate,toDate,onFromChange,onToChange,conts=[],aiInsight,aiInsightLoad,onAiAnalyze}){
  const o = data?.overview || {};
  const daily = data?.daily || [];
  const topLeads = data?.top_leads || [];

  const StatCard = ({icon,label,value,sub,color="var(--accent)",bg="var(--accentbg)",idx=0})=>(
    <div className="hov-card" style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 18px",boxShadow:"var(--shadow3)",flex:1,minWidth:130,animation:"scaleIn .25s cubic-bezier(.22,1,.36,1) both",animationDelay:idx*.05+"s",cursor:"default"}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
        <span style={{fontSize:20}}>{icon}</span>
        <span style={{fontSize:9,fontWeight:700,color,background:bg,padding:"2px 7px",borderRadius:6,letterSpacing:.4}}>{sub}</span>
      </div>
      <div style={{fontSize:24,fontWeight:800,color:"var(--txt)",fontFamily:"'Inter',sans-serif",lineHeight:1}}>{value}</div>
      <div style={{fontSize:11,color:"var(--txt2)",marginTop:4}}>{label}</div>
    </div>
  );

  // Simple bar chart for daily messages
  const maxVal = Math.max(...daily.map(d=>Math.max(d.incoming||0,d.outgoing||0)),1);

  if(loading&&!data) return(
    <div style={{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",height:"100%",gap:12}}>
      <Spin sz={28}/>
      <div style={{fontSize:12,color:"var(--txt3)"}}>Loading analytics…</div>
    </div>
  );

  const rangeLabel = {today:"Today",yesterday:"Yesterday","7d":"Last 7 Days","30d":"Last 30 Days",month:"This Month",lastmonth:"Last Month",all:"All Time",custom:"Custom Range"}[range]||"All Time";

  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>

      {/* ══ 1. DATE RANGE BAR — full width, always visible at top ══ */}
      <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,padding:"16px 18px",display:"flex",flexDirection:"column",gap:12}}>
        {/* Title row */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:18}}>📅</span>
            <div>
              <span style={{fontSize:15,fontWeight:800,color:"var(--txt)"}}>Campaign Analytics</span>
              <span style={{fontSize:11,color:"var(--accent)",fontWeight:700,marginLeft:10,padding:"3px 9px",borderRadius:8,background:"var(--accentbg)",border:"1px solid var(--accent)33"}}>
                {rangeLabel}
              </span>
            </div>
          </div>
          <button onClick={onRefresh}
            style={{display:"flex",alignItems:"center",gap:6,padding:"8px 16px",background:"var(--surface3)",border:"1.5px solid var(--border)",borderRadius:10,color:"var(--txt2)",fontSize:12,cursor:"pointer",fontWeight:600}}>
            {loading?<Spin sz={11}/>:<span>↺</span>} Refresh
          </button>
        </div>
        {/* Range pills — solid fill active, scrollable on mobile */}
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {[
            {k:"today",     l:"Today"},
            {k:"yesterday", l:"Yesterday"},
            {k:"7d",        l:"7 Days"},
            {k:"30d",       l:"30 Days"},
            {k:"month",     l:"This Month"},
            {k:"lastmonth", l:"Last Month"},
            {k:"all",       l:"All Time"},
            {k:"custom",    l:"📅 Custom"},
          ].map(r=>(
            <button key={r.k} onClick={()=>onRangeChange(r.k)}
              style={{
                padding:"9px 16px",borderRadius:24,
                border:"1.5px solid "+(range===r.k?"var(--accent)":"var(--border)"),
                background:range===r.k?"var(--accent)":"transparent",
                color:range===r.k?"#fff":"var(--txt2)",
                fontSize:12,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap",
                transition:"all .18s cubic-bezier(.22,1,.36,1)",
                boxShadow:range===r.k?"0 4px 16px rgba(74,170,39,0.32)":"none",
              }}>
              {r.l}
            </button>
          ))}
        </div>
        {/* Custom date picker — shown inline when "Custom" active */}
        {range==="custom"&&(
          <div style={{display:"flex",alignItems:"center",gap:10,padding:"12px 16px",background:"var(--accentbg)",borderRadius:12,border:"1px solid var(--accent)33",animation:"fadeUp .2s ease",flexWrap:"wrap"}}>
            <span style={{fontSize:12,fontWeight:700,color:"var(--accent)"}}>From</span>
            <input type="date" value={fromDate} onChange={e=>onFromChange(e.target.value)}
              style={{padding:"8px 12px",borderRadius:9,border:"1.5px solid var(--accent)44",background:"var(--surface2)",color:"var(--txt)",fontSize:13,cursor:"pointer",fontWeight:600,outline:"none"}}/>
            <span style={{color:"var(--accent)",fontSize:18,fontWeight:700}}>→</span>
            <span style={{fontSize:12,fontWeight:700,color:"var(--accent)"}}>To</span>
            <input type="date" value={toDate} onChange={e=>onToChange(e.target.value)}
              style={{padding:"8px 12px",borderRadius:9,border:"1.5px solid var(--accent)44",background:"var(--surface2)",color:"var(--txt)",fontSize:13,cursor:"pointer",fontWeight:600,outline:"none"}}/>
            {fromDate&&toDate&&(
              <span style={{fontSize:11,color:"var(--accent)",fontWeight:600,marginLeft:4}}>✓ {fromDate} → {toDate}</span>
            )}
          </div>
        )}
      </div>

      {/* ══ 2. AI CAMPAIGN INSIGHTS — center of attention ══ */}
      <div style={{background:"var(--surface2)",border:"1.5px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
        {/* Header */}
        <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"var(--surface)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{width:38,height:38,borderRadius:11,background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,boxShadow:"0 4px 14px rgba(74,170,39,0.3)",flexShrink:0}}>🧠</div>
            <div>
              <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>AI Campaign Insights</div>
              <div style={{fontSize:11,color:"var(--txt2)"}}>Reads lead conversations, AI scores & pipeline</div>
            </div>
          </div>
          <button onClick={onAiAnalyze} disabled={aiInsightLoad||!data}
            style={{padding:"10px 20px",background:aiInsightLoad||!data?"var(--surface)":"linear-gradient(135deg,var(--accent),var(--accent2))",
              border:"none",borderRadius:10,color:aiInsightLoad||!data?"var(--txt3)":"#fff",
              fontSize:12,fontWeight:700,cursor:aiInsightLoad||!data?"not-allowed":"pointer",
              display:"flex",alignItems:"center",gap:7,flexShrink:0,
              boxShadow:aiInsightLoad||!data?"none":"0 4px 16px rgba(74,170,39,0.32)"}}>
            {aiInsightLoad?<><Spin sz={12} c="var(--txt3)"/>Analyzing…</>:<>🧠 Analyze Now</>}
          </button>
        </div>
        {/* Body */}
        <div style={{padding:"14px 18px",display:"flex",flexDirection:"column",gap:10}}>
          {!data&&<div style={{fontSize:12,color:"var(--txt3)"}}>Refresh data first, then click Analyze Now.</div>}
          {data&&!aiInsight&&!aiInsightLoad&&(
            <div style={{display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:"var(--accentbg)",borderRadius:10,border:"1px solid var(--accent)22"}}>
              <span style={{fontSize:22}}>💡</span>
              <div style={{fontSize:12,color:"var(--txt2)"}}>
                Click <strong style={{color:"var(--accent)"}}>Analyze Now</strong> — AI reads <strong style={{color:"var(--txt)"}}>{(data?.overview?.total_contacts||conts.length).toLocaleString()} leads</strong> ({data?.overview?.hot_leads||conts.filter(c=>c.tag==="hot").length} hot) in <strong style={{color:"var(--accent)"}}>{rangeLabel}</strong>.
              </div>
            </div>
          )}
          {aiInsightLoad&&<div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"var(--txt3)",padding:"6px 0"}}><Spin sz={13}/>Analyzing lead conversations and campaign data…</div>}
          {aiInsight&&!aiInsight.loading&&(
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {aiInsight.summary&&(
                <div style={{padding:"12px 14px",borderRadius:10,background:"var(--accentbg)",border:"1px solid var(--accent)22"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>📊 Campaign Summary</div>
                  <div style={{fontSize:13,fontWeight:600,color:"var(--txt)",lineHeight:1.6}}>{aiInsight.summary}</div>
                </div>
              )}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                {aiInsight.funnel&&(
                  <div style={{padding:"10px 12px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)"}}>
                    <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>🎯 Funnel</div>
                    <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{aiInsight.funnel}</div>
                  </div>
                )}
                {aiInsight.lead_quality&&(
                  <div style={{padding:"10px 12px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)"}}>
                    <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>👥 Lead Quality</div>
                    <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{aiInsight.lead_quality}</div>
                  </div>
                )}
              </div>
              {aiInsight.main_problem&&(
                <div style={{padding:"11px 14px",borderRadius:10,background:"rgba(239,68,68,0.07)",border:"1px solid #ef444333"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"#ef4444",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>🚨 Main Problem</div>
                  <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.5,fontWeight:500}}>{aiInsight.main_problem}</div>
                </div>
              )}
              {aiInsight.suggestions?.length>0&&(
                <div style={{padding:"11px 14px",borderRadius:10,background:"rgba(74,170,39,0.06)",border:"1px solid var(--accent)33"}}>
                  <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>⚡ Actionable Fixes</div>
                  {aiInsight.suggestions.map((s,i)=>(
                    <div key={i} style={{display:"flex",gap:8,marginBottom:i<aiInsight.suggestions.length-1?6:0}}>
                      <span style={{fontSize:11,fontWeight:800,color:"var(--accent)",flexShrink:0}}>{i+1}.</span>
                      <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{s}</span>
                    </div>
                  ))}
                </div>
              )}
              <button onClick={onAiAnalyze} disabled={aiInsightLoad}
                style={{padding:"8px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                🔄 Re-analyze
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ══ 3. STAT TILES ══ */}
      <div className="m-stat-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))",gap:10}}>
        <StatCard idx={0} icon="📤" label="Messages Sent"    value={(o.total_sent||0).toLocaleString()}     sub="OUTGOING"   color="var(--accent)"  bg="var(--accentbg)"/>
        <StatCard idx={1} icon="📥" label="Replies Received" value={(o.total_received||0).toLocaleString()} sub="INCOMING"   color="var(--txt)"     bg="var(--surface2)"/>
        <StatCard idx={2} icon="💬" label="Reply Rate"       value={(o.reply_rate||0)+"%"}                  sub="ENGAGEMENT" color="var(--green)"   bg="var(--surface2)"/>
        <StatCard idx={3} icon="🔥" label="Hot Leads"        value={(o.hot_leads||0).toLocaleString()}      sub="HOT"        color="var(--red)"     bg="var(--redbg)"/>
        <StatCard idx={4} icon="🌡️" label="Conversion Rate" value={(o.conversion_rate||0)+"%"}              sub="HOT/TOTAL"  color="var(--accent2)" bg="var(--accentbg)"/>
        <StatCard idx={5} icon="👥" label="Total Contacts"   value={(o.total_contacts||0).toLocaleString()}  sub="ALL TIME"   color="var(--green)"   bg="var(--greenbg)"/>
      </div>

      {/* Secondary row */}
      <div className="laptop-3col" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
        {[
          {icon:"🆕",label:"New Today",  value:o.new_today||0,      color:"var(--accent)"},
          {icon:"📅",label:"This Week",  value:o.new_this_week||0,   color:"#0288d1"},
          {icon:"📆",label:"This Month", value:o.new_this_month||0,  color:"#00897b"},
        ].map(s=>(
          <div key={s.label} style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:12,padding:"12px 14px",display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:22}}>{s.icon}</span>
            <div>
              <div style={{fontSize:20,fontWeight:800,color:s.color,lineHeight:1}}>{s.value}</div>
              <div style={{fontSize:10,color:"var(--txt2)",marginTop:2}}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Lead Pipeline bar */}
      <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 18px"}}>
        <div style={{fontSize:11,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>Lead Pipeline</div>
        <div style={{display:"flex",gap:0,height:10,borderRadius:6,overflow:"hidden",marginBottom:10}}>
          {[
            {v:o.hot_leads||0,  c:"#e53935"},
            {v:o.warm_leads||0, c:"#f57c00"},
            {v:o.cold_leads||0, c:"#90caf9"},
          ].map((seg,i)=>{
            const total=(o.total_contacts||1);
            const pct=Math.round((seg.v/total)*100);
            return pct>0?<div key={i} style={{width:pct+"%",background:seg.c,transition:"width .4s"}}/>:null;
          })}
        </div>
        <div style={{display:"flex",gap:16}}>
          {[
            {label:"Hot",  v:o.hot_leads||0,  c:"#e53935"},
            {label:"Warm", v:o.warm_leads||0,  c:"#f57c00"},
            {label:"Cold", v:o.cold_leads||0,  c:"#90caf9"},
          ].map(s=>(
            <div key={s.label} style={{display:"flex",alignItems:"center",gap:5,fontSize:12}}>
              <span style={{width:8,height:8,borderRadius:2,background:s.c,flexShrink:0}}/>
              <span style={{color:"var(--txt2)"}}>{s.label}</span>
              <span style={{fontWeight:700,color:"var(--txt)"}}>{s.v}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 14-day chart */}
      {daily.length>0&&(
        <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:14}}>14-Day Message Activity</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:4,height:70}}>
            {daily.map((d,i)=>{
              const inH=Math.round(((d.incoming||0)/maxVal)*70);
              const outH=Math.round(((d.outgoing||0)/maxVal)*70);
              const dayLabel=new Date(d.day).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
              return(
                <div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:1}} title={`${dayLabel}: ${d.incoming||0} in, ${d.outgoing||0} out`}>
                  <div style={{width:"100%",display:"flex",gap:1,alignItems:"flex-end",height:70}}>
                    <div style={{flex:1,height:inH||2,background:"var(--accent)",borderRadius:"2px 2px 0 0",minHeight:2}}/>
                    <div style={{flex:1,height:outH||2,background:"var(--border2)",borderRadius:"2px 2px 0 0",minHeight:2}}/>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{display:"flex",gap:12,marginTop:8}}>
            <div style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:"var(--txt2)"}}><span style={{width:8,height:8,background:"var(--accent)",borderRadius:2}}/> Incoming</div>
            <div style={{display:"flex",alignItems:"center",gap:4,fontSize:10,color:"var(--txt2)"}}><span style={{width:8,height:8,background:"var(--border2)",borderRadius:2}}/> Outgoing</div>
          </div>
        </div>
      )}

      {/* Most active this week */}
      {topLeads.length>0&&(
        <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 18px"}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>Most Active This Week</div>
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {topLeads.map((l,i)=>{
              const tg=l.tag||"cold";
              const TAG_C={hot:"#e53935",warm:"#f57c00",cold:"#1976d2"};
              return(
                <div key={l.phone} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 0",borderTop:i===0?"none":"1px solid var(--border)"}}>
                  <div style={{width:30,height:30,borderRadius:9,background:"var(--accentbg)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,fontWeight:700,color:"var(--accent)",flexShrink:0}}>{i+1}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{fontSize:12,fontWeight:600,color:"var(--txt)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{(l.name&&l.name!=="undefined")?l.name:l.phone}</div>
                    <div style={{fontSize:10,color:"var(--txt3)"}}>{l.phone}</div>
                  </div>
                  <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                    <span style={{fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:5,letterSpacing:.4,textTransform:"uppercase",background:TAG_C[tg]+"18",color:TAG_C[tg],border:"1px solid "+TAG_C[tg]+"33"}}>{tg}</span>
                    {(()=>{const ls=(conts.find(x=>x.phone===l.phone)?.lead_score)||0;return ls>0?<ScorePill score={ls}/>:null;})()}
                    <span style={{fontSize:12,fontWeight:700,color:"var(--accent)"}}>{l.msg_count}</span>
                    <span style={{fontSize:9,color:"var(--txt3)"}}>msgs</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
}

// ─── CREATE TEMPLATE MODAL ───────────────────────────────────
function CreateTemplateModal({ak, onClose, onCreated}){
  const [form, setForm]     = useState({
    name:"", category:"MARKETING", language:"en",
    headerType:"text", header:"", body:"", footer:"",
    buttons:[]
  });
  const [headerFile, setHeaderFile] = useState(null);
  const [headerFilePreview, setHeaderFilePreview] = useState(null);
  const headerFileRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState("");
  const [preview, setPreview] = useState(false);

  const set = (k,v) => setForm(p=>({...p,[k]:v}));

  const addButton = () => {
    if(form.buttons.length >= 3) return;
    setForm(p=>({...p, buttons:[...p.buttons,{type:"QUICK_REPLY",text:""}]}));
  };
  const removeButton = i => setForm(p=>({...p,buttons:p.buttons.filter((_,idx)=>idx!==i)}));
  const setBtn = (i,k,v) => setForm(p=>({...p,buttons:p.buttons.map((b,idx)=>idx===i?{...b,[k]:v}:b)}));

  const [uploadProgress, setUploadProgress] = useState("");

  const submit = async() => {
    if(!form.name.trim()) return setErr("Template name is required");
    if(!form.body.trim()) return setErr("Body text is required");
    if(!/^[a-z0-9_]+$/.test(form.name.toLowerCase().replace(/\s+/g,"_")))
      return setErr("Name can only contain letters, numbers and underscores");
    if(["image","video","document"].includes(form.headerType) && !headerFile)
      return setErr("Please upload a media file for the "+form.headerType+" header, or switch to Text header");

    setSaving(true); setErr(""); setUploadProgress("");
    try{
      let mediaId = null;

      // Step 1: Upload media file if needed
      if(headerFile && ["image","video","document"].includes(form.headerType)){
        setUploadProgress("Uploading "+form.headerType+" to Meta…");
        const fd = new FormData();
        fd.append("file", headerFile, headerFile.name);
        fd.append("type", form.headerType);
        const up = await fetch(`${API}/templates/upload-media`,{
          method:"POST",
          headers:{"X-Access-Key":ak},
          body: fd,
        });
        const upData = await up.json().catch(()=>({}));
        if(!up.ok) throw new Error(upData.error || "Media upload failed — check file size/format");
        mediaId = upData.media_id;
        setUploadProgress("Media uploaded ✓ — creating template…");
      }

      // Step 2: Create template with optional media_id
      const payload = {
        name:       form.name.toLowerCase().replace(/\s+/g,"_"),
        category:   form.category,
        language:   form.language,
        headerType: form.headerType,
        header:     form.header,
        mediaId:    mediaId,
        body:       form.body,
        footer:     form.footer,
        buttons:    form.buttons,
      };
      const r = await fetch(`${API}/templates`,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body: JSON.stringify(payload),
      });
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error||d.message||"Submission failed (HTTP "+r.status+")");
      onCreated();
      onClose();
    }catch(e){ setErr(e.message); }
    finally{ setSaving(false); setUploadProgress(""); }
  };

  const inp = {width:"100%",background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:9,padding:"10px 13px",color:"var(--txt)",fontSize:13,outline:"none",fontFamily:"'Inter',sans-serif"};
  const lbl = {fontSize:11,fontWeight:600,color:"var(--txt2)",marginBottom:5,display:"block"};

  return(
    <div style={{position:"fixed",inset:0,zIndex:10000,background:"rgba(0,0,0,.45)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}
      onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:"var(--bg2)",borderRadius:20,width:"100%",maxWidth:600,maxHeight:"92vh",overflow:"hidden",display:"flex",flexDirection:"column",boxShadow:"0 24px 80px rgba(0,0,0,0.7)",border:"1px solid var(--border2)"}}>

        {/* Header */}
        <div style={{padding:"18px 22px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0}}>
          <div>
            <div style={{fontWeight:800,fontSize:18,color:"var(--txt)",letterSpacing:-0.4}}>Create Template</div>
            <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>Submits directly to Meta for review</div>
          </div>
          <button onClick={onClose} style={{background:"none",border:"none",fontSize:22,cursor:"pointer",color:"var(--txt3)",lineHeight:1}}>×</button>
        </div>

        {/* Body */}
        <div style={{overflowY:"auto",padding:"20px 22px",display:"flex",flexDirection:"column",gap:16}}>

          {/* Name + Category + Language row */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12}}>
            <div>
              <label style={lbl}>Template Name *</label>
              <input style={inp} placeholder="e.g. my_pharma_offer"
                value={form.name} onChange={e=>set("name",e.target.value.toLowerCase().replace(/\s/g,"_").replace(/[^a-z0-9_]/g,""))}/>
              <div style={{fontSize:9,color:"var(--txt3)",marginTop:3}}>Only a–z, 0–9, underscore</div>
            </div>
            <div>
              <label style={lbl}>Category *</label>
              <select style={{...inp,cursor:"pointer"}} value={form.category} onChange={e=>set("category",e.target.value)}>
                <option value="MARKETING">📣 Marketing</option>
                <option value="UTILITY">🔧 Utility</option>
                <option value="AUTHENTICATION">🔐 Authentication</option>
              </select>
            </div>
            <div>
              <label style={lbl}>Language</label>
              <select style={{...inp,cursor:"pointer"}} value={form.language} onChange={e=>set("language",e.target.value)}>
                <option value="en">English</option>
                <option value="en_US">English (US)</option>
                <option value="hi">Hindi</option>
                <option value="en_IN">English (India)</option>
              </select>
            </div>
          </div>

          {/* Header — type + content */}
          <div>
            <label style={lbl}>Header <span style={{color:"var(--txt3)",fontWeight:400}}>(Optional)</span></label>
            {/* Header type selector */}
            <div style={{display:"flex",gap:6,marginBottom:10}}>
              {[["text","📝 Text"],["image","🖼️ Image"],["video","🎥 Video"],["document","📎 Doc"]].map(([t,lText])=>(
                <button key={t} onClick={()=>{set("headerType",t);setHeaderFile(null);setHeaderFilePreview(null);}}
                  style={{flex:1,padding:"7px 4px",borderRadius:8,border:"1.5px solid",
                    borderColor:form.headerType===t?"var(--accent)":"var(--border)",
                    background:form.headerType===t?"var(--accentbg)":"var(--surface)",
                    color:form.headerType===t?"var(--accent)":"var(--txt2)",
                    fontSize:10,fontWeight:700,cursor:"pointer",transition:"all .15s"}}>
                  {lText}
                </button>
              ))}
            </div>
            {/* Text header */}
            {form.headerType==="text" ? (
              <>
                <input style={inp} placeholder="Short header line e.g. 🔥 Special Offer"
                  value={form.header} onChange={e=>set("header",e.target.value)} maxLength={60}/>
                <div style={{fontSize:9,color:"var(--txt3)",marginTop:3}}>{form.header.length}/60</div>
              </>
            ) : (
              /* Media header upload */
              <div>
                <input type="file" ref={headerFileRef} style={{display:"none"}}
                  accept={form.headerType==="image"?"image/*":form.headerType==="video"?"video/*":"application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,*/*"}
                  onChange={e=>{
                    const f=e.target.files?.[0]; if(!f) return;
                    setHeaderFile(f); setHeaderFilePreview(URL.createObjectURL(f));
                  }}/>
                <div onClick={()=>headerFileRef.current?.click()}
                  style={{border:"2px dashed var(--border2)",borderRadius:10,padding:"20px 16px",textAlign:"center",cursor:"pointer",background:"var(--surface)",transition:"border-color .15s"}}
                  onMouseEnter={e=>e.currentTarget.style.borderColor="var(--accent)"}
                  onMouseLeave={e=>e.currentTarget.style.borderColor="var(--border2)"}>
                  {headerFilePreview ? (
                    form.headerType==="image" ? (
                      <img src={headerFilePreview} alt="header preview"
                        style={{maxHeight:120,maxWidth:"100%",borderRadius:8,objectFit:"contain"}}/>
                    ) : (
                      <div style={{fontSize:13,fontWeight:600,color:"var(--txt)"}}>{headerFile?.name}</div>
                    )
                  ) : (
                    <>
                      <div style={{fontSize:28,marginBottom:6}}>
                        {form.headerType==="image"?"🖼️":form.headerType==="video"?"🎥":"📎"}
                      </div>
                      <div style={{fontSize:12,color:"var(--txt2)",fontWeight:600,marginBottom:3}}>
                        Click to upload {form.headerType}
                      </div>
                      <div style={{fontSize:10,color:"var(--txt3)"}}>
                        {form.headerType==="image"?"JPG, PNG, WEBP up to 5MB":form.headerType==="video"?"MP4 up to 16MB":"PDF, DOCX up to 10MB"}
                      </div>
                    </>
                  )}
                </div>
                {!headerFilePreview&&(
                  <div style={{marginTop:6,fontSize:10,color:"var(--txt3)",lineHeight:1.5}}>
                    ⚠️ Must be a real file from your device. Max:
                    {form.headerType==="image"?" 5MB · JPG/PNG/WEBP":form.headerType==="video"?" 16MB · MP4":" 10MB · PDF/DOCX"}
                  </div>
                )}
                {headerFile&&(
                  <div style={{marginTop:6,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <span style={{fontSize:11,color:"var(--accent)",fontWeight:600}}>✓ {headerFile.name} ({(headerFile.size/1024/1024).toFixed(1)}MB)</span>
                    <button onClick={()=>{setHeaderFile(null);setHeaderFilePreview(null);if(headerFileRef.current)headerFileRef.current.value="";}}
                      style={{fontSize:10,color:"var(--txt3)",background:"none",border:"none",cursor:"pointer",padding:0}}>
                      × Remove
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Body */}
          <div>
            <label style={lbl}>Message Body *</label>
            <textarea style={{...inp,resize:"vertical",minHeight:100,lineHeight:1.6}}
              placeholder={"Hello {{1}},\n\nWe help businesses generate verified leads using Meta Ads + WhatsApp automation.\n\nReply DEMO to see how it works."}
              value={form.body} onChange={e=>set("body",e.target.value)} maxLength={1024}/>
            <div style={{fontSize:9,color:"var(--txt3)",marginTop:3}}>{form.body.length}/1024 · Use {"{{1}}"} {"{{2}}"} for variables</div>
          </div>

          {/* Footer */}
          <div>
            <label style={lbl}>Footer <span style={{color:"var(--txt3)",fontWeight:400}}>(Optional)</span></label>
            <input style={inp} placeholder="e.g. Reply STOP to unsubscribe"
              value={form.footer} onChange={e=>set("footer",e.target.value)} maxLength={60}/>
          </div>

          {/* Buttons */}
          <div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
              <label style={{...lbl,marginBottom:0}}>Buttons <span style={{color:"var(--txt3)",fontWeight:400}}>(Optional · max 3)</span></label>
              {form.buttons.length<3&&(
                <button onClick={addButton}
                  style={{fontSize:11,fontWeight:600,color:"var(--accent)",background:"var(--accentbg)",border:"none",borderRadius:7,padding:"4px 10px",cursor:"pointer"}}>
                  + Add Button
                </button>
              )}
            </div>
            {form.buttons.map((btn,i)=>(
              <div key={i} style={{display:"flex",gap:8,marginBottom:8,alignItems:"center"}}>
                <select style={{...inp,width:130,flexShrink:0}} value={btn.type} onChange={e=>setBtn(i,"type",e.target.value)}>
                  <option value="QUICK_REPLY">Quick Reply</option>
                  <option value="URL">URL</option>
                  <option value="PHONE_NUMBER">Call</option>
                </select>
                <input style={{...inp,flex:1}} placeholder="Button text" value={btn.text} onChange={e=>setBtn(i,"text",e.target.value)} maxLength={25}/>
                {btn.type==="URL"&&<input style={{...inp,flex:1}} placeholder="https://..." value={btn.url||""} onChange={e=>setBtn(i,"url",e.target.value)}/>}
                {btn.type==="PHONE_NUMBER"&&<input style={{...inp,flex:1}} placeholder="+91XXXXXXXXXX" value={btn.phone||""} onChange={e=>setBtn(i,"phone",e.target.value)}/>}
                <button onClick={()=>removeButton(i)} style={{background:"none",border:"none",fontSize:18,cursor:"pointer",color:"var(--txt3)",flexShrink:0}}>×</button>
              </div>
            ))}
          </div>

          {/* Preview */}
          {form.body&&(
            <div style={{background:"#e8f5e9",border:"1px solid #a8dfc0",borderRadius:12,padding:"14px 16px"}}>
              <div style={{fontSize:10,fontWeight:700,color:"#1a7a4a",letterSpacing:.8,marginBottom:8}}>PREVIEW</div>
              {form.header&&<div style={{fontWeight:700,fontSize:13,color:"var(--txt)",marginBottom:4}}>{form.header}</div>}
              <div style={{fontSize:13,color:"var(--txt)",lineHeight:1.6,whiteSpace:"pre-wrap"}}>{form.body}</div>
              {form.footer&&<div style={{fontSize:11,color:"var(--txt2)",marginTop:4}}>{form.footer}</div>}
              {form.buttons.length>0&&(
                <div style={{display:"flex",gap:6,marginTop:10,flexWrap:"wrap"}}>
                  {form.buttons.map((b,i)=>(
                    <span key={i} style={{padding:"5px 12px",background:"var(--surface2)",border:"1px solid #a8dfc0",borderRadius:6,fontSize:11,fontWeight:600,color:"#1a7a4a"}}>{b.text||"Button"}</span>
                  ))}
                </div>
              )}
            </div>
          )}

          {err&&<div style={{fontSize:12,color:"#dc2626",background:"#fff0f0",border:"1px solid #fca5a5",borderRadius:8,padding:"10px 14px"}}>⚠ {err}</div>}
        </div>

        {/* Footer actions */}
        <div style={{padding:"14px 22px",borderTop:"1px solid var(--border)",display:"flex",gap:10,justifyContent:"flex-end",flexShrink:0,background:"var(--bg2)"}}>
          <button onClick={onClose} style={{padding:"10px 20px",background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:10,fontSize:13,color:"var(--txt2)",cursor:"pointer",fontWeight:600}}>Cancel</button>
          {uploadProgress&&<div style={{fontSize:11,color:"var(--accent)",fontWeight:600,display:"flex",alignItems:"center",gap:6}}><Spin sz={11}/>  {uploadProgress}</div>}
          <button onClick={submit} disabled={saving||!form.name||!form.body}
            style={{padding:"10px 24px",background:form.name&&form.body?"linear-gradient(135deg,var(--accent),var(--accent2))":"var(--surface2)",color:form.name&&form.body?"#fff":"var(--txt3)",border:"none",borderRadius:10,fontSize:13,fontWeight:700,cursor:form.name&&form.body?"pointer":"not-allowed",display:"flex",alignItems:"center",gap:8}}>
            {saving?<><Spin sz={14} c="#fff"/> {uploadProgress?"Uploading…":"Submitting to Meta…"}</>:"📤 Submit for Review"}
          </button>
        </div>
      </div>
    </div>
  );
}


// ─── CAMPAIGN HISTORY COMPONENT ─────────────────────────────
function CampHistory({history, onClear}){
  const downloadReport = (h) => {
    const header = "Name,Phone,Status,Reason";
    const rows = (h.log||[]).map(l => [l.name||"", l.phone, l.status, l.reason||""].join(","));
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], {type:"text/csv"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign_" + h.template + "_" + h.date.slice(0,10) + ".csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  return(
    <div style={{background:"var(--glass)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",border:"1px solid var(--border)",borderRadius:16,boxShadow:"var(--shadow2)",padding:"18px",gridColumn:"1/-1",marginTop:4}}>
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
        <div style={{fontSize:9,fontWeight:800,color:"var(--accent)",letterSpacing:1.2,textTransform:"uppercase",marginBottom:0}}>Campaign History</div>
        <button onClick={onClear} style={{fontSize:10,color:"var(--txt3)",background:"none",border:"none",cursor:"pointer"}}>Clear all</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8}}>
        {history.map((h)=>{
          const pct = h.total>0 ? Math.round((h.sent*100)/h.total) : 0;
          const ok = h.errs===0;
          const date = new Date(h.date).toLocaleDateString("en-IN",{day:"numeric",month:"short"});
          return(
            <div key={h.id} style={{background:"var(--surface2)",borderRadius:10,padding:"10px 12px",border:"1px solid var(--border)"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:5}}>
                <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0}}>
                  <span style={{fontSize:11,fontWeight:700,color:"var(--txt)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:160}}>{h.template}</span>
                  <span style={{fontSize:9,color:"var(--txt3)",flexShrink:0}}>{date}</span>
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
                  <span style={{fontSize:11,fontWeight:700,color:"var(--green)"}}>{h.sent} sent</span>
                  {h.errs>0&&<span style={{fontSize:11,fontWeight:700,color:"var(--red)"}}>{h.errs} failed</span>}
                  <button onClick={()=>downloadReport(h)} style={{padding:"2px 8px",background:"var(--accentbg)",border:"none",borderRadius:6,color:"var(--accent)",fontSize:10,fontWeight:600,cursor:"pointer"}}>Report</button>
                </div>
              </div>
              <div style={{height:4,background:"var(--surface)",borderRadius:2,overflow:"hidden"}}>
                <div style={{height:"100%",borderRadius:2,width:pct+"%",background:ok?"#16a34a":"linear-gradient(90deg,#16a34a,#dc2626)"}}/>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── MEDIA BUBBLE — renders image/video/document inside chat ─────
function MediaBubble({media, type, ak, out, caption}){
  const [imgErr, setImgErr] = useState(false);
  // Pre-flag if there's literally no URL to try — don't attempt a blank src request
  const mediaId = media?.media_id;
  const mime = (media?.mime||"").toLowerCase();
  const filename = media?.filename || "file";

  // Raw WhatsApp CDN URLs need Bearer auth — <img> can't send headers.
  // • Outgoing: media.url is a local blob:// (FileReader) — safe to use directly.
  // • Incoming: media.url is a WA CDN URL that always fails in <img>. Always use proxy.
  const localUrl = media?.url || "";
  const isBlob = localUrl.startsWith("blob:");
  const proxyUrl = mediaId
    ? `${API}/media-proxy?id=${encodeURIComponent(mediaId)}&_=${ak}`
    : "";
  const displayUrl = out
    ? (isBlob ? localUrl : (proxyUrl || localUrl))   // outgoing: blob first, else proxy
    : (proxyUrl || localUrl);                          // incoming: always proxy (WA CDN needs Bearer auth)
  // If we have no usable URL at all, pre-set error state
  const noUrl = !displayUrl;

  // Inferred type if not passed
  const t = type || (mime.startsWith("image/")?"image":mime.startsWith("video/")?"video":mime.startsWith("audio/")?"audio":"document");

  if (t==="image") {
    return(
      <div style={{display:"flex",flexDirection:"column",gap:6,maxWidth:240}}>
        {(!imgErr && !noUrl) ? (
          <img src={displayUrl} alt={filename}
            onError={()=>setImgErr(true)}
            onClick={()=>window.open(displayUrl,"_blank")}
            style={{width:"100%",borderRadius:10,cursor:"pointer",maxHeight:280,objectFit:"cover",background:"var(--surface)"}}/>
        ) : (
          <div style={{padding:"18px 14px",background:out?"rgba(255,255,255,0.1)":"var(--surface2)",borderRadius:10,textAlign:"center",fontSize:11,color:out?"rgba(255,255,255,0.7)":"var(--txt3)",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            {out ? <><span>📸</span><span>Image sent</span></> : <><span>🖼️</span><span>Photo · no longer available</span></>}
          </div>
        )}
        {caption&&<div style={{fontSize:13,lineHeight:1.5,color:out?"#fff":"var(--txt)"}}>{caption}</div>}
      </div>
    );
  }

  if (t==="video") {
    return(
      <div style={{display:"flex",flexDirection:"column",gap:6,maxWidth:280}}>
        <video src={proxyUrl} controls preload="metadata"
          style={{width:"100%",maxHeight:300,borderRadius:10,background:"#000"}}/>
        {caption&&<div style={{fontSize:13,lineHeight:1.5,color:out?"#fff":"var(--txt)"}}>{caption}</div>}
      </div>
    );
  }

  if (t==="audio") {
    return(
      <div style={{display:"flex",flexDirection:"column",gap:6,minWidth:220}}>
        <audio src={proxyUrl} controls style={{width:"100%",height:36}}/>
        {caption&&<div style={{fontSize:13,lineHeight:1.5,color:out?"#fff":"var(--txt)"}}>{caption}</div>}
      </div>
    );
  }

  // document
  const ext = (filename.split(".").pop()||"").toUpperCase();
  return(
    <div style={{display:"flex",flexDirection:"column",gap:6,minWidth:220,maxWidth:280}}>
      <a href={proxyUrl} download={filename} target="_blank" rel="noreferrer"
        style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:out?"rgba(255,255,255,0.15)":"var(--surface2)",borderRadius:10,textDecoration:"none",color:out?"#fff":"var(--txt)",border:`1px solid ${out?"rgba(255,255,255,0.18)":"var(--border)"}`}}>
        <div style={{width:36,height:36,borderRadius:8,background:out?"rgba(255,255,255,0.18)":"var(--accentbg)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>
          📄
        </div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:12,fontWeight:600,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{filename}</div>
          <div style={{fontSize:10,opacity:.7,marginTop:2}}>{ext||"FILE"} · Tap to download</div>
        </div>
      </a>
      {caption&&<div style={{fontSize:13,lineHeight:1.5,color:out?"#fff":"var(--txt)"}}>{caption}</div>}
    </div>
  );
}

// ─── SIDEBAR ─────────────────────────────────────────
function MacDock({nav, page, setPage, totalUnread, hotC, warmC, conts, dark, onToggle, onLogout}){
  return(
    <aside className="d-sidebar ho-sidebar">
      <div className="ho-sidebar-brand" onClick={()=>setPage("inbox")} title="HandsOff.ai">
        <LogoMark size={36}/>
        <div>
          <Wordmark compact/>
          <small>Tech 172 Intelligence</small>
        </div>
      </div>
      <nav className="ho-nav">
        {nav.map(n=>{
          const isActive = page===n.id;
          return(
            <button key={n.id} className={`ho-nav-item${isActive?" active":""}`} onClick={()=>setPage(n.id)}>
              <NavIcon name={n.icon}/>
              <span>{n.label}</span>
              {n.id==="inbox"&&totalUnread>0&&<span className="badge">{totalUnread>9?"9+":totalUnread}</span>}
            </button>
          );
        })}
      </nav>
      <div className="ho-sidebar-foot">
        <div className="ho-stat-row">
          <div><strong style={{color:"var(--red)"}}>{hotC}</strong><span>HOT</span></div>
          <div><strong style={{color:"var(--amber)"}}>{warmC}</strong><span>WARM</span></div>
          <div><strong style={{color:"var(--accent)"}}>{conts.length}</strong><span>ALL</span></div>
        </div>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8}}>
          <ThemeToggle dark={dark} onToggle={onToggle}/>
          <button className="ho-nav-item" onClick={onLogout} style={{width:"auto",padding:"8px 10px"}}>
            <NavIcon name="logout"/>
            <span>Logout</span>
          </button>
        </div>
      </div>
    </aside>
  );
}


// GET /templates: success is an array. Failure may be { error, hint, meta }.
function readTemplatesPayload(data){
  if(Array.isArray(data)) return { ok:true, templates:data, message:"" };
  if(data && typeof data==="object"){
    const bits=[];
    if(data.error) bits.push(String(data.error));
    if(data.hint) bits.push(String(data.hint));
    if(data.meta && (data.meta.code!=null || data.meta.subcode!=null || data.meta.http!=null)){
      const code=[data.meta.code, data.meta.subcode].filter(v=>v!=null && v!=="").join("/");
      bits.push("Meta "+(code||"error")+(data.meta.http!=null?" · HTTP "+data.meta.http:""));
    }
    return { ok:false, templates:[], message:bits.filter(Boolean).join(" — ") || "Could not load templates" };
  }
  return { ok:false, templates:[], message:"Could not load templates" };
}

// ─── CRM ─────────────────────────────────────────────────────
function CRM({ak,onLogout,dark,onToggle}){
  const WIDGET_CODE = '<!-- HandsOff WhatsApp Widget -->\n<script>\n  window.T172Config = {\n    phone: "917340879571",\n    message: "Hi! Interested in your services.",\n    brand: "HandsOff.ai",\n    accent: "#4AAA27"\n  };\n</script>\n<script src="https://engine.tech172.workers.dev/widget.js" async></script>';
  const [page,   setPage]   = useState("inbox");
  const [conts,  setConts]  = useState([]);
  const [sel,    setSel]    = useState(null);
  const [msgs,   setMsgs]   = useState([]);
  const [input,  setInput]  = useState("");
  const [search, setSearch] = useState("");
  const [noteMatches, setNoteMatches] = useState({}); // phone -> matching note snippet, from /notes/search
  const [ftag,   setFtag]   = useState("all");
  const [ld,     setLd]     = useState(true);
  const [mLd,    setMLd]    = useState(false);
  const [send,   setSend]   = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [mediaPreview, setMediaPreview] = useState(null); // {file, url, type}
  const [mediaCaption, setMediaCaption] = useState("");
  const mediaInputRef = useRef(null);
  const [toast,  setToast]  = useState(null);
  const [tpls,   setTpls]   = useState([]);
  const [tLd,    setTLd]    = useState(false);
  const [tplErr, setTplErr] = useState("");
  const [sTpl,   setSTpl]   = useState("");
  const [headerMediaUrl, setHeaderMediaUrl]   = useState("");
  const [headerFilename, setHeaderFilename]   = useState("");
  const [csv,    setCsv]    = useState([]);
  const [csvNm,  setCsvNm]  = useState(null);
  const [cSt,    setCSt]    = useState("idle");
  const [cProg,  setCProg]  = useState(0);
  const [cSent,  setCSent]  = useState(0);
  const [cErr,   setCErr]   = useState(0);
  const [cTot,   setCTot]   = useState(0);
  const [cLog,   setCLog]   = useState([]);
  const [campHistory, setCampHistory] = useState(()=>{
    try{return JSON.parse(localStorage.getItem("t172_camp_history")||"[]")}catch{return[]}
  });
  // Contacts sort + export
  const [cSort, setCSort]         = useState("score");
  const [cRange, setCRange]       = useState("all"); // date range filter for contacts page
  const [cRangeFrom, setCRangeFrom] = useState("");
  const [cRangeTo, setCRangeTo]   = useState("");
  const [exporting, setExporting] = useState(false);
  // Campaign audience picker
  const [cMode,    setCMode]   = useState("csv");    // "csv" | "leads" | "manual"
  const [manualRows, setManualRows] = useState([{name:"",phone:""}]); // manual contact entry
  const [showManualDlg, setShowManualDlg] = useState(false);
  const [cLeadTag, setCLeadTag] = useState("all");   // "all"|"hot"|"warm"|"cold"
  const [cLeadRange, setCLeadRange] = useState("all"); // "today"|"7d"|"30d"|"month"|"all"
  // Mobile: show chat panel over contact list
  const [chatOpen, setChatOpen] = useState(false);
  const [mPage,   setMPage]   = useState("analytics");
  // Read-status filter: "all" | "unread" | "read"
  const [fread, setFread] = useState("all");
  // Analytics
  const [analytics, setAnalytics] = useState(null);
  const [aiInsight, setAiInsight] = useState(null);   // {summary, problem, suggestions, rewrite, loading}
  const [aiInsightLoad, setAiInsightLoad] = useState(false);
  const [aLoad, setALoad]         = useState(false);
  const [aRange,  setARange]      = useState("all");   // date range key
  const [aFrom,   setAFrom]       = useState("");      // custom from date
  const [aTo,     setATo]         = useState("");      // custom to date
  // Hot lead alerts
  const [hotAlert, setHotAlert]   = useState(null);
  const prevContsRef              = useRef({});
  // AI Summary
  const [summary,    setSummary]  = useState(null);   // {text, structured, loading}
  const summaryCache              = useRef({});
  // Create template modal
  const [showCreateTpl, setShowCreateTpl] = useState(false);
  const [showContactMenu, setShowContactMenu] = useState(false); // block/optout/delete menu
  // AI Agent settings
  const [aiKey,    setAiKey]    = useState("");
  const [aiKeySet, setAiKeySet] = useState(false);
  const [aiKeyMasked, setAiKeyMasked] = useState("");
  const [aiInst, setAiInst] = useState(()=>localStorage.getItem("t172_ai_inst")||"");
  const [aiMedia, setAiMedia] = useState(()=>{try{return JSON.parse(localStorage.getItem("t172_ai_media")||"[]")}catch{return[]}});
  const [aiSaved, setAiSaved] = useState(false);
  const [aiAnalyticsInst, setAiAnalyticsInst] = useState(()=>localStorage.getItem("t172_ai_analytics_inst")||"");
  // AI Qualifier state
  const [qPrompt,        setQPrompt]        = useState("");
  const [qIndustry,      setQIndustry]      = useState("general");
  const [qWarmT,         setQWarmT]         = useState(30);
  const [qHotT,          setQHotT]          = useState(70);
  const [qSaved,         setQSaved]         = useState(false);
  const [qSynced,        setQSynced]        = useState(false); // true once loaded from server
  const [qLoading,       setQLoading]       = useState(false);
  const [qResult,        setQResult]        = useState(null);  // last qualify result for inline display
  const [qualifying,     setQualifying]     = useState(false); // spinner for manual qualify button
  const [showMobileMore, setShowMobileMore] = useState(false); // mobile bottom nav "More" sheet
  const [showMobileInfo, setShowMobileInfo] = useState(false); // mobile lead info bottom sheet
  // People / Users
  const [users, setUsers] = useState(()=>{try{return JSON.parse(localStorage.getItem("t172_users")||"[]")}catch{return[]}});
  const [teamAlerts, setTeamAlerts]       = useState([]);
  const [teamLog, setTeamLog]             = useState([]);
  const [teamLoad, setTeamLoad]           = useState(false);
  const [showAddAlert, setShowAddAlert]   = useState(false);
  const [newAlert, setNewAlert]           = useState({name:"",wa_phone:""});
  const [alertSaving, setAlertSaving]     = useState(false);
  // ── Feature 1: Bulk select ────────────────────────────────────────────
  const [selectedPhones, setSelectedPhones] = useState(new Set());
  const [bulkMode, setBulkMode]             = useState(false);
  const [bulkAction, setBulkAction]         = useState("");
  // ── Feature 4: Lead Notes ─────────────────────────────────────────────
  const [leadNotes, setLeadNotes]           = useState([]);
  const [noteText, setNoteText]             = useState("");
  const [noteLoad, setNoteLoad]             = useState(false);
  const [editNote, setEditNote]             = useState(null);
  // ── Feature 5: Quick Replies ──────────────────────────────────────────
  const [quickReplies, setQuickReplies]     = useState([]);
  const [qrSearch, setQrSearch]             = useState("");
  const [showQrPicker, setShowQrPicker]     = useState(false);
  const [showQrManager, setShowQrManager]   = useState(false);
  const [newQR, setNewQR]                   = useState({shortcut:"",title:"",message:""});
  // ── Feature 3: Campaign Scheduling ───────────────────────────────────
  const [schedAt, setSchedAt]               = useState(""); // ISO datetime
  const [schedCamps, setSchedCamps]         = useState([]);
  const [showSchedList, setShowSchedList]   = useState(false);
  const [teamAnalytics, setTeamAnalytics] = useState(null);
  const [taRange, setTaRange]             = useState("week"); // today|week|month|all
  const [newUser, setNewUser] = useState({name:"",id:"",pass:""});
  const [showAddUser, setShowAddUser] = useState(false);
  // Profile page state
  const [waProfile, setWaProfile]   = useState(null);
  const [waPhoneInfo, setWaPhoneInfo]= useState(null);
  const [profileLoad, setProfileLoad]= useState(false);
  const [profileSave, setProfileSave]= useState(false);
  const [profileEdit, setProfileEdit]= useState(false);
  const [profileForm, setProfileForm]= useState({description:"",address:"",email:"",websites:["",""],about:"",vertical:"OTHER"});
  const [billing, setBilling]        = useState(null);
  const [billingLoad, setBillingLoad]= useState(false);
  const [crmSettings, setCrmSettings]= useState({crmBusinessName:"",crmContact:"",followup_delay:"24",auto_qualify:"false"});
  // Auto Reminders state
  const [remSettings, setRemSettings] = useState({
    remind_enabled:"false",
    cold_days:"7", warm_days:"3", hot_days:"2",
    cold_template:"", warm_template:"",
    cold_template_lang:"en", warm_template_lang:"en",
    cold_daily_cap:"50", warm_daily_cap:"100",
    cold_prompt:"",warm_prompt:"",hot_prompt:"",
  });
  const [remQueue,    setRemQueue]    = useState({cold:0,warm:0,hot:0});
  const [remLog,      setRemLog]      = useState([]);
  const [remLoad,     setRemLoad]     = useState(false);
  const [remRunning,  setRemRunning]  = useState(false);
  const [remPreview,  setRemPreview]  = useState(null);
  const [remInsights, setRemInsights] = useState(null);
  const [remTemplates,setRemTemplates]= useState([]); // APPROVED templates only
  const [remHealth,   setRemHealth]   = useState(null); // {overall, message, checks[]}
  const [campCoach, setCampCoach]     = useState(null); // AI campaign coach result
  const [campCoachLoad, setCampCoachLoad] = useState(false);
  const [showAiTplGen, setShowAiTplGen] = useState(false);
  const [audienceAI, setAudienceAI]       = useState(null);
  const [audienceAILoad, setAudienceAILoad] = useState(false);
  const [showAudienceAI, setShowAudienceAI] = useState(false);
  const [aiTplForm, setAiTplForm] = useState({industry:"Pharma / PCD",goal:"Get leads to reply",tone:"Friendly & professional",extra:""});
  const [aiTplResult, setAiTplResult] = useState(null);
  const [aiTplLoad, setAiTplLoad] = useState(false);
  const [callState, setCallState]       = useState("idle");
  const [callStart, setCallStart]       = useState(null);
  const [callDuration, setCallDuration] = useState(0);
  const [callRemark, setCallRemark]     = useState("");
  const [callLogs, setCallLogs]         = useState([]);
  const callTimerRef = useRef(null);
  const pillsRef = useRef(null);

  const endRef  = useRef(null);
  const fileRef = useRef(null);
  const inRef   = useRef(null);

  const H = useCallback(()=>({"Content-Type":"application/json","X-Access-Key":ak}),[ak]);
  const notify = useCallback((msg,type="success")=>{setToast({msg,type});setTimeout(()=>setToast(null),4000);},[]);

  const fetchC = useCallback(async()=>{
    try{
      const r=await fetch(`${API}/contacts`,{headers:H()});
      if(!r.ok) return; // silently skip — never wipe contacts on API errors
      const d=await r.json().catch(()=>null);
      if(!d) return; // bad JSON — keep existing data
      const arr=Array.isArray(d)?d:(Array.isArray(d?.contacts)?d.contacts:null);
      // CRITICAL: never replace a loaded contact list with an empty array.
      // An empty response means something went wrong server-side (rate limit,
      // D1 slow query, etc.) — keep whatever we already have on screen.
      if(!arr || arr.length===0) return;
      setConts(arr);
      // Update selected contact's score/tag if it changed
      setSel(prev=>prev?arr.find(x=>x.phone===prev.phone)||prev:null);
    }
    catch{}finally{setLd(false);}
  },[H]);

  const isSendingRef = useRef(false); // true while a send is in-flight

  const fetchMRef = useRef(null);

  // Track last message timestamp for incremental polling
  const lastMsgTsRef = useRef("");

  const fetchM = useCallback(async(phone, full=false)=>{
    if(!phone) return;
    try {
      // Incremental: after first load, only fetch messages newer than last seen
      const since = (!full && lastMsgTsRef.current) ? `&since=${encodeURIComponent(lastMsgTsRef.current)}` : "";
      const resp = await fetch(
        `${API}/messages?phone=${encodeURIComponent(phone)}${since}`,
        { headers: { "Content-Type":"application/json", "X-Access-Key": ak } }
      );
      if(!resp.ok) { console.warn("fetchM",resp.status); return; }
      const data = await resp.json();
      if(!Array.isArray(data)) return;
      if(data.length===0) return; // nothing new

      // Track latest timestamp for next incremental poll
      const last = data[data.length-1];
      if(last?.ts) lastMsgTsRef.current = last.ts;

      setMsgs(prev => {
        if(full) {
          // Full load — replace everything cleanly with server data
          // This is also called after send to eliminate any optimistic duplicates
          return data;
        }
        // Incremental — merge: update existing statuses + append new
        const opts    = prev.filter(m=>m._opt);
        const prevReal = prev.filter(m=>!m._opt);
        const existingIds = new Set(prevReal.map(m=>m.msg_id).filter(Boolean));
        const existingTs  = new Set(prevReal.map(m=>m.ts));
        const newMsgs = data.filter(m=>{
          if (m.msg_id && existingIds.has(m.msg_id)) return false;
          if (existingTs.has(m.ts)) return false;
          return true;
        });
        const updated = prevReal.map(m=>{
          const match = data.find(d=>d.msg_id && d.msg_id===m.msg_id);
          return match ? {...m, status:match.status} : m;
        });
        const merged = newMsgs.length > 0 ? [...updated, ...newMsgs, ...opts] : [...updated, ...opts];
        return merged;
      });
    } catch(err) {
      console.warn("fetchM err:", err.message);
    }
  // eslint-disable-next-line
  },[ak]);

  fetchMRef.current = fetchM;

  const fetchT = useCallback(async()=>{
    setTLd(true);
    try{
      const r=await fetch(`${API}/templates`,{headers:H()});
      const d=await r.json().catch(()=>null);
      const parsed=readTemplatesPayload(d);
      if(parsed.ok){
        setTpls(parsed.templates);
        setTplErr("");
      }else{
        const msg=(!d && !r.ok) ? ("Could not load templates (HTTP "+r.status+")") : parsed.message;
        setTplErr(msg);
        notify(msg,"error");
      }
    }catch{
      const msg="Template fetch failed";
      setTplErr(msg);
      notify(msg,"error");
    }finally{setTLd(false);}
  },[H,notify]);

  const fetchProfile = async() => {
    setProfileLoad(true);
    try {
      const r = await fetch(`${API}/whatsapp-profile`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}});
      const d = await r.json();
      setWaProfile(d.profile||{});
      setWaPhoneInfo(d.phone_info||{});
      setProfileForm({
        description: d.profile?.description||"",
        address:     d.profile?.address||"",
        email:       d.profile?.email||"",
        about:       d.profile?.about||"",
        vertical:    d.profile?.vertical||"OTHER",
        websites:    d.profile?.websites?.length ? [...d.profile.websites,...Array(2).fill("")].slice(0,2) : ["",""],
      });
    } catch(e) { console.warn("Profile fetch failed:",e.message); }
    setProfileLoad(false);
  };

  const fetchBilling = async() => {
    setBillingLoad(true);
    try {
      const r = await fetch(`${API}/billing`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}});
      const d = await r.json();
      setBilling(d);
    } catch(e) { console.warn("Billing fetch failed:",e.message); }
    setBillingLoad(false);
  };

  const saveProfile = async() => {
    setProfileSave(true);
    try {
      const payload = {
        description: profileForm.description,
        address:     profileForm.address,
        email:       profileForm.email,
        about:       profileForm.about,
        vertical:    profileForm.vertical,
        websites:    profileForm.websites.filter(Boolean),
      };
      const r = await fetch(`${API}/whatsapp-profile`,{
        method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body:JSON.stringify(payload)
      });
      const d = await r.json();
      if(d.success){ setProfileEdit(false); notify("✅ WhatsApp profile updated!"); fetchProfile(); }
      else notify(d.error||"Save failed","error");
    } catch(e){ notify("Save failed: "+e.message,"error"); }
    setProfileSave(false);
  };

  const fetchReminders = async() => {
    setRemLoad(true);
    try {
      const [r, ri, rt, rh] = await Promise.all([
        fetch(`${API}/auto-reminders`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}}),
        fetch(`${API}/reminder-insights`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}}),
        fetch(`${API}/templates`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}}),
        fetch(`${API}/reminder-health`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}}),
      ]);
      const d = await r.json();
      setRemSettings({
        remind_enabled: d.remind_enabled||"false",
        cold_days: d.cold_days||"7",
        warm_days: d.warm_days||"3",
        hot_days:  d.hot_days||"2",
        cold_template: d.cold_template||"",
        warm_template: d.warm_template||"",
        cold_template_lang: d.cold_template_lang||"en",
        warm_template_lang: d.warm_template_lang||"en",
        cold_daily_cap: d.cold_daily_cap||"50",
        warm_daily_cap: d.warm_daily_cap||"100",
        cold_prompt: d.cold_prompt||"",
        warm_prompt: d.warm_prompt||"",
        hot_prompt:  d.hot_prompt||"",
      });
      setRemQueue(d.queue||{cold:0,warm:0,hot:0});
      setRemLog(d.log||[]);
      try {
        const insights = await ri.json();
        setRemInsights(insights);
      } catch {}
      try {
        const tpls = await rt.json();
        const parsed = readTemplatesPayload(tpls);
        // Only show APPROVED templates so user can't pick a rejected one
        const approved = parsed.ok ? parsed.templates.filter(t => (t.status||"").toUpperCase() === "APPROVED") : [];
        setRemTemplates(approved);
      } catch {}
      try {
        const health = await rh.json();
        setRemHealth(health);
      } catch {}
    } catch(e) { console.warn("fetchReminders:",e.message); }
    setRemLoad(false);
  };

  const saveRemSettings = async() => {
    try {
      const r = await fetch(`${API}/auto-reminders`,{method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},body:JSON.stringify(remSettings)});
      if((await r.json()).success) notify("✅ Reminder settings saved!");
      else notify("Save failed","error");
    } catch { notify("Save failed — deploy worker first","error"); }
  };

  const runRemindersNow = async() => {
    if(remRunning) return;
    setRemRunning(true);
    try {
      const r = await fetch(`${API}/run-reminders-now`,{method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak}});
      const d = await r.json();
      if(!r.ok){ notify(d.error||"Reminder run failed","error"); setRemRunning(false); return; }
      if(!d.success){ notify(d.message||"Could not start","error"); setRemRunning(false); return; }
      notify("🔔 Reminders started — results in ~30 seconds…","success");
      // Auto-refresh twice: once at 20s to catch fast sends, once at 40s for the full batch
      setTimeout(()=>fetchReminders(), 20000);
      setTimeout(()=>{ fetchReminders(); setRemRunning(false); }, 40000);
    } catch { notify("Failed — deploy worker first","error"); setRemRunning(false); }
  };

  // Use refs so fetchA never gets a new reference when range changes
  const aRangeRef = useRef("all");
  const aFromRef  = useRef("");
  const aToRef    = useRef("");

  const fetchA = useCallback(async(range, from, to)=>{
    const r_ = range !== undefined ? range : aRangeRef.current;
    const f_ = from  !== undefined ? from  : aFromRef.current;
    const t_ = to    !== undefined ? to    : aToRef.current;
    setALoad(true);
    try{
      let qs = `range=${r_}`;
      if(r_==="custom" && f_ && t_) qs += `&from=${f_}&to=${t_}`;
      const r=await fetch(`${API}/analytics?${qs}`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}});
      const d=await r.json().catch(()=>({}));
      if(d.overview) {
        setAnalytics(d);
      } else if(d.error) {
        console.error("Analytics error from server:", d.error);
        notify("Analytics error: "+d.error, "error");
      }
    }catch(e){
      console.error("Analytics fetch failed:", e.message);
    }finally{setALoad(false);}
  },[ak]);

  useEffect(()=>{
    fetchC();
    // Poll every 60s (was 30s) — contacts don't change that fast and
    // frequent polls increase the chance of a slow/empty response wiping data
    let tC = setInterval(()=>{ if(!document.hidden) fetchC(); }, 60000);
    const onVis = () => {
      if(document.hidden){ clearInterval(tC); }
      else { fetchC(); tC = setInterval(()=>{ if(!document.hidden) fetchC(); }, 60000); }
    };
    document.addEventListener("visibilitychange", onVis);
    return()=>{ clearInterval(tC); document.removeEventListener("visibilitychange", onVis); };
  },[fetchC]);
  useEffect(()=>{
    fetchA();
    let tA = setInterval(fetchA, 120000);
    const onVisA = () => {
      if(document.hidden){ clearInterval(tA); }
      else { fetchA(); tA = setInterval(fetchA, 120000); }
    };
    document.addEventListener("visibilitychange", onVisA);
    return()=>{ clearInterval(tA); document.removeEventListener("visibilitychange", onVisA); };
  },[fetchA]);

  // Track if summary fetch is in progress to prevent duplicate calls
  const summaryFetchingRef = useRef(false);

  const fetchSummary = useCallback(async(phone, msgList)=>{
    if(!phone||!msgList||msgList.length<3) return;
    if(summaryFetchingRef.current) return; // already fetching

    // Cache key: phone + count + last message text (stable even without ts)
    const lastMsg = msgList[msgList.length-1];
    const cacheKey = `${phone}_${msgList.length}_${(lastMsg?.text||lastMsg?.content||"").slice(0,20)}`;

    // Return cached immediately
    if(summaryCache.current[cacheKey]){
      setSummary({...summaryCache.current[cacheKey], loading:false});
      return;
    }
    // Show previous summary while loading new one
    const anyKey = Object.keys(summaryCache.current).find(k=>k.startsWith(phone+"_"));
    const prevCached = anyKey ? summaryCache.current[anyKey] : null;
    setSummary({text:prevCached?.text||"", structured:prevCached?.structured||null, loading:true});
    summaryFetchingRef.current = true;

    try{
      // Build conversation string from real messages only
      const realMsgs = msgList.filter(m=>!m._opt).slice(-20);
      const convo = realMsgs.map(m=>{
        const who = (m.dir==="out"||m.direction==="outgoing") ? "Agent" : "Lead";
        return who+": "+(m.text||m.content||"").slice(0,150);
      }).join("\n");

      // Call worker /summary endpoint (worker uses OpenAI which is already configured)
      const r = await fetch(`${API}/summary`,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body: JSON.stringify({convo})
      });
      const d = await r.json();
      const text = (d?.summary||"").trim();
      const structured = d?.structured || null;
      if(text){
        summaryCache.current[cacheKey] = {text, structured};
        setSummary({text, structured, loading:false});
      } else {
        if(anyKey) setSummary({...summaryCache.current[anyKey], loading:false});
        else setSummary({text:"", structured:null, loading:false});
      }
    }catch(e){
      console.warn("Summary failed:", e.message);
      if(anyKey) setSummary({...summaryCache.current[anyKey], loading:false});
      else setSummary({text:"", structured:null, loading:false});
    } finally {
      summaryFetchingRef.current = false;
    }
  },[ak]);

  // Play alert sound
  const playAlert = () => {
    try {
      const ctx = new (window.AudioContext||window.webkitAudioContext)();
      // Three ascending beeps
      [0,0.15,0.3].forEach((delay,i)=>{
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.value = 880 + i*220;
        osc.type = "sine";
        gain.gain.setValueAtTime(0.4, ctx.currentTime+delay);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime+delay+0.12);
        osc.start(ctx.currentTime+delay);
        osc.stop(ctx.currentTime+delay+0.13);
      });
    } catch(e) { console.warn("Audio failed:", e); }
  };

  // Check for new hot leads whenever contacts update
  useEffect(()=>{
    conts.forEach(cont => {
      const prev = prevContsRef.current[cont.phone];
      if (prev && prev !== "hot" && cont.tag === "hot") {
        // This contact just became hot!
        playAlert();
        setHotAlert({name:cont.name||cont.phone, phone:cont.phone, score:cont.lead_score||0});
        // Browser notification
        if (Notification.permission === "granted") {
          new Notification("🔥 Hot Lead!", {
            body: `${cont.name||cont.phone} is now a hot lead!`,
            icon: "/favicon.ico",
          });
        } else if (Notification.permission !== "denied") {
          Notification.requestPermission();
        }
      }
      prevContsRef.current[cont.phone] = cont.tag;
    });
  },[conts]);
  useEffect(()=>{
    if(!sel?.phone) return;
    const phone = sel.phone;
    isSendingRef.current = false;
    lastMsgTsRef.current = ""; // reset incremental ts on contact switch
    setMsgs([]);
    setMLd(true);
    // First load: full fetch
    fetchMRef.current(phone, true).finally(()=>setMLd(false));
    // Subsequent polls: incremental (only messages newer than lastMsgTsRef)
    const t = setInterval(()=>{ fetchMRef.current(phone, false); }, 10000);
    return()=>clearInterval(t);
  // eslint-disable-next-line
  },[sel?.phone]);
  // Scroll to bottom ONLY when contact first opens (msgCount goes from 0 to N)
  // NOT on every background poll — user should be free to scroll up
  const prevMsgCount = useRef(0);
  const hasScrolled  = useRef(false);
  const msgBoxRef    = useRef(null);   // ref on the scrollable messages div

  // Fetch AI summary — only when msg count changes or contact changes
  // Use a ref to track last fetched count to avoid re-fetch on status-only updates
  const lastSummaryCountRef = useRef(0);
  const lastSummaryPhoneRef = useRef("");

  useEffect(()=>{
    const phone = sel?.phone||"";
    const count = msgs.filter(m=>!m._opt).length;
    if(count < 3 || !phone) return;
    // Only re-fetch if phone changed OR message count grew
    if(phone === lastSummaryPhoneRef.current && count === lastSummaryCountRef.current) return;
    lastSummaryPhoneRef.current = phone;
    lastSummaryCountRef.current = count;
    const t = setTimeout(()=>fetchSummary(phone, msgs), 800);
    return()=>clearTimeout(t);
  },[sel?.phone, msgs.length]); // eslint-disable-line

  useEffect(()=>{
    const count = msgs.length;
    const box   = msgBoxRef.current;
    if (!box) return;
    if (!hasScrolled.current && count > 0) {
      setTimeout(()=>{ if(msgBoxRef.current) msgBoxRef.current.scrollTop = msgBoxRef.current.scrollHeight; },50);
      hasScrolled.current = true;
    } else if (count > prevMsgCount.current) {
      const last = msgs[count-1];
      if (last && (last.dir==="out"||last.direction==="outgoing"||last._opt)) {
        box.scrollTop = box.scrollHeight;
      }
    }
    prevMsgCount.current = count;
  },[msgs.length]); // eslint-disable-line — only scroll on count change, not status updates
  useEffect(()=>{
    if((page==="templates"||page==="campaigns")&&tpls.length===0) fetchT();
    if(page==="m_analytics") fetchA(aRangeRef.current,aFromRef.current,aToRef.current);
    if(page==="profile"&&!waProfile&&!profileLoad) fetchProfile();
    if(page==="profile"&&!billing&&!billingLoad) fetchBilling();
    if(page==="reminders"&&!remLoad&&remLog.length===0) fetchReminders();
  },[page]); // eslint-disable-line
  useEffect(()=>{ if(page==="people") fetchTeamAlerts(); },[page]); // eslint-disable-line
  useEffect(()=>{ fetchQuickReplies(); },[ak]); // eslint-disable-line — load quick replies once
  useEffect(()=>{ if(sel?.phone){ fetchNotes(sel.phone); } },[sel?.phone]); // eslint-disable-line
  // Search notes content too — debounced, so typing in chat search also
  // surfaces leads whose notes mention the search term (not just name/phone).
  useEffect(()=>{
    const q = search.trim();
    if(q.length<2){ setNoteMatches({}); return; }
    const t = setTimeout(async()=>{
      try{
        const r = await fetch(API+"/notes/search?q="+encodeURIComponent(q),{headers:H()});
        const d = await r.json().catch(()=>({}));
        if(!r.ok) return; // fail quietly — note-search is a convenience layer on top of name/phone search
        const map = {};
        for(const m of (d.matches||[])) map[m.phone]=m.note;
        setNoteMatches(map);
      }catch{ /* ignore — name/phone search still works */ }
    },350);
    return ()=>clearTimeout(t);
  },[search]); // eslint-disable-line
  useEffect(()=>{ if(page==="campaigns") fetchSchedCamps(); },[page]); // eslint-disable-line

  // Sync AI settings FROM worker every time AI Agent page opens
  // Worker D1 is source of truth — overwrites local state across devices
  useEffect(()=>{
    if(page!=="ai_agent") return;
    // Also load qualifier settings when opening AI Agent page
    fetch(`${API}/qualifier-settings`,{headers:{"X-Access-Key":ak}})
      .then(r=>r.json()).then(d=>{
        if(d.prompt!==undefined)        setQPrompt(d.prompt);
        if(d.industry)                  setQIndustry(d.industry);
        if(d.warmThreshold!==undefined) setQWarmT(d.warmThreshold);
        if(d.hotThreshold!==undefined)  setQHotT(d.hotThreshold);
        setQSynced(true);
      }).catch(()=>{});
    fetch(`${API}/ai-settings`,{headers:{"Content-Type":"application/json","X-Access-Key":ak}})
      .then(r=>r.json()).then(d=>{
        if(d && typeof d.instructions === "string"){
          setAiInst(d.instructions);
          localStorage.setItem("t172_ai_inst", d.instructions);
        }
        if(d && Array.isArray(d.media_triggers)){
          setAiMedia(d.media_triggers);
          localStorage.setItem("t172_ai_media", JSON.stringify(d.media_triggers));
        }
        if(d && typeof d.analytics_instructions === "string"){
          setAiAnalyticsInst(d.analytics_instructions);
          localStorage.setItem("t172_ai_analytics_inst", d.analytics_instructions);
        }
        // OpenAI key — track saved state, show masked badge instead of pre-filling
        setAiKeySet(!!(d && d.openai_key_set));
        setAiKeyMasked((d && d.openai_key_masked) || "");
      }).catch(e=>console.warn("AI sync failed:",e.message));
  },[page,ak]); // eslint-disable-line

  const openChat = c => {
    setSel(c); setMsgs([]);
    setSummary({text:"", loading:false});
    setChatOpen(true);
    hasScrolled.current = false;
    fetchCallLogs(c.phone);
    prevMsgCount.current = 0;
    isSendingRef.current = false;
    summaryFetchingRef.current = false;
    lastSummaryCountRef.current = 0;
    lastSummaryPhoneRef.current = "";
    lastMsgTsRef.current = "";
    markRead(c.phone);
    setTimeout(()=>inRef.current?.focus(),200);
  };
  const closeChat = () => { setChatOpen(false); setSel(null); };

  const doSend = async()=>{
    if(!input.trim()||!sel||send) return;
    const txt = input.trim();
    const phone = sel.phone;
    setInput("");
    setSend(true);

    // Block background polls from wiping optimistic message
    isSendingRef.current = true;
    // Optimistic: append message instantly so user sees it right away
    const tempId = `t_${Date.now()}_${Math.random().toString(36).slice(2,6)}`;
    const optMsg = {
      dir:"out", text:txt, status:"sending",
      time: new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}),
      ts: new Date().toISOString(),
      _opt: true, _tid: tempId,
    };
    setMsgs(p=>[...p, optMsg]);

    try{
      const r = await fetch(`${API}/send`,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body:JSON.stringify({phone, message:txt}),
      });
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);

      // Success — update optimistic to "sent" tick, keep _opt:true so
      // the incremental fetch (1.2s later) can cleanly replace it
      // with the real DB message instead of showing both
      setMsgs(p=>p.map(m=>m._opt&&m._tid===tempId ? {...m,status:"sent"} : m));

      // Fetch real messages — the updated dedup logic will replace the
      // optimistic entry with the authoritative DB record
      markRead(phone);
      setTimeout(()=>{ isSendingRef.current=false; fetchMRef.current(phone, true); }, 1200);

    }catch(e){
      isSendingRef.current = false;
      setMsgs(p=>p.map(m=>m._opt&&m._tid===tempId ? {...m,status:"failed",_opt:false} : m));
      notify(e.message||"Send failed","error");
    }
    finally{ setSend(false); }
  };

  // ── Send media (image/video/document) ──
  const doSendMedia = async()=>{
    if(!mediaPreview||!sel||send) return;
    const phone = sel.phone;
    const file  = mediaPreview.file;
    const cap   = mediaCaption.trim();
    setSend(true);

    // Determine WhatsApp type from MIME
    const mime = (file.type||"").toLowerCase();
    let kind = "document";
    if (mime.startsWith("image/")) kind = "image";
    else if (mime.startsWith("video/")) kind = "video";

    isSendingRef.current = true;
    const tempId = "t_"+Date.now()+"_"+Math.random().toString(36).slice(2,6);
    const optMsg = {
      dir:"out", type: kind, text: cap, status:"sending",
      media: {url: mediaPreview.url, mime, filename: file.name, caption: cap},
      time: new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}),
      ts: new Date().toISOString(),
      _opt: true, _tid: tempId,
    };
    setMsgs(p=>[...p, optMsg]);

    // Clear preview UI
    setMediaPreview(null);
    setMediaCaption("");
    if (mediaInputRef.current) mediaInputRef.current.value = "";

    try {
      const fd = new FormData();
      fd.append("phone", phone);
      fd.append("type", kind);
      fd.append("caption", cap);
      fd.append("file", file, file.name);

      const r = await fetch(`${API}/send-media`, {
        method:"POST",
        headers:{"X-Access-Key": ak},  // do NOT set Content-Type — browser sets multipart boundary
        body: fd,
      });
      const d = await r.json().catch(()=>({}));
      if (!r.ok) throw new Error(d.error || ("HTTP "+r.status));

      // Mark as sent but keep _opt:true so fetch can cleanly replace it
      setMsgs(p=>p.map(m=>m._opt&&m._tid===tempId ? {...m,status:"sent"} : m));

      markRead(phone);
      setTimeout(()=>{ isSendingRef.current=false; fetchMRef.current(phone, true); }, 1500);
    } catch(e) {
      isSendingRef.current = false;
      setMsgs(p=>p.map(m=>m._opt&&m._tid===tempId ? {...m,status:"failed",_opt:false} : m));
      notify(e.message||"Media send failed","error");
    } finally {
      setSend(false);
    }
  };

  // ── File picker handler ──
  const handleFilePick = e => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 100*1024*1024) { notify("File too large (max 100MB)","error"); return; }
    const url = URL.createObjectURL(f);
    setMediaPreview({file:f, url, type:f.type});
    setMediaCaption("");
  };

  const handleDrop = e => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer?.files?.[0];
    if (!f) return;
    if (f.size > 100*1024*1024) { notify("File too large (max 100MB)","error"); return; }
    // Validate type
    const mime = (f.type||"").toLowerCase();
    if (!mime.startsWith("image/") && !mime.startsWith("video/") && !(mime.includes("pdf")||mime.includes("doc")||mime.includes("sheet")||mime.includes("zip")||mime.includes("text/"))) {
      notify("Unsupported file type","error"); return;
    }
    const url = URL.createObjectURL(f);
    setMediaPreview({file:f, url, type:f.type});
    setMediaCaption("");
  };

  const doContactAction = async(action)=>{
    if(!sel) return;
    if(action==="delete"){
      if(!window.confirm(`Delete ${(sel.name&&sel.name!=="undefined"?sel.name:sel.phone)} permanently? This cannot be undone.`)) return;
      try{
        await fetch(`${API}/contacts/delete`,{method:"DELETE",headers:H(),body:JSON.stringify({phone:sel.phone})});
        setConts(p=>p.filter(c=>c.phone!==sel.phone));
        setSel(null); setMsgs([]); notify("Contact deleted");
      }catch{notify("Delete failed","error");}
      return;
    }
    const tagMap={optin:"open",optout:"disqualified",block:"disqualified"};
    const newTag = tagMap[action]||sel.tag;
    const note = action==="optin"?"✅ Opted In":action==="optout"?"🚫 Opted Out":"🔒 Blocked";
    setConts(p=>p.map(c=>c.phone===sel.phone?{...c,tag:newTag}:c));
    setSel(p=>({...p,tag:newTag}));
    try{
      await fetch(`${API}/contacts/tag`,{method:"PATCH",headers:H(),body:JSON.stringify({phone:sel.phone,tag:newTag})});
      notify(`${note}`);
    }catch{notify("Action failed","error");}
  };

  const doTag = async t=>{
    if(!sel)return;
    setConts(p=>p.map(c=>c.phone===sel.phone?{...c,tag:t}:c));
    setSel(p=>({...p,tag:t}));
    try{await fetch(`${API}/contacts/tag`,{method:"PATCH",headers:H(),body:JSON.stringify({phone:sel.phone,tag:t})});notify(`Marked ${TAG[t].label}`);}
    catch{notify("Tag failed","error");}
  };

  const markRead = useCallback(async phone => {
    if (!phone) return;
    // Optimistically clear unread badge immediately in UI
    setConts(p => p.map(c => c.phone === phone ? {...c, unread_count: 0, last_read_at: new Date().toISOString()} : c));
    try {
      await fetch(`${API}/contacts/read`, {
        method: "PATCH",
        headers: {"Content-Type":"application/json","X-Access-Key":ak},
        body: JSON.stringify({phone}),
      });
    } catch(e) { console.warn("markRead failed:", e.message); }
  }, [ak]);

  const parseCSV = e=>{
    const file=e.target.files[0];if(!file)return;
    setCsvNm(file.name);
    const rd=new FileReader();
    rd.onload=ev=>{
      const lines=ev.target.result.replace(/\r\n/g,"\n").replace(/\r/g,"\n").split("\n").slice(1).filter(l=>l.trim());
      const data=lines.map(row=>{
        const cols=row.split(",").map(c=>c.trim().replace(/^['"]+|['"]+$/g,"").trim());
        return{name:cols[0]||"",phone:(cols[1]||"").replace(/[^0-9]/g,"")};
      }).filter(c=>c.phone.length>=10&&c.phone.length<=15);
      if(!data.length){notify("No valid contacts. Use: name,phone (e.g. 919876543210)","error");return;}
      setCsv(data);
      notify(`${data.length} contacts · ${data[0].name} (${data[0].phone})`);
    };
    rd.readAsText(file);
  };

  const curTpl  = tpls.find(t=>t.name===sTpl);
  const approvedT = tpls.filter(t=>t.status==="APPROVED");

  // Smart audience — compute from conts based on tag + date range (all 6 statuses)
  const campLeads = (() => {
    let base = conts;
    if(cLeadTag !== "all") base = base.filter(x=>(x.tag||"open")===cLeadTag);
    const now = Date.now();
    if(cLeadRange === "today")
      base = base.filter(x=>x.last_time && (now-new Date(x.last_time).getTime()) < 86400000);
    else if(cLeadRange === "7d")
      base = base.filter(x=>x.last_time && (now-new Date(x.last_time).getTime()) < 7*86400000);
    else if(cLeadRange === "30d")
      base = base.filter(x=>x.last_time && (now-new Date(x.last_time).getTime()) < 30*86400000);
    else if(cLeadRange === "month"){
      const m = new Date().getMonth(), yr = new Date().getFullYear();
      base = base.filter(x=>{
        if(!x.last_time) return false;
        const d=new Date(x.last_time); return d.getMonth()===m&&d.getFullYear()===yr;
      });
    }
    return base.map(x=>({name:x.name||"",phone:x.phone}));
  })();

  // Active csv list — uploaded CSV, smart leads, or manual entry
  const manualValid = manualRows.filter(r=>r.phone.replace(/\D/g,"").length>=10);
  const activeCsv = cMode==="leads" ? campLeads : cMode==="manual" ? manualValid : csv;

  // Export contacts to CSV/Excel
  // Export state
  const [exportFilter, setExportFilter] = useState({tag:"all",from:"",to:"",sort:"recent"});
  const [showExportDlg, setShowExportDlg] = useState(false);

  const exportContacts = (opts) => {
    const {tag, from, to, sort} = opts||exportFilter;
    let rows = [...conts];
    // Tag filter
    if(tag && tag!=="all") rows = rows.filter(r=>(r.tag||"cold")===tag);
    // Date filter
    if(from) rows = rows.filter(r=>r.last_time && new Date(r.last_time)>=new Date(from));
    if(to)   rows = rows.filter(r=>r.last_time && new Date(r.last_time)<=new Date(to+"T23:59:59Z"));
    // Sort
    if(sort==="score")  rows.sort((a,b)=>(b.lead_score||0)-(a.lead_score||0));
    else if(sort==="name") rows.sort((a,b)=>(a.name||"").localeCompare(b.name||""));
    else rows.sort((a,b)=>new Date(b.last_time||0)-new Date(a.last_time||0));

    const headers = ["Name","Phone","Status","Score","Industry","Category","License","Last Active","Created"];
    const csvRows = [headers.join(",")];
    rows.forEach(r=>{
      const msgText = (r.last_message||"").toLowerCase();
      let ind="",cat="",lic="";
      if(/pharma|pcd|medicine|drug/.test(msgText)) ind="Pharma";
      else if(/real estate|property|plot/.test(msgText)) ind="Real Estate";
      else if(/immigrat|visa/.test(msgText)) ind="Immigration";
      else if(/automobile|car|bike/.test(msgText)) ind="Automobile";
      else if(/school|college|education/.test(msgText)) ind="Education";
      if(/franchise/.test(msgText)) cat="Franchise";
      else if(/wholesale|b2b/.test(msgText)) cat="B2B";
      if(/drug license/.test(msgText)) lic="Drug License";
      else if(/gst|gstin/.test(msgText)) lic="GST";
      const row = [
        `"${(r.name||"").replace(/"/g,'""')}"`,
        r.phone||"", r.tag||"cold", r.lead_score||0, ind, cat, lic,
        r.last_time ? fmtDate(toIST(r.last_time)||new Date()) : "",
        r.created_at ? fmtDate(toIST(r.created_at)||new Date()) : "",
      ];
      csvRows.push(row.join(","));
    });
    const blob = new Blob([csvRows.join("\n")], {type:"text/csv;charset=utf-8;"});
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href=url; a.download=`handsoff_${tag}_${from||"all"}_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} contacts`);
    setShowExportDlg(false);
  };

  const runCamp = async()=>{
    if(cSt==="running") return notify("Campaign already running","error");
    if(!sTpl)return notify("Select a template","error");
    if(!activeCsv.length)return notify(cMode==="leads"?"No leads match this filter":cMode==="manual"?"Add at least one valid phone number":"Upload CSV first","error");
    if(curTpl&&curTpl.status!=="APPROVED")return notify(`"${curTpl.name}" is ${curTpl.status}. Only APPROVED templates can be sent.`,"error");
    const needsHeaderMedia = curTpl?.headerFormat && curTpl.headerFormat!=="TEXT";
    if(needsHeaderMedia && !headerMediaUrl.trim())
      return notify(`"${curTpl.name}" has a ${curTpl.headerFormat.toLowerCase()} header — paste a public link to the ${curTpl.headerFormat.toLowerCase()} above before sending.`,"error");
    setCSt("running");setCTot(activeCsv.length);setCSent(0);setCErr(0);setCProg(0);setCLog([]);
    // Navigate away immediately — campaign runs in background
    setPage("inbox");
    let sent=0,errs=0;const log=[];
    for(const c of activeCsv){
      try{
        const payload = {phone:c.phone,name:c.name&&c.name!=="undefined"?c.name:"",template:sTpl,lang:curTpl?.language||"en"};
        if(needsHeaderMedia){
          payload.headerMediaUrl = headerMediaUrl.trim();
          if(curTpl.headerFormat==="DOCUMENT" && headerFilename.trim()) payload.headerFilename = headerFilename.trim();
        }
        const r=await fetch(`${API}/send`,{method:"POST",headers:H(),body:JSON.stringify(payload)});
        const d=await r.json().catch(()=>({}));
        if(!r.ok)throw new Error(d.error||`HTTP ${r.status}`);
        sent++;log.push({name:c.name||c.phone,phone:c.phone,status:"sent",reason:""});
      }catch(e){errs++;log.push({name:c.name||c.phone,phone:c.phone,status:"failed",reason:e.message});}
      setCSent(sent);setCErr(errs);setCProg(Math.round(((sent+errs)/activeCsv.length)*100));setCLog([...log]);
      await new Promise(r=>setTimeout(r,1200));
    }
    setCSt("done");
    // Save to campaign history
    const histEntry = {
      id: Date.now(),
      date: new Date().toISOString(),
      template: sTpl,
      total: activeCsv.length,
      sent, errs,
      log: [...log]
    };
    setCampHistory(prev=>{
      const updated = [histEntry, ...prev].slice(0,20); // keep last 20
      localStorage.setItem("t172_camp_history", JSON.stringify(updated));
      return updated;
    });
    notify(errs===0?"All "+sent+" sent!":"Done — "+sent+" sent, "+errs+" failed",errs>0?"error":"success");
  };

  const downloadCampReport = () => {
    const header = "Name,Phone,Status,Reason";
    const rows = cLog.map(l => [l.name||"", l.phone, l.status, l.reason||""].join(","));
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], {type:"text/csv"});
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "campaign_report_" + new Date().toISOString().slice(0,10) + ".csv";
    document.body.appendChild(a); a.click();
    document.body.removeChild(a); URL.revokeObjectURL(url);
  };
  // ── Manually qualify a lead with AI ──────────────────────────────────────────
  const doQualify = async(phone) => {
    if(!phone||qualifying) return;
    setQualifying(true); setQResult(null);
    try{
      const r = await fetch(`${API}/qualify-lead`,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body:JSON.stringify({phone})
      });
      const d = await r.json();
      if(d.success){
        setQResult(d);
        // Update score + reason locally; tag may be locked (acquired/disqualified)
        setConts(p=>p.map(c=>c.phone===phone?{...c,lead_score:d.score,tag:d.status,ai_score_reason:d.reason,ai_scored:d.aiUsed?1:0}:c));
        if(sel?.phone===phone) setSel(p=>({...p,lead_score:d.score,tag:d.status,ai_score_reason:d.reason,ai_scored:d.aiUsed?1:0}));
        if(d.tagLocked){
          notify(`📊 Score updated: ${d.score}/100 · Tag locked (${d.status.toUpperCase()})`);
        } else {
          notify(`🎯 Qualified: ${d.status.toUpperCase()} · ${d.score}/100`);
        }
      } else {
        notify(d.error||"Qualify failed — check worker logs","error");
      }
    }catch(e){ notify("Error: "+e.message,"error"); }
    finally{ setQualifying(false); }
  };

  // ── AI Campaign Analytics ────────────────────────────────────────────────────
  const doAiAnalytics = async() => {
    if(!analytics || aiInsightLoad) return;
    setAiInsightLoad(true);
    setAiInsight({loading:true});
    try {
      const a = analytics;
      const rangeKey = aRangeRef.current;
      const fromD    = aFromRef.current;
      const toD      = aToRef.current;

      // ── Date window for filtering contacts ────────────────────────────────
      const now = Date.now();
      const cutoff = {
        today:     now - 86400000,
        yesterday: now - 2*86400000,
        "7d":      now - 7*86400000,
        "30d":     now - 30*86400000,
        month:     new Date(new Date().getFullYear(),new Date().getMonth(),1).getTime(),
        lastmonth: new Date(new Date().getFullYear(),new Date().getMonth()-1,1).getTime(),
        all:       0,
        custom:    fromD ? new Date(fromD).getTime() : 0,
      }[rangeKey]||0;

      const cutoffEnd = rangeKey==="yesterday" ? now-86400000
        : rangeKey==="lastmonth" ? new Date(new Date().getFullYear(),new Date().getMonth(),1).getTime()
        : rangeKey==="custom" && toD ? new Date(toD+"T23:59:59Z").getTime()
        : now;

      // Filter contacts that were active within the selected date window
      const inRange = c => {
        if(cutoff===0 && cutoffEnd===now) return true; // "all time"
        const t = c.last_time ? new Date(c.last_time).getTime() : 0;
        return t >= cutoff && t <= cutoffEnd;
      };

      // Use analytics overview (already date-filtered by the API) for stats
      const o = a.overview || {};
      const periodSent     = o.total_sent     || 0;
      const periodReceived = o.total_received || 0;
      const replyRate      = periodSent>0 ? Math.round((periodReceived/periodSent)*100) : 0;

      // Period-filtered contacts for lead intelligence
      const periodConts = rangeKey==="all" ? nonTeamConts : nonTeamConts.filter(inRange);
      const hotLeads    = periodConts.filter(c=>c.tag==="hot");
      const warmLeads   = periodConts.filter(c=>c.tag==="warm");
      const coldLeads   = periodConts.filter(c=>c.tag==="cold");
      const acqLeads    = periodConts.filter(c=>c.tag==="acquired");
      const convRate    = periodConts.length>0 ? Math.round((acqLeads.length/periodConts.length)*100) : 0;

      // All-time scored leads for quality signal (scores persist across dates)
      const scored = conts.filter(c=>(c.lead_score||0)>0);
      const avgScore = scored.length>0
        ? Math.round(scored.reduce((s,c)=>s+(c.lead_score||0),0)/scored.length) : 0;

      const rangeLabel = {
        today:"Today",yesterday:"Yesterday","7d":"Last 7 Days","30d":"Last 30 Days",
        month:"This Month",lastmonth:"Last Month",all:"All Time",custom:`${fromD}–${toD}`
      }[rangeKey]||rangeKey;

      // Build rich profiles using period-filtered leads
      const hotProfiles = hotLeads.slice(0,6).map(c=>
        `${c.name||c.phone} [${c.lead_score||0}/100]: ${c.ai_score_reason||c.last_message?.slice(0,60)||""}`
      );
      const warmProfiles = warmLeads.slice(0,5).map(c=>
        `${c.name||c.phone} [${c.lead_score||0}/100]: ${c.ai_score_reason||c.last_message?.slice(0,50)||""}`
      );
      // Top scored leads (period-filtered, then all-time fallback for quality)
      const allReasons = [...periodConts,...conts.filter(c=>!periodConts.includes(c))]
        .filter(c=>c.ai_score_reason && c.ai_score_reason.length>5)
        .sort((x,y)=>(y.lead_score||0)-(x.lead_score||0))
        .slice(0,12)
        .map(c=>`[${(c.tag||"cold").toUpperCase()} ${c.lead_score||0}/100] ${c.ai_score_reason}`);

      const topLeads = (a.top_leads||[]).slice(0,5).map(l=>
        `${l.name||l.phone} (${l.tag||"cold"}, ${l.msg_count} msgs)`
      );

      const prompt = `You are a WhatsApp sales analytics expert for Indian businesses (real estate, pharma, franchise, digital marketing).

SELECTED DATE RANGE: ${rangeLabel}

CAMPAIGN STATS (for ${rangeLabel}):
- Messages sent: ${periodSent} | Replies received: ${periodReceived} | Reply rate: ${replyRate}%
- Active leads this period: ${periodConts.length}
- Hot: ${hotLeads.length} | Warm: ${warmLeads.length} | Cold: ${coldLeads.length} | Acquired: ${acqLeads.length}
- Conversion rate: ${convRate}% | Average AI score: ${avgScore}/100

HOT LEAD CONVERSATIONS (active in ${rangeLabel}):
${hotProfiles.length>0 ? hotProfiles.join("\n") : "No hot leads in this period"}

WARM LEADS (active in ${rangeLabel}):
${warmProfiles.length>0 ? warmProfiles.join("\n") : "None in this period"}

MOST ACTIVE (API data):
${topLeads.join("\n")||"No activity data"}

AI SCORING INSIGHTS FROM CONVERSATIONS:
${allReasons.length>0 ? allReasons.join("\n") : "No AI scoring data yet — run Re-qualify on leads"}

Analyze specifically for the ${rangeLabel} period. Reference actual lead names, budgets, industries where visible.

Return ONLY valid JSON:
{
  "summary": "<1 sentence: health for ${rangeLabel} period>",
  "funnel": "<1 sentence: where leads are dropping in ${rangeLabel}>",
  "lead_quality": "<1 sentence: quality of leads in this period, mention specific patterns>",
  "main_problem": "<biggest issue in ${rangeLabel} based on actual data>",
  "suggestions": [
    "<specific fix based on ${rangeLabel} data>",
    "<strategy for warm/hot leads active in this period>",
    "<outreach change to improve from ${convRate}% conversion>"
  ],
  "verdict": "<hot|warm|cold>"
}${aiAnalyticsInst ? "\n\nADDITIONAL FOCUS:\n" + aiAnalyticsInst : ""}`;

      const r = await fetch(`${API}/ai-analytics`,{
        method:"POST",
        headers:{"Content-Type":"application/json","X-Access-Key":ak},
        body:JSON.stringify({prompt})
      });
      const d = await r.json();
      if(d.insight) {
        try {
          const parsed = JSON.parse(d.insight.replace(/```json|```/g,"").trim());
          setAiInsight({...parsed, loading:false});
        } catch { setAiInsight({summary:d.insight, loading:false}); }
      } else { setAiInsight({summary:"Could not generate insights.", loading:false}); }
    } catch(e) { setAiInsight({summary:"Error: "+e.message, loading:false}); }
    finally { setAiInsightLoad(false); }
  };

  // ── Feature 4: Lead Notes functions ─────────────────────────────────
  const fetchNotes = async(phone) => {
    setNoteLoad(true);
    try {
      const r = await fetch(API+"/notes?phone="+phone,{headers:H()});
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);
      setLeadNotes(d.notes||[]);
    } catch(e) { notify("Couldn't load notes: "+e.message,"error"); }
    setNoteLoad(false);
  };
  const saveNote = async() => {
    if(!noteText.trim()||!sel) return;
    const text = noteText.trim();
    try {
      const body = {phone:sel.phone, note:text};
      if(editNote) body.id = editNote.id;
      const r = await fetch(API+"/notes",{method:"POST",headers:H(),body:JSON.stringify(body)});
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);
      setNoteText(""); setEditNote(null);
      await fetchNotes(sel.phone);
    } catch(e){ notify("Save note failed: "+e.message,"error"); }
  };
  const deleteNote = async(id) => {
    try {
      const r = await fetch(API+"/notes?id="+id,{method:"DELETE",headers:H()});
      const d = await r.json().catch(()=>({}));
      if(!r.ok) throw new Error(d.error||`HTTP ${r.status}`);
      await fetchNotes(sel.phone);
    } catch(e) { notify("Delete note failed: "+e.message,"error"); }
  };

  // ── Feature 5: Quick Replies functions ───────────────────────────────
  const fetchQuickReplies = async() => {
    try {
      const r = await fetch(API+"/quick-replies",{headers:H()});
      const d = await r.json();
      setQuickReplies(d.replies||[]);
    } catch {}
  };
  const saveQR = async(data) => {
    try {
      await fetch(API+"/quick-replies",{method:"POST",headers:H(),body:JSON.stringify(data)});
      fetchQuickReplies();
      setNewQR({shortcut:"",title:"",message:""});
      notify("Quick reply saved");
    } catch(e){notify("Save failed","error");}
  };
  const deleteQR = async(id) => {
    try {
      await fetch(API+"/quick-replies?id="+id,{method:"DELETE",headers:H()});
      fetchQuickReplies();
    } catch {}
  };

  // ── Feature 3: Scheduled campaigns ───────────────────────────────────
  const fetchSchedCamps = async() => {
    try {
      const r = await fetch(API+"/scheduled-campaigns",{headers:H()});
      const d = await r.json();
      setSchedCamps(d.campaigns||[]);
    } catch {}
  };
  const cancelSchedCamp = async(id) => {
    if(!window.confirm("Cancel this scheduled campaign?")) return;
    await fetch(API+"/scheduled-campaigns?id="+id,{method:"DELETE",headers:H()});
    fetchSchedCamps(); notify("Campaign cancelled");
  };

  // ── Feature 1: Bulk operations ────────────────────────────────────────
  const doBulkAction = async() => {
    if(!selectedPhones.size||!bulkAction) return;
    const phones = [...selectedPhones];
    if(bulkAction==="delete"){
      if(!window.confirm("Delete "+phones.length+" contacts? This cannot be undone.")) return;
    }
    try {
      const body = {action:bulkAction,phones};
      if(bulkAction==="tag") body.tag = bulkAction.split(":")[1]||"cold";
      await fetch(API+"/contacts/bulk",{method:"POST",headers:H(),body:JSON.stringify(body)});
      notify(phones.length+" contacts "+bulkAction+"d");
      setSelectedPhones(new Set()); setBulkMode(false); setBulkAction("");
      const r = await fetch(API+"/contacts",{headers:H()});
      const d = await r.json().catch(()=>({}));
      const arr = Array.isArray(d)?d:Array.isArray(d?.contacts)?d.contacts:null;
      if(arr && arr.length>0) setConts(arr);
    } catch(e){notify("Bulk action failed","error");}
  };

  const fetchTeamAlerts = async() => {
    setTeamLoad(true);
    try {
      const [r, ra] = await Promise.all([
        fetch(API+"/team-alerts",{headers:H()}),
        fetch(API+"/team-alerts/analytics",{headers:H()}),
      ]);
      const d  = await r.json();
      const da = await ra.json();
      setTeamAlerts(d.members||[]);
      setTeamLog(d.log||[]);
      setTeamAnalytics(da);
    } catch {}
    setTeamLoad(false);
  };

  const addTeamAlert = async() => {
    if(!newAlert.name.trim()||!newAlert.wa_phone.trim()) return notify("Fill name and WhatsApp number","error");
    setAlertSaving(true);
    try {
      const r = await fetch(API+"/team-alerts",{method:"POST",headers:H(),body:JSON.stringify(newAlert)});
      const d = await r.json();
      if(!r.ok) throw new Error(d.error||"Failed");
      notify("Added "+newAlert.name+" to hot lead alerts!");
      setNewAlert({name:"",wa_phone:""}); setShowAddAlert(false);
      fetchTeamAlerts();
    } catch(e){ notify(e.message,"error"); }
    setAlertSaving(false);
  };

  const toggleTeamAlert = async(id, active) => {
    try {
      await fetch(API+"/team-alerts",{method:"PATCH",headers:H(),body:JSON.stringify({id,active})});
      fetchTeamAlerts();
    } catch {}
  };

  const deleteTeamAlert = async(id, name) => {
    if(!window.confirm("Remove "+name+" from hot lead alerts?")) return;
    try {
      await fetch(API+"/team-alerts?id="+id,{method:"DELETE",headers:H()});
      notify(name+" removed"); fetchTeamAlerts();
    } catch {}
  };

  const sendTestAlert = async(wa_phone, name) => {
    notify("Sending test message…");
    try {
      const r = await fetch(API+"/team-alerts/test",{method:"POST",headers:H(),body:JSON.stringify({wa_phone,name})});
      const d = await r.json();
      if(!r.ok){
        const msg = d.error||"Failed";
        if(msg.startsWith("24HR_WINDOW:")){
          notify("⚠️ "+name+" must first send any WhatsApp to your business number to activate alerts. Then test again.","error");
        } else {
          notify("Meta error: "+msg,"error");
        }
        return;
      }
      notify("✅ Test message sent! Check "+name+"'s WhatsApp now.");
    } catch(e){ notify("Test failed: "+e.message,"error"); }
  };

  const fetchCallLogs = async(phone) => {
    try {
      const r = await fetch(API+"/call-log?phone="+phone,{headers:H()});
      const d = await r.json();
      setCallLogs(d.calls||[]);
    } catch {}
  };
  const startCall = () => {
    if(!sel) return;
    const phoneNum = (sel.phone||"").replace(/[^0-9]/g,"");
    window.open("tel:+"+phoneNum, "_self");
    const now = Date.now();
    setCallStart(now);
    setCallState("calling");
    setCallDuration(0);
    if(callTimerRef.current) clearInterval(callTimerRef.current);
    callTimerRef.current = setInterval(()=>{ setCallDuration(s=>s+1); }, 1000);
  };
  const endCall = () => {
    clearInterval(callTimerRef.current);
    setCallState("remark");
    setCallRemark("");
  };
  const saveCallRemark = async() => {
    if(!sel) return;
    const dur = callDuration;
    const ended = new Date().toISOString();
    const started = new Date((callStart||Date.now())-dur*1000).toISOString();
    try {
      await fetch(API+"/call-log",{method:"POST",headers:H(),
        body:JSON.stringify({phone:sel.phone,started_at:started,ended_at:ended,duration_sec:dur,remark:callRemark})});
      if(callRemark){
        const note = "Call ("+dur+"s) — "+callRemark;
        setMsgs(p=>[...p,{role:"assistant",type:"call_note",content:note,timestamp:ended,direction:"outgoing"}]);
      }
      fetchCallLogs(sel.phone);
      notify("📞 Call logged!");
    } catch(e){ notify("Failed to save call","error"); }
    setCallState("idle"); setCallDuration(0); setCallStart(null);
  };
  const doAudienceAI = async() => {
    if(audienceAILoad) return;
    setAudienceAILoad(true);
    setAudienceAI(null);
    try {
      const total = filtered.length; // uses current date-filtered set
      const hot   = filtered.filter(c=>c.tag==="hot").length;
      const warm  = filtered.filter(c=>c.tag==="warm").length;
      const cold  = filtered.filter(c=>c.tag==="cold").length;
      const acq   = filtered.filter(c=>c.tag==="acquired").length;
      const disq  = filtered.filter(c=>c.tag==="disqualified").length;
      const scored= filtered.filter(c=>(c.lead_score||0)>0);
      const avgScore = scored.length ? Math.round(scored.reduce((s,c)=>s+(c.lead_score||0),0)/scored.length) : 0;
      const lowScore = scored.filter(c=>(c.lead_score||0)<30).length;
      const highScore= scored.filter(c=>(c.lead_score||0)>=60).length;
      const reasons  = filtered.filter(c=>c.ai_score_reason).slice(0,15).map(c=>`[${c.tag}/${c.lead_score||0}] ${c.ai_score_reason}`).join("\n");
      const industries = {};
      filtered.forEach(c=>{ const t=(c.last_message||c.ai_score_reason||"").toLowerCase(); const ind=(/pharma|pcd|medicine/.test(t)?"Pharma":/real estate|property/.test(t)?"Real Estate":/franchise/.test(t)?"Franchise":/software|tech|it/.test(t)?"Tech":"Other"); industries[ind]=(industries[ind]||0)+1; });
      const indStr = Object.entries(industries).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+": "+v).join(", ");
      const recentReplied = filtered.filter(c=>(c.unread_count||0)===0&&c.last_time&&(Date.now()-new Date(c.last_time).getTime())<86400000*7).length;

      const prompt = 'You are a WhatsApp lead quality expert for Indian businesses.\n\nAUDIENCE DATA:\nTotal leads: '+total+'\nHot: '+hot+' | Warm: '+warm+' | Cold: '+cold+' | Acquired: '+acq+' | Disqualified: '+disq+'\nConversion rate: '+Math.round(acq/Math.max(total,1)*100)+'%\nAvg AI score: '+avgScore+'/100 (Low<30: '+lowScore+', High>60: '+highScore+')\nIndustries: '+indStr+'\nActive last 7 days: '+recentReplied+'\n\nAI SCORING REASONS (sample):\n'+reasons+'\n\nAnalyze this audience and give a quality report. Be blunt and specific.\n\nReturn ONLY valid JSON (no markdown):\n{\n  "quality_score": 0-100,\n  "verdict": "Poor Quality"|"Average Quality"|"Good Quality"|"Excellent Quality",\n  "main_problems": ["specific problem like \'70% leads said just checking\'"],\n  "audience_profile": "1 sentence describing who these leads are",\n  "intent_analysis": "What is the intent level of these leads based on their messages",\n  "wrong_audience_signals": ["signals that suggest wrong targeting"],\n  "fix_targeting": ["specific fix 1 to attract better leads"],\n  "best_segment": "Which segment (hot/warm etc) to focus all energy on and why",\n  "quick_action": "The single most impactful thing to do with this audience RIGHT NOW"\n}';

      const r = await fetch(API+"/ai-analytics",{method:"POST",headers:H(),body:JSON.stringify({prompt})});
      const d = await r.json();
      if(d.insight){
        try{ setAudienceAI(JSON.parse(d.insight.replace(/```json|```/g,"").trim())); }
        catch{ setAudienceAI({quality_score:50,verdict:"Analysis complete",main_problems:[],audience_profile:d.insight,intent_analysis:"",wrong_audience_signals:[],fix_targeting:[],best_segment:"",quick_action:""}); }
      }
    } catch(e){ notify("Analysis failed: "+e.message,"error"); }
    setAudienceAILoad(false);
  };

  const doAiTplGen = async() => {
    if(aiTplLoad) return;
    setAiTplLoad(true);
    setAiTplResult(null);
    try {
      const {industry, goal, tone, extra} = aiTplForm;
      const prompt = 'You are a WhatsApp marketing expert for Indian businesses. Create a high-converting WhatsApp Business template message.\n\nIndustry: '+industry+'\nGoal: '+goal+'\nTone: '+tone+'\nExtra context: '+(extra||'None')+'\n\nRules:\n- Max 1024 chars total\n- Clear hook, value, CTA\n- 2-4 emojis max\n- Simple language\n- Cold audience safe\n\nReturn ONLY valid JSON (no markdown):\n{\n  "name": "template_name_lowercase_no_spaces",\n  "hook": "First 1-2 lines — attention grabber",\n  "body": "Middle 2-3 lines — value + proof",\n  "cta": "Last line — one clear action",\n  "full_message": "Complete WhatsApp message",\n  "why_it_works": "Why this converts",\n  "variables": []\n}';
      const r = await fetch(API+"/ai-analytics",{method:"POST",headers:H(),body:JSON.stringify({prompt})});
      const d = await r.json();
      if(d.insight){
        try{ setAiTplResult(JSON.parse(d.insight.replace(/```json|```/g,"").trim())); }
        catch{ setAiTplResult({full_message:d.insight,hook:"",body:"",cta:"",name:"ai_template",why_it_works:"",variables:[]}); }
      }
    } catch(e){ notify("AI generation failed: "+e.message,"error"); }
    setAiTplLoad(false);
  };

  const doAiCampCoach = async() => {
    if(campCoachLoad) return;
    setCampCoachLoad(true);
    setCampCoach(null);
    try {
      const ak_key = localStorage.getItem("t172_ai_key")||"";
      // Collect campaign data to analyze
      const history = campHistory.slice(0,5).map(h=>
        `Campaign "${h.name}" (${new Date(h.ts||0).toLocaleDateString()}): ${h.sent} sent, ${h.failed} failed`
      ).join("\n");
      const templateUsed = sTpl ? tpls.find(t=>t.name===sTpl) : null;
      const templatePreview = templateUsed?.preview || "No template selected";
      const replyStats = analytics?.overview
        ? `Sent: ${analytics.overview.total_sent}, Replies: ${analytics.overview.total_received}, Rate: ${analytics.overview.reply_rate}%`
        : "No analytics data loaded";
      const hotLeads = conts.filter(c=>c.tag==="hot").length;
      const coldLeads = conts.filter(c=>c.tag==="cold").length;
      const prompt = `You are an expert WhatsApp marketing coach for Indian businesses (pharma, real estate, franchise, digital marketing).

CAMPAIGN HISTORY (last ${campHistory.length} campaigns):
${history || "No campaigns sent yet"}

CURRENT TEMPLATE MESSAGE:
"${templatePreview}"

OVERALL REPLY STATS:
${replyStats}

LEAD PIPELINE:
Total: ${conts.length} | Hot: ${hotLeads} | Cold: ${coldLeads} | Warm: ${conts.filter(c=>c.tag==="warm").length}

AI SCORING INSIGHTS (top leads):
${conts.filter(c=>c.ai_score_reason).slice(0,5).map(c=>`${c.name||c.phone}: ${c.ai_score_reason}`).join("\n") || "No AI scores yet"}

Based on this campaign data, give a sharp, specific coaching report. Be direct and actionable.

Return ONLY valid JSON (no markdown):
{
  "verdict": "needs_work" | "good" | "excellent",
  "score": 0-100,
  "whats_wrong": ["specific problem 1", "specific problem 2"],
  "what_to_change": ["specific fix 1", "specific fix 2"],
  "improved_message": "Write a better version of their current template message for WhatsApp. Should be 2-3 lines, conversational, clear CTA. In English.",
  "best_time": "Best time to send campaigns for this audience",
  "quick_win": "One thing they can do RIGHT NOW to improve results"
}`;

      const r = await fetch(`${API}/ai-analytics`, {
        method:"POST", headers:H(),
        body: JSON.stringify({prompt})
      });
      const d = await r.json();
      if(d.insight) {
        try {
          const parsed = JSON.parse(d.insight.replace(/```json|```/g,"").trim());
          setCampCoach(parsed);
        } catch { setCampCoach({quick_win: d.insight, verdict:"good", score:50, whats_wrong:[], what_to_change:[], improved_message:"", best_time:""}); }
      }
    } catch(e) { notify("AI Coach failed: "+e.message,"error"); }
    setCampCoachLoad(false);
  };

  const resetCamp=()=>{setCSt("idle");setCsv([]);setCsvNm(null);setSTpl("");setCProg(0);setCLog([]);setCMode("csv");setCLeadTag("all");setCLeadRange("all");setManualRows([{name:"",phone:""}]);if(fileRef.current)fileRef.current.value="";};

  // Build a set of team phone numbers to exclude from leads
  const teamPhoneSet = useMemo(()=>{
    const s = new Set();
    teamAlerts.forEach(t=>s.add(t.wa_phone.replace(/[^0-9]/g,"")));
    return s;
  },[teamAlerts]);

  // Date range cutoff for contacts page
  const contsCutoff = (()=>{
    const now = Date.now();
    if(cRange==="today")     return now - 86400000;
    if(cRange==="yesterday") return now - 2*86400000;
    if(cRange==="7d")        return now - 7*86400000;
    if(cRange==="30d")       return now - 30*86400000;
    if(cRange==="month")     return new Date(new Date().getFullYear(),new Date().getMonth(),1).getTime();
    if(cRange==="lastmonth") return new Date(new Date().getFullYear(),new Date().getMonth()-1,1).getTime();
    if(cRange==="custom"&&cRangeFrom) return new Date(cRangeFrom).getTime();
    return 0;
  })();
  const contsCutoffEnd = cRange==="yesterday"?Date.now()-86400000
    :cRange==="lastmonth"?new Date(new Date().getFullYear(),new Date().getMonth(),1).getTime()
    :cRange==="custom"&&cRangeTo?new Date(cRangeTo+"T23:59:59Z").getTime()
    :Date.now();

  const filtered=conts.filter(c=>{
    const ms=(c.name||"").toLowerCase().includes(search.toLowerCase())||(c.phone||"").includes(search)||Boolean(noteMatches[c.phone]);
    const mt=ftag==="all"||c.tag===ftag;
    const mr=fread==="all"||(fread==="unread"&&(c.unread_count||0)>0)||(fread==="read"&&(c.unread_count||0)===0);
    // Date range filter
    const md = contsCutoff===0 ? true : (()=>{
      const t = c.last_time ? new Date(c.last_time).getTime() : 0;
      return t >= contsCutoff && t <= contsCutoffEnd;
    })();
    // Exclude team member numbers (they are not leads)
    const cleanPhone = (c.phone||"").replace(/[^0-9]/g,"");
    const isTeam = teamPhoneSet.has(cleanPhone);
    return ms&&mt&&mr&&md&&!isTeam;
  });
  // Filter team numbers from main contact list used in inbox
  const nonTeamConts = useMemo(()=>conts.filter(c=>{
    const clean = (c.phone||"").replace(/[^0-9]/g,"");
    return !teamPhoneSet.has(clean);
  }),[conts,teamPhoneSet]);

  const hotC        = nonTeamConts.filter(c=>c.tag==="hot").length;
  const warmC       = nonTeamConts.filter(c=>c.tag==="warm").length;
  const totalUnread = nonTeamConts.reduce((s,c)=>s+(c.unread_count||0),0);

  // ── Sorted contact list — computed outside JSX (hooks can't be in render) ──
  const sortedContacts = useMemo(()=>[...filtered].sort((a,b)=>{
    const unreadDiff=(b.unread_count||0)-(a.unread_count||0);
    if(unreadDiff!==0) return unreadDiff;
    const scoreDiff=(b.lead_score||0)-(a.lead_score||0);
    if(scoreDiff!==0) return scoreDiff;
    return new Date(b.last_time||0)-new Date(a.last_time||0);
  }),[filtered]);

  // ── shared style tokens ──
  const card = {background:"var(--glass)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",border:"1px solid var(--border)",borderRadius:16,boxShadow:"var(--shadow2)"};
  const lbl  = {fontSize:9,fontWeight:800,color:"var(--accent)",letterSpacing:1.2,textTransform:"uppercase",marginBottom:12};
  const ph   = {padding:"16px 20px 12px",background:"var(--glass)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",borderBottom:"1px solid var(--border)",flexShrink:0};

  // ──────────────────────────────────────────────────────
  return (
    <div style={{display:"flex",height:"100dvh",overflow:"hidden",flexDirection:"column"}}>

      {/* ═══ MOBILE TOP BAR ═══ */}
      <div className="m-topbar" style={{display:"none",alignItems:"center",justifyContent:"space-between",
        padding:"12px 16px",paddingTop:"calc(12px + env(safe-area-inset-top,0px))",
        background:"var(--glass)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",
        borderBottom:"1px solid var(--border)",flexShrink:0,zIndex:10,
        boxShadow:"0 2px 16px rgba(0,0,0,0.12)"}}>
        {/* Brand logo */}
        <div style={{display:"flex",alignItems:"center",gap:9,cursor:"pointer"}}
          onClick={()=>{setPage("inbox");setSel(null);setMsgs([]);setChatOpen(false);setShowMobileMore(false);fetchC();}}>
          <LogoMark size={34}/>
          <div style={{lineHeight:1}}>
            <Wordmark compact/>
            <div style={{fontSize:9,color:"var(--txt3)",marginTop:1,letterSpacing:.3}}>
              {page==="inbox"&&<>{conts.length} leads · {totalUnread>0?<span style={{color:"var(--accent)",fontWeight:700}}>{totalUnread} unread</span>:"all read"}</>}
              {page==="contacts"&&<>👥 {conts.length} Leads</>}
              {page==="m_analytics"&&<>📊 Analytics</>}
              {page==="campaigns"&&<>🚀 Campaigns</>}
              {page==="templates"&&<>📋 Templates</>}
              {page==="ai_agent"&&<>🤖 AI Agent</>}
              {page==="reminders"&&<>🔔 Reminders</>}
              {page==="profile"&&<>⚙️ Profile</>}
              {page==="people"&&<>👤 People</>}
              {page==="chatbox"&&<>📱 Chatbox</>}
            </div>
          </div>
        </div>
        {/* Right actions */}
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <ThemeToggle dark={dark} onToggle={onToggle}/>
          <button onClick={onLogout}
            style={{width:34,height:34,background:"var(--surface2)",border:"1px solid var(--border)",
              borderRadius:10,fontSize:14,color:"var(--txt2)",cursor:"pointer",
              display:"flex",alignItems:"center",justifyContent:"center"}}>
            <NavIcon name="logout" size={16}/>
          </button>
        </div>
      </div>

      {/* ═══ DESKTOP LAYOUT (≥769px) ═══ */}
      <div style={{display:"flex",flex:1,overflow:"hidden",minHeight:0}}>

        {/* Mac Dock Sidebar */}
        <MacDock
          nav={NAV}
          page={page}
          setPage={p=>{setPage(p);setSel(null);setMsgs([]);setChatOpen(false);if(p==="inbox"){fetchC();fetchA(aRangeRef.current,aFromRef.current,aToRef.current);}}}
          totalUnread={totalUnread}
          hotC={hotC}
          warmC={warmC}
          conts={conts}
          dark={dark}
          onToggle={onToggle}
          onLogout={onLogout}
        />
        {/* Page content */}
        <div style={{flex:1,display:"flex",overflow:"hidden",position:"relative"}}
  className={`inbox-wrap${chatOpen?" chat-open":""}`}>

          {/* ═════ INBOX ═════ */}
          {page==="inbox"&&(
            <div style={{flex:1,display:"flex",overflow:"hidden",position:"relative"}}>

              {/* Contact list */}
              <div style={{width:300,minWidth:300,background:"var(--bg2)",borderRight:"1px solid var(--border)",display:"flex",flexDirection:"column",flexShrink:0,overflow:"hidden"}}
                className="c-list">
                {/* ── WhatsApp-style header ── */}
                <div style={{padding:"14px 16px 10px",background:"var(--glass)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",borderBottom:"1px solid var(--border)",flexShrink:0}}>
                  {/* Title row */}
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                    <span style={{fontWeight:800,fontSize:18,color:"var(--txt)",letterSpacing:-.5}}>Chats</span>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      {totalUnread>0&&<span style={{background:"var(--accent)",color:"#fff",borderRadius:20,fontSize:10,fontWeight:800,padding:"2px 9px",minWidth:20,textAlign:"center"}}>{totalUnread>999?"999+":totalUnread}</span>}
                      {hotC>0&&<span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:"var(--redbg)",color:"var(--red)",border:"1px solid var(--red)33"}}>🔥 {hotC}</span>}
                    </div>
                  </div>
                  {/* Search */}
                  <div style={{position:"relative",marginBottom:8}}>
                    <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",fontSize:14,color:"var(--txt3)",pointerEvents:"none"}}>🔍</span>
                    <input placeholder="Search name, phone, or notes…" value={search} onChange={e=>setSearch(e.target.value)}
                      className="focus-in"
                      style={{width:"100%",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:22,padding:"9px 14px 9px 36px",color:"var(--txt)",fontSize:13,outline:"none"}}/>
                  </div>
                  {/* Filter tabs — scrollable with left/right arrows */}
                  <div style={{display:"flex",alignItems:"center",gap:4,marginBottom:2}}>
                    <button onClick={()=>pillsRef.current?.scrollBy({left:-120,behavior:"smooth"})}
                      style={{flexShrink:0,width:26,height:26,borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,padding:0,lineHeight:1}}>
                      ‹
                    </button>
                    <div ref={pillsRef} style={{display:"flex",gap:6,overflowX:"auto",scrollbarWidth:"none",flex:1}}>
                      {[
                        {id:"all",         label:"All"},
                        {id:"unread",      label:"Unread "+(nonTeamConts.filter(c=>(c.unread_count||0)>0).length||"")},
                        {id:"open",        label:"Open"},
                        {id:"hot",         label:"🔥 Hot"},
                        {id:"warm",        label:"🌡 Warm"},
                        {id:"cold",        label:"❄️ Cold"},
                        {id:"acquired",    label:"✅ Acquired"},
                        {id:"disqualified",label:"✕ Disq."},
                      ].map(f=>{
                        const isTag = ["open","cold","warm","hot","acquired","disqualified"].includes(f.id);
                        const isRead = f.id==="unread";
                        const active = isTag?(ftag===f.id):(isRead?(fread==="unread"):(f.id==="all"&&ftag==="all"&&fread==="all"));
                        const tgStyle = isTag&&active?{bg:TAG[f.id]?.bg,color:TAG[f.id]?.text,border:TAG[f.id]?.border}:null;
                        return(
                          <button key={f.id} onClick={()=>{
                            if(isTag){setFtag(f.id);}
                            else if(isRead){setFread(v=>v==="unread"?"all":"unread");}
                            else{setFtag("all");setFread("all");}
                          }}
                            style={{flexShrink:0,padding:"5px 13px",borderRadius:20,
                              border:"1.5px solid "+(active?(tgStyle?.border||"var(--accent)"):"var(--border)"),
                              background:active?(tgStyle?.bg||"var(--accentbg)"):"var(--surface)",
                              color:active?(tgStyle?.color||"var(--accent)"):"var(--txt2)",
                              fontSize:11,fontWeight:active?700:500,cursor:"pointer",
                              whiteSpace:"nowrap",transition:"all .15s",
                              boxShadow:active?"0 2px 8px rgba(74,170,39,0.18)":"none",
                            }}>
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                    <button onClick={()=>pillsRef.current?.scrollBy({left:120,behavior:"smooth"})}
                      style={{flexShrink:0,width:26,height:26,borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,fontWeight:700,padding:0,lineHeight:1}}>
                      ›
                    </button>
                  </div>
                </div>
                <div style={{flex:1,overflowY:"auto"}}>
                  {ld&&<div style={{display:"flex",justifyContent:"center",padding:36}}><Spin/></div>}
                  {!ld&&filtered.length===0&&<div style={{textAlign:"center",color:"var(--txt3)",fontSize:12,padding:36}}>No contacts</div>}
                  {sortedContacts.map((c,i)=>{
                    const isSel=sel?.phone===c.phone;
                    const col=aColor(c.phone); const tg=c.tag||"cold";
                    const hasUnread = (c.unread_count||0)>0;
                    const displayName = (c.name&&c.name!=="undefined")?c.name:c.phone;
                    const noteSnippet = noteMatches[c.phone];
                    const matchedByNoteOnly = search.trim().length>=2 && noteSnippet &&
                      !((c.name||"").toLowerCase().includes(search.toLowerCase())||(c.phone||"").includes(search));
                    return(
                      <div key={c.phone} className="hov-row" onClick={()=>openChat(c)}
                        style={{
                          display:"flex",alignItems:"center",
                          padding:"10px 16px",cursor:"pointer",
                          background:isSel?"var(--accentbg2)":"transparent",
                          borderBottom:"1px solid var(--border)",
                          gap:12,
                          animationDelay:Math.min(i*.03,.3)+"s"
                        }}>
                        {/* Avatar — WhatsApp large circle style */}
                        <div style={{position:"relative",flexShrink:0}}>
                          <div style={{
                            width:50,height:50,borderRadius:"50%",
                            background:"linear-gradient(135deg,"+col+"55,"+col+"22)",
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontWeight:800,fontSize:16,color:col,
                            border:"1.5px solid "+(isSel?col+"88":"var(--border)"),
                            boxShadow:isSel?"0 0 0 2px rgba(74,222,128,0.2)":"none",
                          }}>{initials(displayName)}</div>
                          {/* Online dot — unread indicator */}
                          {hasUnread&&<span style={{position:"absolute",bottom:2,right:2,width:12,height:12,borderRadius:"50%",background:"var(--accent)",border:"2px solid var(--bg)"}}/>}
                        </div>

                        {/* Content */}
                        <div style={{flex:1,minWidth:0}}>
                          {/* Row 1: Name + Time */}
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:3}}>
                            <span style={{fontSize:14,fontWeight:hasUnread?700:500,color:"var(--txt)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",maxWidth:"60%"}}>
                              {displayName}
                            </span>
                            <span style={{fontSize:11,color:hasUnread?"var(--accent)":"var(--txt3)",fontWeight:hasUnread?600:400,flexShrink:0,marginLeft:8}}>
                              {relTime(c.last_time)}
                            </span>
                          </div>
                          {/* Row 2: Last message + Unread badge */}
                          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:6}}>
                            <span style={{fontSize:12,color:matchedByNoteOnly?"var(--accent)":hasUnread?"var(--txt2)":"var(--txt3)",fontWeight:hasUnread?500:400,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1}}>
                              {matchedByNoteOnly ? "📝 "+noteSnippet : (c.last_message||"No messages yet")}
                            </span>
                            <div style={{flexShrink:0,display:"flex",alignItems:"center",gap:4}}>
                              {hasUnread&&(
                                <span style={{background:"var(--accent)",color:"#fff",borderRadius:10,fontSize:10,fontWeight:800,padding:"1px 7px",minWidth:20,textAlign:"center",lineHeight:"18px",display:"inline-block"}}>
                                  {c.unread_count>99?"99+":c.unread_count}
                                </span>
                              )}
                            </div>
                          </div>
                          {/* Row 3: Tag pill + Score (compact) */}
                          <div style={{display:"flex",alignItems:"center",gap:5,marginTop:3}}>
                            <span style={{fontSize:8,fontWeight:700,padding:"1px 5px",borderRadius:4,letterSpacing:.3,textTransform:"uppercase",background:TAG[tg]?.bg,color:TAG[tg]?.text,border:"1px solid "+TAG[tg]?.border+"33",flexShrink:0}}>
                              {TAG[tg]?.label}
                            </span>
                            {(c.lead_score||0)>0&&<ScorePill score={c.lead_score}/>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chat panel — desktop: flex child, mobile: full-screen overlay */}
              <div style={{flex:1,display:"flex",flexDirection:"column",background:"var(--bg)",overflow:"hidden",position:"relative",minWidth:0}}
                className={`c-chat${chatOpen?" chat-active":""}`}>

                {!sel&&(
                  <div className="analytics-wrap desktop-analytics" style={{flex:1,overflowY:"auto",padding:"20px 24px",background:"var(--bg2)"}}>
                    <AnalyticsDashboard
                    data={analytics} loading={aLoad}
                    range={aRange}
                    onRangeChange={r=>{
                      setARange(r);
                      aRangeRef.current=r;
                      setAiInsight(null); // reset so hint updates immediately
                      fetchA(r,aFromRef.current,aToRef.current);
                    }}
                    fromDate={aFrom} toDate={aTo}
                    onFromChange={v=>{
                      setAFrom(v); aFromRef.current=v;
                      setAiInsight(null);
                      if(aToRef.current) fetchA("custom",v,aToRef.current);
                    }}
                    onToChange={v=>{
                      setATo(v); aToRef.current=v;
                      setAiInsight(null);
                      if(aFromRef.current) fetchA("custom",aFromRef.current,v);
                    }}
                    onRefresh={()=>fetchA(aRangeRef.current,aFromRef.current,aToRef.current)}
                    conts={conts}
                    aiInsight={aiInsight} aiInsightLoad={aiInsightLoad}
                    onAiAnalyze={doAiAnalytics}
                  />
                  </div>
                )}

                {/* Chat overlay — mobile: fixed fullscreen; desktop: relative flex child */}
                {sel&&(
                  <div style={{background:"var(--bg)",flexDirection:"column",overflow:"hidden",position:"relative"}}
                    className={`chat-overlay ${chatOpen?"open":"closed"}`}
                    onDragOver={e=>{e.preventDefault();setIsDragging(true);}}
                    onDragLeave={e=>{
                      // Only unset when leaving the actual container
                      if(e.target===e.currentTarget) setIsDragging(false);
                    }}
                    onDrop={handleDrop}>
                    {/* Drag overlay */}
                    {isDragging&&(
                      <div style={{position:"absolute",inset:0,zIndex:50,background:"rgba(74,222,128,0.15)",backdropFilter:"blur(4px)",border:"3px dashed var(--accent)",borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",pointerEvents:"none"}}>
                        <div style={{background:"var(--surface2)",padding:"24px 36px",borderRadius:16,boxShadow:"0 12px 48px rgba(0,0,0,0.3)",textAlign:"center"}}>
                          <div style={{fontSize:48,marginBottom:8}}>📎</div>
                          <div style={{fontSize:14,fontWeight:700,color:"var(--accent)"}}>Drop file to attach</div>
                          <div style={{fontSize:11,color:"var(--txt2)",marginTop:4}}>Image, Video, PDF, Document</div>
                        </div>
                      </div>
                    )}

                    {/* ── CHAT HEADER ── */}
                    <div style={{display:"flex",flexDirection:"column",background:"var(--glass)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",borderBottom:"1px solid var(--border)",flexShrink:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 12px"}}>
                      {/* Back button — mobile only */}
                      <button onClick={closeChat} className="back-btn"
                        style={{width:36,height:36,borderRadius:10,border:"none",background:"transparent",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0,color:"var(--txt2)",minHeight:36}}>
                        ‹
                      </button>

                      {/* Avatar */}
                      <div style={{width:38,height:38,borderRadius:11,background:"linear-gradient(135deg,"+aColor(sel.phone)+"25,"+aColor(sel.phone)+"10)",border:"1px solid "+aColor(sel.phone)+"33",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:13,color:aColor(sel.phone),flexShrink:0}}>
                        {initials((sel.name&&sel.name!=="undefined"?sel.name:sel.phone))}
                      </div>

                      {/* Name + tag — flex:1, min-width:0 so it shrinks */}
                      <div style={{flex:1,minWidth:0,overflow:"hidden"}}>
                        <div style={{display:"flex",alignItems:"center",gap:5}}>
                          <span style={{fontSize:13,fontWeight:700,color:"var(--txt)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:"100%"}}>
                            {(sel.name&&sel.name!=="undefined"?sel.name:sel.phone)}
                          </span>
                          {sel.tag&&(
                            <span style={{flexShrink:0,fontSize:8,fontWeight:800,padding:"1px 6px",borderRadius:5,
                              textTransform:"uppercase",letterSpacing:.5,
                              background:TAG[sel.tag]?.bg||"var(--surface2)",
                              color:TAG[sel.tag]?.text||"var(--txt2)",
                              border:"1px solid "+(TAG[sel.tag]?.border||"var(--border)")}}>
                              {sel.tag}
                            </span>
                          )}
                        </div>
                        <div style={{fontSize:10,color:"var(--txt3)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>
                          {sel.phone}
                          {(sel.lead_score||0)>0&&<span style={{marginLeft:6,color:scoreColor(sel.lead_score),fontWeight:700}}>· {sel.lead_score}/100</span>}
                        </div>
                      </div>

                      {/* 📞 Call */}
                      {callState==="idle"&&(
                        <button onClick={startCall}
                          style={{width:34,height:34,borderRadius:9,border:"1.5px solid rgba(74,170,39,0.3)",background:"rgba(74,170,39,0.09)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0,color:"#4AAA27",minHeight:34}}>
                          📞
                        </button>
                      )}
                      {callState==="calling"&&(
                        <button onClick={endCall}
                          style={{padding:"0 8px",height:34,borderRadius:9,border:"1.5px solid #ef4444",background:"rgba(239,68,68,0.10)",cursor:"pointer",display:"flex",alignItems:"center",gap:4,fontSize:10,fontWeight:700,color:"#ef4444",flexShrink:0,animation:"pulse 1.4s ease-in-out infinite",minHeight:34}}>
                          🔴 {Math.floor(callDuration/60)}:{String(callDuration%60).padStart(2,"0")}
                        </button>
                      )}
                      {/* 📊 Mobile AI info — only on mobile (desktop has summary panel) */}
                      <button className="back-btn" onClick={()=>setShowMobileInfo(true)}
                        style={{width:34,height:34,borderRadius:9,border:"1px solid var(--border)",background:"var(--accentbg)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0,minHeight:34,padding:0}}>
                        📊
                      </button>
                      {/* ⋮ Actions */}
                      <div style={{position:"relative",flexShrink:0}}>
                        <button onClick={()=>setShowContactMenu(v=>!v)}
                          style={{width:34,height:34,borderRadius:9,border:"1px solid var(--border)",background:"var(--surface2)",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,color:"var(--txt2)",minHeight:34}}>
                          ⋮
                        </button>
                        {showContactMenu&&(
                          <div className="contact-menu-dropdown" style={{position:"absolute",right:0,top:"calc(100% + 6px)",zIndex:9000,background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:12,boxShadow:"var(--shadow)",minWidth:180,overflow:"hidden",animation:"fadeUp .15s ease"}}>
                            {[
                              {icon:"✅",label:"Opt In",     action:()=>doContactAction("optin")},
                              {icon:"🚫",label:"Opt Out",    action:()=>doContactAction("optout")},
                              {icon:"🔒",label:"Block",      action:()=>doContactAction("block")},
                              {icon:"🗑️",label:"Delete Contact", action:()=>doContactAction("delete"),danger:true},
                            ].map(item=>(
                              <button key={item.label} onClick={()=>{item.action();setShowContactMenu(false);}}
                                style={{display:"flex",alignItems:"center",gap:10,width:"100%",padding:"10px 14px",background:"transparent",border:"none",borderBottom:"1px solid var(--border)",cursor:"pointer",color:item.danger?"var(--red)":"var(--txt)",fontSize:12,fontWeight:500,textAlign:"left"}}>
                                <span>{item.icon}</span>{item.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    </div>

                    {/* ── MOBILE LEAD INFO BOTTOM SHEET ── */}
                    {showMobileInfo&&(
                      <div style={{position:"fixed",inset:0,zIndex:8000,background:"rgba(0,0,0,0.55)"}}
                        onClick={()=>setShowMobileInfo(false)}>
                        <div onClick={e=>e.stopPropagation()}
                          style={{position:"absolute",bottom:0,left:0,right:0,
                            background:"var(--bg2)",borderRadius:"22px 22px 0 0",
                            maxHeight:"88vh",display:"flex",flexDirection:"column",overflow:"hidden",
                            boxShadow:"0 -8px 40px rgba(0,0,0,0.4)",
                            animation:"slideUp .28s cubic-bezier(.22,1,.36,1) both",
                            paddingBottom:"env(safe-area-inset-bottom,16px)"}}>

                          {/* Sheet handle + header */}
                          <div style={{padding:"12px 18px 10px",borderBottom:"1px solid var(--border)",
                            background:"var(--surface2)",flexShrink:0,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                            <div style={{display:"flex",alignItems:"center",gap:8}}>
                              <span style={{fontSize:14}}>🧠</span>
                              <span style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>AI Summary</span>
                              {summary?.loading&&<Spin sz={11}/>}
                            </div>
                            <button onClick={()=>setShowMobileInfo(false)}
                              style={{width:28,height:28,borderRadius:8,border:"1px solid var(--border)",
                                background:"var(--surface)",cursor:"pointer",color:"var(--txt2)",fontSize:14,
                                display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
                          </div>

                          {/* Scrollable content */}
                          <div style={{overflowY:"auto",flex:1,WebkitOverflowScrolling:"touch",padding:"14px 16px",display:"flex",flexDirection:"column",gap:12}}>

                            {/* AI Summary */}
                            {summary?.text&&(
                              <div style={{fontSize:13,fontWeight:700,color:"var(--txt)",lineHeight:1.55,
                                padding:"10px 12px",background:"var(--accentbg)",borderRadius:10,
                                border:"1px solid var(--accent)22"}}>
                                {summary.text}
                              </div>
                            )}
                            {summary?.loading&&!summary?.text&&(
                              <div style={{fontSize:12,color:"var(--txt3)",display:"flex",alignItems:"center",gap:6}}><Spin sz={11}/>Analyzing conversation…</div>
                            )}
                            {!summary&&msgs.length<3&&(
                              <div style={{fontSize:12,color:"var(--txt3)"}}>Send more messages to generate an AI summary.</div>
                            )}

                            {/* Intent */}
                            {summary?.structured?.intent&&(
                              <div style={{background:"var(--surface2)",borderRadius:10,padding:"10px 12px",border:"1px solid var(--border)"}}>
                                <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:5}}>🎯 Intent</div>
                                <div style={{fontSize:12,color:"var(--txt2)",lineHeight:1.6}}>{summary.structured.intent}</div>
                              </div>
                            )}

                            {/* Key details */}
                            {summary?.structured?.details&&(()=>{
                              const det=summary.structured.details;
                              const rows=[
                                det.industry&&["💼","Industry",det.industry],
                                det.location&&["📍","Location",det.location],
                                det.budget  &&["💰","Budget",  det.budget],
                                det.timeline&&["⏰","Timeline",det.timeline],
                                det.product &&["📦","Wants",   det.product],
                              ].filter(Boolean);
                              if(!rows.length) return null;
                              return(
                                <div style={{background:"var(--surface2)",borderRadius:10,padding:"10px 12px",border:"1px solid var(--border)"}}>
                                  <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>Key Details</div>
                                  {rows.map(([icon,label,val])=>(
                                    <div key={label} style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:6}}>
                                      <span style={{fontSize:12,flexShrink:0,marginTop:1}}>{icon}</span>
                                      <span style={{fontSize:10,color:"var(--txt3)",fontWeight:600,minWidth:60,flexShrink:0}}>{label}</span>
                                      <span style={{fontSize:12,color:"var(--txt)",fontWeight:600,lineHeight:1.4}}>{val}</span>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Next action */}
                            {summary?.structured?.next_action&&(
                              <div style={{padding:"10px 12px",borderRadius:10,
                                background:summary.structured.readiness==="hot"?"rgba(239,68,68,0.09)":summary.structured.readiness==="warm"?"rgba(74,170,39,0.09)":"var(--surface2)",
                                border:"1px solid "+(summary.structured.readiness==="hot"?"#ef444433":summary.structured.readiness==="warm"?"var(--accent)33":"var(--border)")}}>
                                <div style={{fontSize:9,fontWeight:700,letterSpacing:.8,textTransform:"uppercase",marginBottom:4,
                                  color:summary.structured.readiness==="hot"?"#ef4444":summary.structured.readiness==="warm"?"var(--accent)":"var(--txt3)"}}>
                                  {summary.structured.readiness==="hot"?"🔥 Next Action":summary.structured.readiness==="warm"?"🌡️ Next Action":"❄️ Next Action"}
                                </div>
                                <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.5,fontWeight:500}}>{summary.structured.next_action}</div>
                              </div>
                            )}

                            {/* Re-qualify button */}
                            <button onClick={()=>{doQualify(sel.phone);}} disabled={qualifying}
                              style={{padding:"13px",borderRadius:11,border:"none",
                                background:qualifying?"var(--surface2)":"linear-gradient(135deg,var(--accent),var(--accent2))",
                                color:qualifying?"var(--txt3)":"#fff",fontSize:13,fontWeight:700,
                                cursor:qualifying?"not-allowed":"pointer",
                                display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                                boxShadow:qualifying?"none":"0 4px 20px var(--accentbg2)"}}>
                              {qualifying?<><Spin sz={13}/> Qualifying…</>:<>🎯 Re-qualify with AI</>}
                            </button>

                            {/* Score card */}
                            {(sel.lead_score||0)>0&&(
                              <ScoreCard score={sel.lead_score} aiReason={sel.ai_score_reason||""} aiScored={sel.ai_scored||0}/>
                            )}

                            {/* AI-first Lead Profile — same as desktop */}
                            {(()=>{
                              const det = summary?.structured?.details || {};
                              const kw  = extractLeadInfo(msgs);
                              const received = msgs.filter(m=>m.dir!=="out"&&m.direction!=="outgoing").length;
                              const rows = [
                                ["📞","Phone",    sel.phone,                                       true ],
                                ["💼","Industry", det.industry || kw.industry || null,             false],
                                ["📍","Location", det.location || null,                            false],
                                ["💰","Budget",   det.budget   || null,                            false],
                                ["⏰","Timeline", det.timeline || null,                            false],
                                ["📦","Wants",    det.product  || kw.category || null,             false],
                                ["🪪","License",  kw.license   || null,                            false],
                                ["💬","Messages", received+" received",                            true ],
                              ].filter(([,,v,required])=>required||v);
                              return(
                                <div style={{background:"var(--surface2)",borderRadius:10,border:"1px solid var(--border)",overflow:"hidden"}}>
                                  <div style={{padding:"7px 12px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"var(--surface)"}}>
                                    <span style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase"}}>Lead Profile</span>
                                    {det.industry&&<span style={{fontSize:8,fontWeight:700,color:"var(--accent)",background:"var(--accentbg)",padding:"1px 6px",borderRadius:4,letterSpacing:.3}}>🧠 AI</span>}
                                  </div>
                                  {rows.map(([icon,label,val],i)=>(
                                    <div key={label} style={{display:"flex",alignItems:"flex-start",gap:8,padding:"7px 12px",
                                      borderBottom:i<rows.length-1?"1px solid var(--border)22":"none",
                                      background:i%2===0?"transparent":"rgba(255,255,255,0.015)"}}>
                                      <span style={{fontSize:12,flexShrink:0,marginTop:1,opacity:.7}}>{icon}</span>
                                      <span style={{fontSize:10,color:"var(--txt3)",fontWeight:600,minWidth:60,flexShrink:0,paddingTop:2}}>{label}</span>
                                      <span style={{fontSize:12,
                                        color:label==="Budget"?"var(--accent)":label==="License"?"#f59e0b":"var(--txt)",
                                        fontWeight:label==="Budget"||label==="License"?700:600,lineHeight:1.4}}>{val}</span>
                                    </div>
                                  ))}
                                </div>
                              );
                            })()}

                            {/* Quick tag */}
                            <div>
                              <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>Quick Tag</div>
                              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:6}}>
                                {["open","cold","warm","hot","acquired","disqualified"].map(t=>(
                                  <button key={t} onClick={()=>{doTag(t);setShowMobileInfo(false);}}
                                    style={{padding:"8px 4px",borderRadius:9,border:"1.5px solid "+(sel.tag===t?TAG[t].border:"var(--border2)"),
                                      background:sel.tag===t?TAG[t].bg:"var(--surface)",
                                      color:sel.tag===t?TAG[t].text:"var(--txt2)",
                                      fontSize:10,fontWeight:700,cursor:"pointer",
                                      boxShadow:sel.tag===t?"0 2px 8px "+TAG[t].dot+"22":"none"}}>
                                    {TAG[t].label}
                                  </button>
                                ))}
                              </div>
                            </div>

                          </div>
                        </div>
                      </div>
                    )}

                    {/* ── MESSAGES ── */}
                    <div ref={msgBoxRef} className="msgs-box" style={{flex:1,overflowY:"auto",padding:"16px 20px 8px",display:"flex",flexDirection:"column",gap:8,WebkitOverflowScrolling:"touch"}}>
                      {mLd&&msgs.length===0&&<div style={{display:"flex",justifyContent:"center",padding:24}}><Spin/></div>}
                      {!mLd&&msgs.length===0&&<div style={{textAlign:"center",color:"var(--txt3)",fontSize:12,padding:24}}>No messages yet</div>}
                      {msgs.map((m,i)=>{
                        const out=m.dir==="out"||m.direction==="outgoing";
                        const st=m.status||(out?"sent":null);
                        const isMedia = ["image","video","document","audio"].includes(m.type);
                        const caption = isMedia ? (m.media?.caption||"") : "";
                        return(
                          <div key={i+"-"+(m.ts||i)+"-"+(m.status||"")} className={out?"msg-out":"msg-in"} style={{display:"flex",justifyContent:out?"flex-end":"flex-start",animationDelay:Math.min(i*0.03,0.3)+"s"}}>
                            <div style={{maxWidth:isMedia?"75%":"68%",padding:isMedia?"6px 6px 6px 6px":"10px 14px 8px",background:out?"var(--chat-out)":"var(--chat-in)",color:out?"#fff":"var(--txt)",borderRadius:out?"20px 20px 4px 20px":"20px 20px 20px 4px",boxShadow:out?"0 4px 16px rgba(74,222,128,0.20)":"0 2px 8px rgba(0,0,0,0.12)",wordBreak:"break-word",backdropFilter:out?"none":"blur(8px)",overflow:"hidden"}}>
                              {isMedia ? (
                                <div style={{padding:"4px 8px 0"}}>
                                  <MediaBubble media={m.media||{}} type={m.type} ak={ak} out={out} caption={caption}/>
                                </div>
                              ) : (
                                <div style={{fontSize:13,lineHeight:1.55}}>{m.text||m.content}</div>
                              )}
                              <div style={{display:"flex",alignItems:"center",justifyContent:"flex-end",gap:3,marginTop:3,padding:isMedia?"0 8px 4px":0}}>
                                <span style={{fontSize:9,color:out?"rgba(255,255,255,.45)":"var(--txt3)",whiteSpace:"nowrap",letterSpacing:.1}}>
                                  {msgTime(m.ts)||m.time}
                                </span>
                                {out&&<Ticks status={st} ts={m.ts}/>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={endRef}/>
                    </div>

                    {/* ── MEDIA PREVIEW (if attached) ── */}
                    {mediaPreview&&(
                      <div style={{padding:"10px 16px",borderTop:"1px solid var(--border)",background:"var(--surface2)",display:"flex",gap:10,alignItems:"flex-start",flexShrink:0}}>
                        {/* Thumbnail */}
                        <div style={{width:60,height:60,borderRadius:8,background:"var(--surface3)",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,overflow:"hidden",position:"relative"}}>
                          {mediaPreview.type.startsWith("image/")
                            ? <img src={mediaPreview.url} alt="preview" style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                            : mediaPreview.type.startsWith("video/")
                              ? <video src={mediaPreview.url} style={{width:"100%",height:"100%",objectFit:"cover"}}/>
                              : <span style={{fontSize:26}}>📄</span>}
                        </div>
                        {/* Info + caption input */}
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:11,fontWeight:600,color:"var(--txt)",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{mediaPreview.file.name}</div>
                          <div style={{fontSize:10,color:"var(--txt3)",marginBottom:6}}>{(mediaPreview.file.size/1024).toFixed(0)} KB · {mediaPreview.type||"file"}</div>
                          <input className="focus-in" placeholder="Add a caption (optional)…"
                            value={mediaCaption} onChange={e=>setMediaCaption(e.target.value)}
                            onKeyDown={e=>e.key==="Enter"&&!send&&doSendMedia()}
                            style={{width:"100%",padding:"6px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                        </div>
                        {/* Cancel button */}
                        <button onClick={()=>{
                            if(mediaPreview?.url) URL.revokeObjectURL(mediaPreview.url);
                            setMediaPreview(null); setMediaCaption("");
                            if(mediaInputRef.current) mediaInputRef.current.value="";
                          }}
                          style={{width:30,height:30,borderRadius:8,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--txt2)",cursor:"pointer",fontSize:16,flexShrink:0,lineHeight:1}}>×</button>
                      </div>
                    )}

                    {/* ── INPUT ── */}
                    <div style={{display:"flex",gap:8,padding:"12px 16px",paddingBottom:"calc(12px + env(safe-area-inset-bottom,0px))",borderTop:"1px solid var(--border)",background:"var(--glass)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",flexShrink:0,alignItems:"center"}}>
                      {/* Attach button */}
                      <button onClick={()=>mediaInputRef.current?.click()} title="Attach file"
                        style={{width:40,height:40,background:"var(--surface3)",border:"1px solid var(--border)",borderRadius:20,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0,color:"var(--txt2)",transition:"all .15s"}}
                        onMouseEnter={e=>{e.currentTarget.style.background="var(--accentbg)";e.currentTarget.style.color="var(--accent)";}}
                        onMouseLeave={e=>{e.currentTarget.style.background="var(--surface3)";e.currentTarget.style.color="var(--txt2)";}}>
                        📎
                      </button>
                      <input type="file" ref={mediaInputRef} style={{display:"none"}}
                        accept="image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip"
                        onChange={handleFilePick}/>

                      {/* Quick reply dropdown */}
                      {showQrPicker&&(
                        <div style={{position:"absolute",bottom:"calc(100% + 8px)",left:12,right:12,zIndex:200,
                          background:"var(--surface2)",border:"1px solid var(--border2)",borderRadius:14,
                          boxShadow:"var(--shadow)",maxHeight:240,overflowY:"auto"}}>
                          <div style={{padding:"8px 12px 6px",borderBottom:"1px solid var(--border)",display:"flex",gap:8,alignItems:"center",flexShrink:0}}>
                            <span style={{fontSize:13,color:"var(--accent)",fontWeight:800,fontFamily:"monospace"}}>/</span>
                            <input autoFocus value={qrSearch} onChange={e=>setQrSearch(e.target.value)}
                              placeholder="Search shortcuts…"
                              style={{flex:1,border:"none",background:"transparent",color:"var(--txt)",fontSize:13,outline:"none"}}/>
                            <button onClick={()=>{setShowQrPicker(false);setQrSearch("");}} style={{background:"none",border:"none",color:"var(--txt3)",cursor:"pointer",fontSize:16,lineHeight:1}}>×</button>
                          </div>
                          {quickReplies.filter(r=>!qrSearch||("/"+r.shortcut).includes(qrSearch.toLowerCase())||r.title.toLowerCase().includes(qrSearch.toLowerCase())).map((r,i)=>(
                            <div key={r.id} onClick={()=>{setInput(r.message);setShowQrPicker(false);setQrSearch("");setTimeout(()=>inRef.current?.focus(),50);}}
                              style={{padding:"10px 14px",cursor:"pointer",borderTop:i===0?"none":"1px solid var(--border)",
                                display:"flex",flexDirection:"column",gap:4,transition:"background .1s"}}
                              onMouseEnter={e=>e.currentTarget.style.background="var(--accentbg)"}
                              onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                              <div style={{display:"flex",alignItems:"center",gap:8}}>
                                <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:100,background:"rgba(74,170,39,0.1)",color:"var(--accent)",fontFamily:"monospace"}}>/{r.shortcut}</span>
                                <span style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>{r.title}</span>
                              </div>
                              <div style={{fontSize:11,color:"var(--txt2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",paddingLeft:4}}>{r.message}</div>
                            </div>
                          ))}
                          {quickReplies.filter(r=>!qrSearch||("/"+r.shortcut).includes(qrSearch.toLowerCase())||r.title.toLowerCase().includes(qrSearch.toLowerCase())).length===0&&(
                            <div style={{padding:"14px",fontSize:12,color:"var(--txt3)",textAlign:"center"}}>
                              No quick replies yet.{" "}
                              <button onClick={()=>{setShowQrPicker(false);setShowQrManager(true);}} style={{background:"none",border:"none",color:"var(--accent)",cursor:"pointer",fontSize:12,fontWeight:700}}>+ Create one</button>
                            </div>
                          )}
                        </div>
                      )}
                      <input ref={inRef} className="focus-in"
                        style={{flex:1,background:"var(--surface3)",border:"1px solid var(--border)",borderRadius:24,padding:"12px 18px",color:"var(--txt)",fontSize:13,outline:"none",transition:"border .2s,box-shadow .2s",minWidth:0}}
                        placeholder={mediaPreview?"Press send to deliver media…":"Type / for quick replies…"} value={input}
                        disabled={!!mediaPreview}
                        onChange={e=>{
                          const v=e.target.value;
                          setInput(v);
                          if(v==="/"||v.startsWith("/")){setShowQrPicker(true);setQrSearch(v.slice(1));}
                          else{setShowQrPicker(false);setQrSearch("");}
                        }}
                        onKeyDown={e=>{
                          if(e.key==="Escape"){setShowQrPicker(false);setQrSearch("");}
                          else if(e.key==="Enter"&&!e.shiftKey){setShowQrPicker(false);doSend();}
                        }}/>

                      <button className="send-btn" onClick={mediaPreview?doSendMedia:doSend}
                        style={{width:46,height:46,background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:23,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",opacity:send?0.6:1,transition:"all .2s cubic-bezier(.22,1,.36,1)",flexShrink:0,boxShadow:send?"none":"0 4px 16px rgba(74,222,128,0.28)"}}>
                        {send?<Spin sz={14} c="#fff"/>:<svg width="17" height="17" viewBox="0 0 24 24" fill="none"><path d="M22 2L11 13" stroke="#fff" strokeWidth="2.2" strokeLinecap="round"/><path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
                      </button>
                    </div>

                  </div>
                )}
              </div>

              {/* ── RIGHT SUMMARY PANEL — always visible when chat open ── */}
              {sel&&(
                <div style={{width:248,minWidth:248,borderLeft:"1px solid var(--border)",display:"flex",flexDirection:"column",background:"var(--glass)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",flexShrink:0,overflow:"hidden",animation:"slideInRight .3s cubic-bezier(.22,1,.36,1) both"}}
                  className="summary-panel">
                  {/* Header */}
                  <div style={{padding:"16px 16px 12px",borderBottom:"1px solid var(--border)",flexShrink:0,background:"var(--surface2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:6}}>
                      <span style={{fontSize:14}}>🧠</span>
                      <span style={{fontSize:10,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase"}}>AI Summary</span>
                      {summary?.loading&&<Spin sz={10}/>}
                    </div>
                  </div>
                  {/* Summary content — structured rich display */}
                  <div style={{padding:"12px 14px",flex:1,overflowY:"auto",display:"flex",flexDirection:"column",gap:10}}>
                    {!summary&&msgs.length<3&&(
                      <div style={{fontSize:11,color:"var(--txt3)",lineHeight:1.6}}>Send a few messages to generate an AI summary.</div>
                    )}
                    {summary?.loading&&!summary?.text&&(
                      <div style={{fontSize:11,color:"var(--txt3)",display:"flex",alignItems:"center",gap:6}}><Spin sz={10}/> Analyzing…</div>
                    )}
                    {summary?.text&&(
                      <div style={{fontSize:12,fontWeight:700,color:"var(--txt)",lineHeight:1.55,padding:"8px 10px",background:"var(--accentbg)",borderRadius:8,border:"1px solid var(--accent)22"}}>
                        {summary.text}
                      </div>
                    )}
                    {summary?.structured?.intent&&(
                      <div>
                        <div style={{fontSize:8,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>🎯 Intent</div>
                        <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.6}}>{summary.structured.intent}</div>
                      </div>
                    )}
                    {summary?.structured?.details&&(()=>{
                      const det=summary.structured.details;
                      const rows=[
                        det.industry&&["💼","Industry",det.industry],
                        det.location&&["📍","Location",det.location],
                        det.budget  &&["💰","Budget",  det.budget],
                        det.timeline&&["⏰","Timeline",det.timeline],
                        det.product &&["📦","Wants",   det.product],
                      ].filter(Boolean);
                      if(!rows.length) return null;
                      return(
                        <div style={{background:"var(--surface2)",borderRadius:9,padding:"8px 10px",border:"1px solid var(--border)"}}>
                          <div style={{fontSize:8,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:6}}>Key Details</div>
                          <div style={{display:"flex",flexDirection:"column",gap:5}}>
                            {rows.map(([icon,label,val])=>(
                              <div key={label} style={{display:"flex",alignItems:"flex-start",gap:6}}>
                                <span style={{fontSize:10,flexShrink:0}}>{icon}</span>
                                <span style={{fontSize:9,color:"var(--txt3)",fontWeight:600,minWidth:54,flexShrink:0,paddingTop:1}}>{label}</span>
                                <span style={{fontSize:11,color:"var(--txt)",fontWeight:600,lineHeight:1.4}}>{val}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                    {summary?.structured?.next_action&&(
                      <div style={{padding:"8px 10px",borderRadius:8,
                        background:summary.structured.readiness==="hot"?"rgba(239,68,68,0.08)":summary.structured.readiness==="warm"?"rgba(74,170,39,0.08)":"var(--surface2)",
                        border:"1px solid "+(summary.structured.readiness==="hot"?"#ef444433":summary.structured.readiness==="warm"?"var(--accent)33":"var(--border)")}}>
                        <div style={{fontSize:8,fontWeight:700,letterSpacing:.8,textTransform:"uppercase",marginBottom:3,
                          color:summary.structured.readiness==="hot"?"#ef4444":summary.structured.readiness==="warm"?"var(--accent)":"var(--txt3)"}}>
                          {summary.structured.readiness==="hot"?"🔥 Next Action":summary.structured.readiness==="warm"?"🌡️ Next Action":"❄️ Next Action"}
                        </div>
                        <div style={{fontSize:11,color:"var(--txt)",lineHeight:1.5,fontWeight:500}}>{summary.structured.next_action}</div>
                      </div>
                    )}
                  </div>

                  {/* AI-powered Lead Info */}
                  <div style={{padding:"10px 14px",borderTop:"1px solid var(--border)",flexShrink:0,display:"flex",flexDirection:"column",gap:8}}>

                    {/* Re-qualify button */}
                    <button onClick={()=>doQualify(sel.phone)} disabled={qualifying}
                      style={{width:"100%",padding:"8px 10px",borderRadius:9,border:"1px solid var(--accent)44",
                        background:"var(--accentbg)",color:"var(--accent)",fontSize:11,fontWeight:700,
                        cursor:qualifying?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
                      {qualifying?<><Spin sz={11} c="var(--accent)"/><span>Qualifying…</span></>:<><span>🎯</span><span>Re-qualify with AI</span></>}
                    </button>

                    {/* Score ring */}
                    {(sel.lead_score||0)>0&&(
                      <ScoreCard score={sel.lead_score} aiReason={sel.ai_score_reason||""} aiScored={sel.ai_scored||0}/>
                    )}

                    {/* Smart info rows — AI fields first, fallback to keyword */}
                    {(()=>{
                      const det = summary?.structured?.details || {};
                      const kw  = extractLeadInfo(msgs);
                      const received = msgs.filter(m=>m.dir!=="out"&&m.direction!=="outgoing").length;
                      const rows = [
                        ["📞", "Phone",    sel.phone,                                        true ],
                        ["💼", "Industry", det.industry || kw.industry || null,              false],
                        ["📍", "Location", det.location || null,                             false],
                        ["💰", "Budget",   det.budget   || null,                             false],
                        ["⏰", "Timeline", det.timeline || null,                             false],
                        ["📦", "Wants",    det.product  || kw.category || null,              false],
                        ["🪪", "License",  kw.license   || null,                             false],
                        ["💬", "Messages", received+" received",                             true ],
                      ].filter(([,,v,required])=>required||v);
                      return(
                        <div style={{display:"flex",flexDirection:"column",gap:0,background:"var(--surface2)",borderRadius:10,border:"1px solid var(--border)",overflow:"hidden"}}>
                          <div style={{padding:"7px 10px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                            <span style={{fontSize:8,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase"}}>Lead Profile</span>
                            {det.industry&&<span style={{fontSize:8,fontWeight:700,color:"var(--accent)",background:"var(--accentbg)",padding:"1px 6px",borderRadius:4,letterSpacing:.3}}>🧠 AI</span>}
                          </div>
                          {rows.map(([icon,label,val],i)=>(
                            <div key={label} style={{display:"flex",alignItems:"flex-start",gap:7,padding:"6px 10px",
                              borderBottom:i<rows.length-1?"1px solid var(--border)22":"none",
                              background:i%2===0?"transparent":"rgba(255,255,255,0.015)"}}>
                              <span style={{fontSize:11,flexShrink:0,marginTop:1,opacity:.7}}>{icon}</span>
                              <span style={{fontSize:9,color:"var(--txt3)",fontWeight:600,minWidth:52,flexShrink:0,paddingTop:2}}>{label}</span>
                              <span style={{fontSize:11,color:label==="Phone"?"var(--txt2)":label==="Budget"?"var(--accent)":label==="License"?"#f59e0b":"var(--txt)",
                                fontWeight:label==="Budget"||label==="License"?700:600,lineHeight:1.4,wordBreak:"break-all"}}>{val}</span>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>

                  {/* ── LEAD NOTES ── */}
                  <div style={{borderTop:"1px solid var(--border)",flexShrink:0}}>
                    <div style={{padding:"8px 14px 6px",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase"}}>📝 Notes</div>
                      {noteLoad&&<Spin sz={10}/>}
                    </div>
                    {/* Notes list */}
                    {leadNotes.length>0&&(
                      <div style={{maxHeight:110,overflowY:"auto",padding:"0 14px"}}>
                        {leadNotes.map(n=>(
                          <div key={n.id} style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5,padding:"6px 8px",background:"var(--surface2)",borderRadius:7,marginBottom:5,position:"relative",border:"1px solid var(--border)"}}>
                            <div style={{paddingRight:32}}>{n.note}</div>
                            <div style={{fontSize:9,color:"var(--txt3)",marginTop:3}}>{new Date(n.created_at).toLocaleDateString([],{month:"short",day:"numeric"})}</div>
                            <div style={{position:"absolute",top:4,right:6,display:"flex",gap:4}}>
                              <button onClick={()=>{setNoteText(n.note);setEditNote(n);}} style={{background:"none",border:"none",cursor:"pointer",color:"var(--txt3)",fontSize:10,padding:2}}>✏</button>
                              <button onClick={()=>deleteNote(n.id)} style={{background:"none",border:"none",cursor:"pointer",color:"var(--red)",fontSize:10,padding:2}}>✕</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    {/* Add note input */}
                    <div style={{padding:"4px 14px 8px",display:"flex",gap:6}}>
                      <input value={noteText} onChange={e=>setNoteText(e.target.value)}
                        onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&saveNote()}
                        placeholder={editNote?"Edit note…":"Add note… (Enter to save)"}
                        style={{flex:1,padding:"6px 10px",borderRadius:8,border:"1px solid var(--border2)",background:"var(--surface2)",color:"var(--txt)",fontSize:11,outline:"none"}}/>
                      <button onClick={saveNote} disabled={!noteText.trim()}
                        style={{padding:"6px 9px",borderRadius:8,border:"none",background:noteText.trim()?"var(--accentbg)":"var(--surface3)",color:noteText.trim()?"var(--accent)":"var(--txt3)",cursor:noteText.trim()?"pointer":"not-allowed",fontSize:13}}>
                        {editNote?"✓":"＋"}
                      </button>
                      {editNote&&<button onClick={()=>{setEditNote(null);setNoteText("");}} style={{padding:"6px 8px",borderRadius:8,border:"none",background:"var(--surface3)",color:"var(--txt3)",cursor:"pointer",fontSize:11}}>✕</button>}
                    </div>
                  </div>

                  {/* Quick actions */}
                  <div style={{padding:"10px 14px",borderTop:"1px solid var(--border)",flexShrink:0,display:"flex",flexDirection:"column",gap:6}}>
                    <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:2}}>Quick Tag</div>
                    <div style={{display:"flex",gap:5}}>
                      {["open","cold","warm","hot","acquired","disqualified"].map(t=>(
                        <button key={t} onClick={()=>doTag(t)}
                          style={{flex:1,fontSize:9,fontWeight:700,padding:"5px 2px",borderRadius:7,border:"1px solid "+(sel.tag===t?TAG[t].border:"var(--border2)"),
                            background:sel.tag===t?TAG[t].bg:"var(--surface)",
                            color:sel.tag===t?TAG[t].text:"var(--txt2)",
                            cursor:"pointer",transition:"all .15s",textTransform:"uppercase",
                            boxShadow:sel.tag===t?"0 2px 8px "+TAG[t].dot+"22":"none"}}>
                          {TAG[t].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═════ CONTACTS ═════ */}
          {page==="contacts"&&(
            <div className="page-scroll-all" style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{...ph,display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8}}>
                <div>
                  <div style={{fontWeight:800,fontSize:17,color:"var(--txt)"}}>Contacts</div>
                  <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{conts.length} total leads</div>
                </div>
                <div style={{display:"flex",gap:8}}>
                  {[{l:"Total",v:conts.length,c:"var(--accent)"},{l:"Hot 🔥",v:hotC,c:"var(--red)"},{l:"Warm",v:warmC,c:"var(--accent2)"}].map(s=>(
                    <div key={s.l} style={{...card,padding:"7px 12px",textAlign:"center"}}>
                      <div style={{fontSize:16,fontWeight:800,color:s.c}}>{s.v}</div>
                      <div style={{fontSize:9,color:"var(--txt3)"}}>{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Date range pills */}
              <div style={{padding:"10px 14px 0",display:"flex",gap:6,overflowX:"auto",scrollbarWidth:"none",flexShrink:0}}>
                {[
                  {k:"all",       l:"All Time"},
                  {k:"today",     l:"Today"},
                  {k:"yesterday", l:"Yesterday"},
                  {k:"7d",        l:"7 Days"},
                  {k:"30d",       l:"30 Days"},
                  {k:"month",     l:"This Month"},
                  {k:"lastmonth", l:"Last Month"},
                  {k:"custom",    l:"📅 Custom"},
                ].map(r=>(
                  <button key={r.k} onClick={()=>{setCRange(r.k);if(r.k!=="custom"){setCRangeFrom("");setCRangeTo("");}}}
                    style={{padding:"6px 12px",borderRadius:20,flexShrink:0,whiteSpace:"nowrap",
                      border:"1.5px solid "+(cRange===r.k?"var(--accent)":"var(--border)"),
                      background:cRange===r.k?"var(--accent)":"transparent",
                      color:cRange===r.k?"#fff":"var(--txt2)",
                      fontSize:11,fontWeight:700,cursor:"pointer",
                      transition:"all .15s",
                      boxShadow:cRange===r.k?"0 3px 10px rgba(74,170,39,0.28)":"none"}}>
                    {r.l}
                  </button>
                ))}
              </div>
              {/* Custom date inputs */}
              {cRange==="custom"&&(
                <div style={{padding:"6px 14px 0",display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                  <span style={{fontSize:11,fontWeight:600,color:"var(--accent)"}}>From</span>
                  <input type="date" value={cRangeFrom} onChange={e=>setCRangeFrom(e.target.value)}
                    style={{padding:"6px 10px",borderRadius:8,border:"1.5px solid var(--accent)44",background:"var(--surface2)",color:"var(--txt)",fontSize:12,outline:"none",cursor:"pointer"}}/>
                  <span style={{fontSize:14,color:"var(--accent)",fontWeight:700}}>→</span>
                  <span style={{fontSize:11,fontWeight:600,color:"var(--accent)"}}>To</span>
                  <input type="date" value={cRangeTo} onChange={e=>setCRangeTo(e.target.value)}
                    style={{padding:"6px 10px",borderRadius:8,border:"1.5px solid var(--accent)44",background:"var(--surface2)",color:"var(--txt)",fontSize:12,outline:"none",cursor:"pointer"}}/>
                  {cRangeFrom&&cRangeTo&&<span style={{fontSize:10,color:"var(--accent)",fontWeight:600}}>✓ {filtered.length} leads in range</span>}
                </div>
              )}

              <div style={{padding:"10px 14px 0",display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}>
                <input placeholder="Search name, phone, or notes…" value={search} onChange={e=>setSearch(e.target.value)} className="focus-in"
                  style={{flex:1,minWidth:120,background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:10,padding:"9px 13px",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                <select value={cSort||"score"} onChange={e=>setCSort(e.target.value)}
                  style={{padding:"8px 10px",borderRadius:10,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:11,cursor:"pointer",fontWeight:600}}>
                  <option value="score">↓ Score</option>
                  <option value="recent">↓ Recent</option>
                  <option value="name">↓ Name</option>
                </select>
                <button onClick={()=>{setShowAudienceAI(p=>!p);if(!audienceAI&&!audienceAILoad)doAudienceAI();}}
                  style={{padding:"8px 14px",borderRadius:10,
                    border:"1px solid "+(showAudienceAI?"#7c3aed":"rgba(124,58,237,0.3)"),
                    background:showAudienceAI?"linear-gradient(135deg,#7c3aed,#6d28d9)":"rgba(124,58,237,0.08)",
                    color:showAudienceAI?"#fff":"#7c3aed",
                    fontSize:11,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",gap:5,transition:"all .2s"}}>
                  🧠 AI Analyze
                </button>
                <button onClick={()=>setShowExportDlg(true)}
                  style={{padding:"8px 14px",borderRadius:10,border:"1px solid var(--accent)",background:"var(--accentbg)",color:"var(--accent)",fontSize:11,cursor:"pointer",fontWeight:700,display:"flex",alignItems:"center",gap:5}}>
                  📥 Export ▼
                </button>
              </div>

              {/* ══ AI AUDIENCE QUALITY ANALYZER ══ */}
              {showAudienceAI&&(
                <div style={{margin:"10px 14px 0",borderRadius:16,border:"1.5px solid rgba(124,58,237,0.3)",overflow:"hidden",background:"rgba(124,58,237,0.04)"}}>
                  {/* Header */}
                  <div style={{padding:"12px 16px",borderBottom:"1px solid rgba(124,58,237,0.15)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"linear-gradient(135deg,rgba(124,58,237,0.10),rgba(109,40,217,0.05))"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:36,height:36,borderRadius:10,background:"linear-gradient(135deg,#7c3aed,#6d28d9)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0,boxShadow:"0 4px 12px rgba(124,58,237,0.35)"}}>🎯</div>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>AI Audience Quality Analyzer</div>
                        <div style={{fontSize:10,color:"var(--txt2)"}}>Analyzing {filtered.length} leads{cRange!=="all"?" ("+{today:"Today",yesterday:"Yesterday","7d":"7 Days","30d":"30 Days",month:"This Month",lastmonth:"Last Month",custom:"Custom Range",all:""}[cRange]+")":""} → finds targeting problems</div>
                      </div>
                    </div>
                    <button onClick={()=>{doAudienceAI();}} disabled={audienceAILoad}
                      style={{padding:"7px 14px",borderRadius:8,border:"none",cursor:audienceAILoad?"not-allowed":"pointer",
                        background:audienceAILoad?"var(--surface2)":"linear-gradient(135deg,#7c3aed,#6d28d9)",
                        color:audienceAILoad?"var(--txt3)":"#fff",fontSize:11,fontWeight:700,
                        display:"flex",alignItems:"center",gap:6}}>
                      {audienceAILoad?<><Spin sz={11} c="var(--txt3)"/>Analyzing…</>:<>🔄 Re-analyze</>}
                    </button>
                  </div>

                  <div style={{padding:"14px 16px"}}>
                    {audienceAILoad&&<div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"var(--txt3)",padding:"8px 0"}}><Spin sz={13}/>Analyzing {conts.length} leads, intent signals, industries…</div>}
                    {audienceAI&&(
                      <div style={{display:"flex",flexDirection:"column",gap:12}}>

                        {/* Quality Score */}
                        <div style={{display:"flex",gap:14,alignItems:"center",padding:"12px 14px",borderRadius:12,
                          background:audienceAI.quality_score>=70?"rgba(74,170,39,0.07)":audienceAI.quality_score>=40?"rgba(251,191,36,0.07)":"rgba(239,68,68,0.07)",
                          border:"1.5px solid "+(audienceAI.quality_score>=70?"rgba(74,170,39,0.25)":audienceAI.quality_score>=40?"rgba(251,191,36,0.25)":"rgba(239,68,68,0.25)")}}>
                          {/* Score circle */}
                          <div style={{width:64,height:64,borderRadius:"50%",flexShrink:0,position:"relative",display:"flex",alignItems:"center",justifyContent:"center",
                            background:`conic-gradient(${audienceAI.quality_score>=70?"#4AAA27":audienceAI.quality_score>=40?"#fbbf24":"#ef4444"} ${audienceAI.quality_score*3.6}deg, rgba(255,255,255,0.08) 0deg)`}}>
                            <div style={{width:52,height:52,borderRadius:"50%",background:"var(--surface2)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                              <span style={{fontSize:18,fontWeight:900,color:audienceAI.quality_score>=70?"#4AAA27":audienceAI.quality_score>=40?"#fbbf24":"#ef4444",lineHeight:1}}>{audienceAI.quality_score}</span>
                              <span style={{fontSize:7,color:"var(--txt3)",fontWeight:600}}>/ 100</span>
                            </div>
                          </div>
                          <div style={{flex:1}}>
                            <div style={{fontSize:15,fontWeight:800,color:"var(--txt)",marginBottom:4}}>{audienceAI.verdict}</div>
                            {audienceAI.audience_profile&&<div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{audienceAI.audience_profile}</div>}
                          </div>
                        </div>

                        {/* 3-column breakdown row */}
                        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:10}}>
                          {/* Intent */}
                          {audienceAI.intent_analysis&&(
                            <div style={{padding:"10px 12px",borderRadius:10,background:"var(--surface2)",border:"1px solid var(--border)"}}>
                              <div style={{fontSize:9,fontWeight:700,color:"#7c3aed",letterSpacing:.8,textTransform:"uppercase",marginBottom:5}}>🎯 Intent Level</div>
                              <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{audienceAI.intent_analysis}</div>
                            </div>
                          )}
                          {/* Best segment */}
                          {audienceAI.best_segment&&(
                            <div style={{padding:"10px 12px",borderRadius:10,background:"rgba(74,170,39,0.06)",border:"1px solid rgba(74,170,39,0.18)"}}>
                              <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:5}}>⭐ Focus Here</div>
                              <div style={{fontSize:11,color:"var(--txt)",lineHeight:1.5,fontWeight:600}}>{audienceAI.best_segment}</div>
                            </div>
                          )}
                        </div>

                        {/* Main Problems */}
                        {audienceAI.main_problems?.length>0&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(239,68,68,0.06)",border:"1px solid rgba(239,68,68,0.18)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"#ef4444",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>🚨 Quality Problems Detected</div>
                            {audienceAI.main_problems.map((p,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<audienceAI.main_problems.length-1?6:0,alignItems:"flex-start"}}>
                                <span style={{fontSize:12,fontWeight:800,color:"#ef4444",flexShrink:0,marginTop:1}}>✕</span>
                                <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{p}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Wrong audience signals */}
                        {audienceAI.wrong_audience_signals?.length>0&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(251,191,36,0.06)",border:"1px solid rgba(251,191,36,0.20)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"#f59e0b",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>⚠️ Wrong Audience Signals</div>
                            {audienceAI.wrong_audience_signals.map((s,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<audienceAI.wrong_audience_signals.length-1?5:0,alignItems:"flex-start"}}>
                                <span style={{fontSize:11,color:"#f59e0b",flexShrink:0}}>⚠</span>
                                <span style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{s}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Fix Targeting */}
                        {audienceAI.fix_targeting?.length>0&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(74,170,39,0.06)",border:"1px solid rgba(74,170,39,0.18)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>🔧 How to Fix Your Targeting</div>
                            {audienceAI.fix_targeting.map((f,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<audienceAI.fix_targeting.length-1?6:0,alignItems:"flex-start"}}>
                                <span style={{fontSize:11,fontWeight:800,color:"var(--accent)",flexShrink:0}}>{i+1}.</span>
                                <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{f}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Quick Action */}
                        {audienceAI.quick_action&&(
                          <div style={{padding:"10px 14px",borderRadius:10,background:"rgba(124,58,237,0.07)",border:"1px solid rgba(124,58,237,0.20)",display:"flex",gap:10,alignItems:"flex-start"}}>
                            <span style={{fontSize:18,flexShrink:0}}>⚡</span>
                            <div>
                              <div style={{fontSize:9,fontWeight:700,color:"#7c3aed",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>Do This Now</div>
                              <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.5,fontWeight:600}}>{audienceAI.quick_action}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div style={{flex:1,overflowY:"auto",padding:"10px 14px 80px 14px"}}>
                {/* Bulk action bar */}
                <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8,flexWrap:"wrap"}}>
                  <button onClick={()=>{setBulkMode(v=>!v);setSelectedPhones(new Set());}}
                    style={{padding:"6px 13px",borderRadius:8,border:"1px solid var(--border)",background:bulkMode?"var(--accentbg)":"var(--surface2)",color:bulkMode?"var(--accent)":"var(--txt2)",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                    {bulkMode?"✕ Cancel Select":"☑ Select"}
                  </button>
                  {bulkMode&&selectedPhones.size>0&&(
                    <>
                      <button onClick={()=>{const a=new Set(filtered.map(c=>c.phone));setSelectedPhones(a);}}
                        style={{padding:"6px 13px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                        Select All ({filtered.length})
                      </button>
                      <span style={{fontSize:12,fontWeight:700,color:"var(--accent)"}}>{selectedPhones.size} selected</span>
                      <select value={bulkAction} onChange={e=>setBulkAction(e.target.value)}
                        style={{padding:"6px 10px",borderRadius:8,border:"1.5px solid var(--border2)",background:"var(--surface2)",color:"var(--txt)",fontSize:11,cursor:"pointer",fontWeight:600}}>
                        <option value="">Choose action…</option>
                        <option value="delete">🗑 Delete contacts</option>
                        <option value="tag">🏷 Tag as Cold</option>
                        <option value="tag_warm">🌡 Tag as Warm</option>
                        <option value="tag_hot">🔥 Tag as Hot</option>
                        <option value="tag_acquired">✅ Tag as Acquired</option>
                        <option value="tag_disqualified">✕ Tag as Disqualified</option>
                      </select>
                      <button onClick={async()=>{
                        const phones=[...selectedPhones];
                        let action=bulkAction,tag=undefined;
                        if(bulkAction.startsWith("tag_")){action="tag";tag=bulkAction.replace("tag_","");}
                        if(bulkAction==="tag"){action="tag";tag="cold";}
                        if(action==="delete"&&!window.confirm("Delete "+phones.length+" contacts? Cannot be undone."))return;
                        try{
                          await fetch(API+"/contacts/bulk",{method:"POST",headers:H(),body:JSON.stringify({action,phones,tag})});
                          notify(phones.length+" contacts "+(action==="delete"?"deleted":"tagged as "+(tag||"cold")));
                          setSelectedPhones(new Set());setBulkMode(false);setBulkAction("");
                          const r=await fetch(API+"/contacts",{headers:H()});const d=await r.json().catch(()=>({}));
                          const arr2=Array.isArray(d)?d:Array.isArray(d?.contacts)?d.contacts:null;
                          if(arr2&&arr2.length>0)setConts(arr2);
                        }catch(e){notify("Failed: "+e.message,"error");}
                      }} disabled={!bulkAction}
                        style={{padding:"6px 14px",borderRadius:8,border:"none",background:bulkAction?"linear-gradient(135deg,var(--accent),var(--accent2))":"var(--surface3)",color:bulkAction?"#000":"var(--txt3)",fontSize:11,fontWeight:700,cursor:bulkAction?"pointer":"not-allowed"}}>
                        Apply
                      </button>
                    </>
                  )}
                  {bulkMode&&selectedPhones.size===0&&<span style={{fontSize:11,color:"var(--txt3)"}}>Click contacts to select</span>}
                </div>
                <div style={{...card,overflow:"hidden"}}>
                  {/* Header row — hidden on mobile */}
                  <div className="contacts-table-header" style={{display:"grid",gridTemplateColumns:"32px 1.8fr 1.2fr 80px 48px 72px 52px",padding:"10px 14px",background:"var(--surface2)",borderBottom:"1px solid var(--border)",alignItems:"center"}}>
                    {["","Contact","Phone","Industry","Score","Tag","When"].map(h=>(
                      <span key={h} style={{fontSize:8,fontWeight:700,color:"var(--txt2)",letterSpacing:.7,textTransform:"uppercase",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{h}</span>
                    ))}
                  </div>
                  {ld?<div style={{padding:36,textAlign:"center"}}><Spin/></div>
                  :filtered.length===0?<div style={{padding:36,textAlign:"center",color:"var(--txt3)",fontSize:12}}>No contacts</div>
                  :[...filtered].sort((a,b)=>{
                      if(cSort==="score")  return (b.lead_score||0)-(a.lead_score||0);
                      if(cSort==="recent") return new Date(b.last_time||0)-new Date(a.last_time||0);
                      if(cSort==="name")   return (a.name||"").localeCompare(b.name||"");
                      return 0;
                    }).map((c,i)=>{
                    const tg=c.tag||"cold"; const col=aColor(c.phone);
                    return(
                      <div key={c.phone} className="hov-row fadeUp contacts-row"
                        onClick={()=>{ if(bulkMode){setSelectedPhones(p=>{const n=new Set(p);n.has(c.phone)?n.delete(c.phone):n.add(c.phone);return n;});}else{openChat(c);setPage("inbox");}}}
                        style={{display:"grid",gridTemplateColumns:"32px 1.8fr 1.2fr 80px 48px 72px 52px",padding:"10px 14px",borderTop:i===0?"none":"1px solid var(--border)",cursor:"pointer",transition:"background .1s",alignItems:"center",animationDelay:i*.016+"s",background:selectedPhones.has(c.phone)?"var(--accentbg)":"transparent"}}>
                        {/* Checkbox */}
                        <div onClick={e=>{e.stopPropagation();setSelectedPhones(p=>{const n=new Set(p);n.has(c.phone)?n.delete(c.phone):n.add(c.phone);return n;})}}
                          style={{width:18,height:18,borderRadius:5,border:"2px solid "+(selectedPhones.has(c.phone)?"var(--accent)":"var(--border2)"),background:selectedPhones.has(c.phone)?"var(--accent)":"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:"#000",cursor:"pointer",flexShrink:0,transition:"all .15s"}}>
                          {selectedPhones.has(c.phone)&&"✓"}
                        </div>
                        <div style={{display:"flex",alignItems:"center",gap:8,minWidth:0,overflow:"hidden"}}>
                          <div style={{width:30,height:30,borderRadius:9,background:col+"18",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:700,fontSize:9,color:col,flexShrink:0}}>{initials(c.name||c.phone)}</div>
                          <div style={{minWidth:0}}>
                            <div style={{fontSize:12,fontWeight:600,color:"var(--txt)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{(c.name&&c.name!=="undefined")?c.name:"Unknown"}</div>
                            <div className="contacts-row-phone" style={{fontSize:10,color:"var(--txt3)",fontFamily:"monospace",whiteSpace:"nowrap"}}>{c.phone}</div>
                          </div>
                        </div>
                        <span style={{fontSize:10,color:"var(--txt2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",minWidth:0}}>{c.phone}</span>
                        <span style={{fontSize:9,color:"var(--txt2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",minWidth:0}}>
                          {(()=>{const t=(c.last_message||"").toLowerCase();if(/pharma|pcd|medicine|drug/.test(t))return"💊 Pharma";if(/real estate|property|plot/.test(t))return"🏠 Real Estate";if(/immigrat|visa/.test(t))return"✈️ Immigr.";if(/automobile|car|bike/.test(t))return"🚗 Auto";if(/school|college|educat/.test(t))return"🎓 Edu";return<span style={{color:"var(--txt3)"}}>—</span>;})()}
                        </span>
                        <span style={{alignSelf:"center"}}><ScorePill score={c.lead_score||0}/></span>
                        <span style={{overflow:"hidden"}}><span style={{display:"inline-block",fontSize:7,fontWeight:700,padding:"2px 4px",borderRadius:4,letterSpacing:.3,textTransform:"uppercase",background:TAG[tg]?.bg,color:TAG[tg]?.text,border:"1px solid "+TAG[tg]?.border,maxWidth:"100%",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{TAG[tg]?.label}</span></span>
                        <span style={{fontSize:9,color:"var(--txt3)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{relTime(c.last_time)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ═════ AI AGENT PAGE ═════ */}
          {page==="ai_agent"&&(
            <div className="page-scroll" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{maxWidth:720,margin:"0 auto",padding:"24px 20px",display:"flex",flexDirection:"column",gap:0}}>

                {/* ── MASTER HEADER ── */}
                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:24}}>
                  <div>
                    <div style={{fontSize:22,fontWeight:900,color:"var(--txt)",marginBottom:4}}>⚙️ AI Control Room</div>
                    <div style={{fontSize:12,color:"var(--txt2)"}}>Master settings for all AI features — agent, qualifier, and analytics</div>
                  </div>
                  {(aiKeySet||qSynced)&&(
                    <span style={{fontSize:10,fontWeight:700,padding:"4px 10px",borderRadius:7,background:"var(--greenbg)",color:"var(--green)",border:"1px solid var(--green)",letterSpacing:.4,flexShrink:0,marginTop:4}}>
                      ✓ Synced
                    </span>
                  )}
                </div>

                {/* ══════════════════════════════════════
                    SECTION 1 — AI AGENT
                ══════════════════════════════════════ */}
                <div style={{borderRadius:16,border:"1px solid var(--border)",overflow:"hidden",marginBottom:16}}>
                  <div style={{padding:"14px 18px",background:"var(--surface2)",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:18}}>🤖</span>
                    <div>
                      <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>AI Sales Agent</div>
                      <div style={{fontSize:11,color:"var(--txt2)"}}>Chatbot instructions, API key, and media auto-send triggers</div>
                    </div>
                  </div>
                  <div style={{padding:"18px",display:"flex",flexDirection:"column",gap:16,background:"var(--glass)"}}>
                {/* API Key */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase"}}>🔑 OpenAI API Key</div>
                    {aiKeySet&&!aiKey&&(
                      <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:6,background:"var(--greenbg)",color:"var(--green)",border:"1px solid var(--green)",letterSpacing:.4}}>
                        ✓ Saved · {aiKeyMasked||"sk-...****"}
                      </span>
                    )}
                  </div>
                  <input type="password" value={aiKey} onChange={e=>setAiKey(e.target.value)}
                    placeholder={aiKeySet?"Type new key to replace...":"sk-proj-..."} className="focus-in"
                    style={{width:"100%",padding:"10px 14px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:13,fontFamily:"monospace",outline:"none",marginBottom:8}}/>
                  <div style={{fontSize:10,color:"var(--txt3)"}}>
                    {aiKeySet
                      ? "Key is saved on the server and synced across all your devices. Leave empty to keep current key, or type a new one to replace it."
                      : "Saved securely on the worker — synced across all your devices."}
                  </div>
                </div>
                {/* Training Instructions */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:10}}>📋 AI Training Instructions</div>
                  <textarea value={aiInst} onChange={e=>setAiInst(e.target.value)}
                    rows={10} placeholder={"You are a professional sales agent for HandsOff. Always reply in Hinglish. Ask about industry first, then budget, then schedule a demo."}
                    style={{width:"100%",padding:"10px 14px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",minHeight:180}}/>
                  <div style={{fontSize:10,color:"var(--txt3)",marginTop:6}}>{aiInst.length} characters · This replaces the AI system prompt</div>
                </div>
                {/* Media Triggers */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                    <div>
                      <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase"}}>🖼️ Media Trigger Keywords</div>
                      <div style={{fontSize:10,color:"var(--txt3)",marginTop:2}}>When lead says keyword → AI auto-sends your image/PDF</div>
                    </div>
                    <button onClick={()=>setAiMedia(p=>[...p,{keywords:"",url:"",type:"image",caption:""}])}
                      style={{padding:"5px 12px",borderRadius:7,background:"var(--accentbg)",border:"1px solid var(--accent)33",color:"var(--accent)",fontSize:11,fontWeight:700,cursor:"pointer"}}>+ Add Trigger</button>
                  </div>

                  {/* URL format guide */}
                  <div style={{padding:"8px 12px",background:"rgba(251,146,60,0.08)",border:"1px solid rgba(251,146,60,0.25)",borderRadius:8,marginBottom:10,fontSize:10,color:"#f97316",lineHeight:1.6}}>
                    <strong>⚠️ URL must be a DIRECT file link</strong> — not a webpage!<br/>
                    ✅ <code style={{fontFamily:"monospace",background:"rgba(251,146,60,0.1)",padding:"1px 4px",borderRadius:3}}>https://r2.dev/image.jpg</code> · Google Drive (direct download) · AWS S3<br/>
                    ❌ <code style={{fontFamily:"monospace",background:"rgba(251,146,60,0.1)",padding:"1px 4px",borderRadius:3}}>freepik.com</code> · Google Images · any normal webpage URL
                  </div>

                  {aiMedia.length===0&&<div style={{fontSize:12,color:"var(--txt3)",textAlign:"center",padding:16,background:"var(--surface)",borderRadius:8}}>No triggers yet. Click + Add Trigger to start.</div>}
                  {aiMedia.map((m,i)=>{
                    const urlLow = (m.url||"").toLowerCase();
                    const isDirectUrl = /\.(jpg|jpeg|png|gif|webp|mp4|pdf|docx|xlsx)(\?|$)/.test(urlLow);
                    const hasUrl = m.url.length > 0;
                    const urlStatus = !hasUrl ? null : isDirectUrl ? "ok" : "warn";
                    // Parse keywords to show as tags
                    const kwList = (m.keywords||"").split(",").map(k=>k.trim()).filter(Boolean);
                    return(
                    <div key={i} style={{background:"var(--surface2)",borderRadius:11,padding:"12px",marginBottom:8,border:"1px solid var(--border)",display:"flex",flexDirection:"column",gap:8}}>
                      {/* Row 1: keywords + type + delete */}
                      <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
                        <div style={{flex:2}}>
                          <div style={{fontSize:9,color:"var(--txt3)",marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:.6}}>🔑 Keywords (comma separated)</div>
                          <input value={m.keywords} onChange={e=>setAiMedia(p=>p.map((x,j)=>j===i?{...x,keywords:e.target.value}:x))}
                            placeholder="facebook, meta ads, fb ads"
                            style={{width:"100%",padding:"8px 10px",borderRadius:8,border:"1.5px solid var(--border)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                          {kwList.length>0&&(
                            <div style={{display:"flex",gap:4,flexWrap:"wrap",marginTop:5}}>
                              {kwList.map((kw,ki)=>(
                                <span key={ki} style={{fontSize:9,padding:"2px 7px",borderRadius:10,background:"var(--accentbg)",color:"var(--accent)",border:"1px solid var(--accent)33",fontWeight:600}}>{kw}</span>
                              ))}
                            </div>
                          )}
                        </div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:9,color:"var(--txt3)",marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:.6}}>Type</div>
                          <select value={m.type} onChange={e=>setAiMedia(p=>p.map((x,j)=>j===i?{...x,type:e.target.value}:x))}
                            style={{width:"100%",padding:"8px 10px",borderRadius:8,border:"1.5px solid var(--border)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none",cursor:"pointer"}}>
                            <option value="image">🖼️ Image</option>
                            <option value="document">📄 PDF/Doc</option>
                          </select>
                        </div>
                        <button onClick={()=>setAiMedia(p=>p.filter((_,j)=>j!==i))}
                          style={{width:34,height:34,borderRadius:8,border:"none",background:"var(--redbg)",color:"var(--red)",cursor:"pointer",flexShrink:0,fontSize:16,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
                      </div>

                      {/* Row 2: URL with validation */}
                      <div>
                        <div style={{fontSize:9,color:"var(--txt3)",marginBottom:4,fontWeight:700,textTransform:"uppercase",letterSpacing:.6,display:"flex",alignItems:"center",gap:4}}>
                          🔗 Direct File URL
                          {urlStatus==="ok"&&<span style={{color:"var(--green)",fontSize:9,fontWeight:700}}>✓ Looks valid</span>}
                          {urlStatus==="warn"&&<span style={{color:"#f97316",fontSize:9,fontWeight:700}}>⚠ May not be a direct file</span>}
                        </div>
                        <input value={m.url} onChange={e=>setAiMedia(p=>p.map((x,j)=>j===i?{...x,url:e.target.value}:x))}
                          placeholder="https://your-cdn.com/image.jpg  or  .pdf"
                          style={{width:"100%",padding:"8px 10px",borderRadius:8,
                            border:"1.5px solid "+(urlStatus==="ok"?"var(--green)":urlStatus==="warn"?"#f97316":"var(--border)"),
                            background:"var(--surface)",color:"var(--txt)",fontSize:11,outline:"none",fontFamily:"monospace"}}/>
                        {urlStatus==="warn"&&(
                          <div style={{fontSize:10,color:"#f97316",marginTop:4,lineHeight:1.5}}>
                            This URL doesn't look like a direct file. WhatsApp needs a URL ending in <code>.jpg .png .pdf</code> etc.<br/>
                            💡 Use Google Drive: File → Share → "Anyone with link" → Copy <code>/uc?export=download</code> link
                          </div>
                        )}
                      </div>

                      {/* Row 3: caption */}
                      <input value={m.caption} onChange={e=>setAiMedia(p=>p.map((x,j)=>j===i?{...x,caption:e.target.value}:x))}
                        placeholder="Caption: e.g. 📢 Here's our Meta Ads brochure!"
                        style={{width:"100%",padding:"8px 10px",borderRadius:8,border:"1.5px solid var(--border)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}/>

                      {/* Status chip */}
                      <div style={{display:"flex",alignItems:"center",gap:6,flexWrap:"wrap"}}>
                        <span style={{fontSize:9,padding:"2px 8px",borderRadius:6,background:m.url&&m.keywords?"var(--greenbg)":"var(--surface)",color:m.url&&m.keywords?"var(--green)":"var(--txt3)",border:"1px solid "+(m.url&&m.keywords?"var(--green)33":"var(--border)"),fontWeight:700,letterSpacing:.3}}>
                          {m.url&&m.keywords?"✓ Ready":"⚪ Incomplete"}
                        </span>
                        <span style={{fontSize:10,color:"var(--txt3)"}}>
                          {kwList.length>0?`When lead says: "${kwList.join('" or "')}"`:""} {m.url?`→ sends ${m.type}`:""}
                        </span>
                      </div>
                    </div>
                  );})}

                  {/* How to get a direct URL guide */}
                  <div style={{marginTop:8,padding:"10px 12px",background:"var(--surface)",borderRadius:8,border:"1px solid var(--border)"}}>
                    <div style={{fontSize:10,fontWeight:700,color:"var(--txt2)",marginBottom:6}}>📎 How to get a direct file URL:</div>
                    {[
                      {icon:"🟦",name:"Google Drive",steps:"Upload file → Share → Anyone with link → Change URL: /file/d/ID/view → /uc?id=ID&export=download"},
                      {icon:"☁️",name:"Cloudflare R2",steps:"Upload → make Public → copy direct URL (ends in .jpg/.pdf)"},
                      {icon:"📦",name:"AWS S3",steps:"Upload → make Object Public → copy Object URL"},
                      {icon:"🔗",name:"Any CDN",steps:"Any URL ending in .jpg .jpeg .png .gif .webp .pdf .mp4"},
                    ].map(g=>(
                      <div key={g.name} style={{display:"flex",gap:6,marginBottom:4,fontSize:10,color:"var(--txt2)",lineHeight:1.5}}>
                        <span style={{flexShrink:0}}>{g.icon}</span>
                        <span><strong style={{color:"var(--txt)"}}>{g.name}:</strong> {g.steps}</span>
                      </div>
                    ))}
                  </div>
                </div>
                    {/* Save Agent button */}
                    <button onClick={async()=>{
                      localStorage.setItem("t172_ai_key", aiKey);
                      localStorage.setItem("t172_ai_inst", aiInst);
                      localStorage.setItem("t172_ai_media", JSON.stringify(aiMedia));
                      localStorage.setItem("t172_ai_analytics_inst", aiAnalyticsInst);
                      try {
                        const payload = {instructions: aiInst, media_triggers: aiMedia};
                        if (aiKey && aiKey.startsWith("sk-") && !aiKey.includes("...")) { payload.openai_key = aiKey; }
                        await fetch(`${API}/ai-settings`, {method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},body: JSON.stringify(payload)});
                        if (payload.openai_key) { setAiKey(""); setAiKeySet(true); setAiKeyMasked("sk-..."+payload.openai_key.slice(-4)); }
                      } catch(e) { console.warn("Could not sync:", e.message); }
                      setAiSaved(true); setTimeout(()=>setAiSaved(false),2500);
                      notify("🤖 AI Agent settings saved & synced!");
                    }} style={{padding:"11px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                      {aiSaved?"✅ Saved & Synced!":"💾 Save Agent Settings"}
                    </button>
                  </div>
                </div>

                {/* ══════════════════════════════════════
                    SECTION 2 — AI QUALIFIER
                ══════════════════════════════════════ */}
                <div style={{borderRadius:16,border:"1px solid var(--border)",overflow:"hidden",marginBottom:16}}>
                  <div style={{padding:"14px 18px",background:"var(--surface2)",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",gap:10}}>
                    <span style={{fontSize:18}}>🎯</span>
                    <div>
                      <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>AI Lead Qualifier</div>
                      <div style={{fontSize:11,color:"var(--txt2)"}}>Industry, score thresholds, and custom scoring prompt</div>
                    </div>
                  </div>
                  <div style={{padding:"18px",display:"flex",flexDirection:"column",gap:16,background:"var(--glass)"}}>

                {/* Industry selector */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>🏢 Business Industry</div>
                  <div className="laptop-3col" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                    {[
                      ["general","🌐 General"],["pharma","💊 Pharma / PCD"],["realestate","🏠 Real Estate"],
                      ["digital","📱 Digital Marketing"],["franchise","🤝 Franchise"],["education","🎓 Education"],
                    ].map(([v,l])=>(
                      <button key={v} onClick={()=>setQIndustry(v)}
                        style={{padding:"9px 6px",borderRadius:9,border:"1.5px solid",textAlign:"center",cursor:"pointer",transition:"all .15s",fontSize:11,fontWeight:600,
                          borderColor:qIndustry===v?"var(--accent)":"var(--border)",
                          background:qIndustry===v?"var(--accentbg)":"var(--surface)",
                          color:qIndustry===v?"var(--accent)":"var(--txt2)"}}>
                        {l}
                      </button>
                    ))}
                  </div>
                  <div style={{fontSize:10,color:"var(--txt3)",marginTop:8}}>
                    Used as context in the AI prompt when no custom prompt is set.
                  </div>
                </div>

                {/* Score thresholds */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:14}}>📊 Score Thresholds</div>
                  <div style={{display:"flex",flexDirection:"column",gap:16}}>
                    {/* Warm threshold */}
                    <div>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                        <span style={{fontSize:12,fontWeight:600,color:"var(--txt)"}}>🌡️ Warm starts at</span>
                        <span style={{fontSize:13,fontWeight:800,color:"var(--accent2)"}}>{qWarmT}</span>
                      </div>
                      <input type="range" min={10} max={50} value={qWarmT}
                        onChange={e=>{const v=parseInt(e.target.value);setQWarmT(v);if(v>=qHotT)setQHotT(v+10);}}
                        style={{width:"100%",accentColor:"var(--accent2)"}}/>
                      <div style={{display:"flex",justifyContent:"space-between",fontSize:9,color:"var(--txt3)",marginTop:3}}>
                        <span>Cold: 0–{qWarmT-1}</span><span>Warm: {qWarmT}–{qHotT-1}</span>
                      </div>
                    </div>
                    {/* Hot threshold */}
                    <div>
                      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                        <span style={{fontSize:12,fontWeight:600,color:"var(--txt)"}}>🔥 Hot starts at</span>
                        <span style={{fontSize:13,fontWeight:800,color:"#ef4444"}}>{qHotT}</span>
                      </div>
                      <input type="range" min={40} max={95} value={qHotT}
                        onChange={e=>{const v=parseInt(e.target.value);setQHotT(v);if(v<=qWarmT)setQWarmT(v-10);}}
                        style={{width:"100%",accentColor:"#ef4444"}}/>
                      <div style={{display:"flex",justifyContent:"space-between",fontSize:9,color:"var(--txt3)",marginTop:3}}>
                        <span>Hot: {qHotT}–100</span>
                      </div>
                    </div>
                    {/* Visual bar */}
                    <div style={{height:10,borderRadius:10,overflow:"hidden",display:"flex",gap:2}}>
                      <div style={{flex:qWarmT,background:"#3b82f6",borderRadius:"10px 0 0 10px"}}/>
                      <div style={{flex:qHotT-qWarmT,background:"var(--accent2)"}}/>
                      <div style={{flex:100-qHotT,background:"#ef4444",borderRadius:"0 10px 10px 0"}}/>
                    </div>
                    <div style={{display:"flex",gap:12,fontSize:10}}>
                      <span style={{color:"#3b82f6",fontWeight:700}}>❄️ Cold 0–{qWarmT-1}</span>
                      <span style={{color:"var(--accent2)",fontWeight:700}}>🌡️ Warm {qWarmT}–{qHotT-1}</span>
                      <span style={{color:"#ef4444",fontWeight:700}}>🔥 Hot {qHotT}–100</span>
                    </div>
                  </div>
                </div>

                {/* Custom prompt */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase"}}>🧠 Custom Scoring Prompt</div>
                    {qPrompt&&<button onClick={()=>setQPrompt("")} style={{fontSize:10,background:"none",border:"none",color:"var(--txt3)",cursor:"pointer"}}>× Use default</button>}
                  </div>
                  <textarea value={qPrompt} onChange={e=>setQPrompt(e.target.value)} rows={8}
                    placeholder={"Leave empty to use the built-in prompt based on your industry above.\n\nOr write a custom prompt, e.g.:\n\nYou are a lead scoring AI for pharma franchise sales.\nScore HOT if: budget >20k, location given, meeting confirmed.\nScore WARM if: asking questions, showing interest.\nScore COLD if: no engagement or just checking.\n\nReturn JSON: {\"score\": 0-100, \"status\": \"cold|warm|hot\", \"reason\": \"short text\"}"}
                    style={{width:"100%",padding:"11px 14px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",minHeight:160,fontFamily:"inherit"}}/>
                  <div style={{fontSize:10,color:"var(--txt3)",marginTop:6}}>
                    {qPrompt?qPrompt.length+" characters · Custom prompt active":"Using built-in prompt · Customise above to override"}
                  </div>
                </div>

                {/* Live test */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"18px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:10}}>⚡ Test on Current Lead</div>
                  {sel ? (
                    <div style={{display:"flex",flexDirection:"column",gap:10}}>
                      <div style={{fontSize:12,color:"var(--txt2)"}}>
                        Selected: <strong style={{color:"var(--txt)"}}>{sel.name||sel.phone}</strong> · Current: <strong style={{color:"var(--txt)"}}>{(sel.tag||"cold").toUpperCase()}</strong> · Score: <strong style={{color:"var(--txt)"}}>{sel.lead_score||0}</strong>
                      </div>
                      <button onClick={()=>doQualify(sel.phone)} disabled={qualifying}
                        style={{padding:"11px",borderRadius:10,background:qualifying?"var(--surface)":"linear-gradient(135deg,var(--accent),var(--accent2))",
                          border:"none",color:qualifying?"var(--txt3)":"#fff",fontSize:13,fontWeight:700,cursor:qualifying?"not-allowed":"pointer",
                          display:"flex",alignItems:"center",justifyContent:"center",gap:8,transition:"all .2s"}}>
                        {qualifying?<><Spin sz={13}/> Qualifying…</>:<>🎯 Qualify {sel.name||sel.phone} Now</>}
                      </button>
                      {qResult&&(
                        <div style={{padding:"12px 14px",borderRadius:10,border:"1px solid var(--accent)44",background:"var(--accentbg)",display:"flex",flexDirection:"column",gap:6}}>
                          <div style={{display:"flex",alignItems:"center",gap:10}}>
                            <span style={{fontSize:22,fontWeight:900,color:qResult.status==="hot"?"#ef4444":qResult.status==="warm"?"var(--accent2)":"#3b82f6"}}>{qResult.score}</span>
                            <div>
                              <div style={{fontSize:13,fontWeight:800,color:"var(--txt)",textTransform:"uppercase"}}>{qResult.status==="hot"?"🔥 HOT":qResult.status==="warm"?"🌡️ WARM":"❄️ COLD"}</div>
                              <div style={{fontSize:10,color:"var(--txt3)"}}>{qResult.aiUsed?"🧠 AI scored":"🔤 Keyword fallback"}</div>
                            </div>
                          </div>
                          <div style={{fontSize:11,color:"var(--txt2)",fontStyle:"italic"}}>"{qResult.reason}"</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{fontSize:12,color:"var(--txt3)",padding:"8px 0"}}>
                      Open a chat conversation first, then come here to test qualification.
                    </div>
                  )}
                </div>

                    {/* Save Qualifier button */}
                    <button onClick={async()=>{
                      setQLoading(true);
                      try{
                        const r = await fetch(`${API}/qualifier-settings`,{method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},body:JSON.stringify({prompt:qPrompt,industry:qIndustry,warmThreshold:qWarmT,hotThreshold:qHotT})});
                        const d = await r.json().catch(()=>({}));
                        if(!r.ok) throw new Error(d.error||"HTTP "+r.status);
                        setQSaved(true); setQSynced(true); setTimeout(()=>setQSaved(false),2500);
                        notify("🎯 Qualifier settings saved & synced!");
                      }catch(e){ notify("Save failed — "+e.message,"error"); }
                      finally{ setQLoading(false); }
                    }} style={{padding:"11px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                      {qLoading?<><Spin sz={13} c="#fff"/> Saving…</>:qSaved?"✅ Saved & Synced!":"💾 Save Qualifier Settings"}
                    </button>
                  </div>
                </div>

                {/* ══════════════════════════════════════
                    SECTION 3 — AI CAMPAIGN ANALYTICS
                ══════════════════════════════════════ */}
                <div style={{borderRadius:16,border:"1px solid var(--border)",overflow:"hidden",marginBottom:16}}>
                  <div style={{padding:"14px 18px",background:"var(--surface2)",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:18}}>📊</span>
                      <div>
                        <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>AI Campaign Analytics</div>
                        <div style={{fontSize:11,color:"var(--txt2)"}}>AI reads your full pipeline and tells you what's working and what to fix</div>
                      </div>
                    </div>
                    <button onClick={doAiAnalytics} disabled={aiInsightLoad||!analytics}
                      style={{padding:"8px 16px",background:aiInsightLoad?"var(--surface)":"linear-gradient(135deg,var(--accent),var(--accent2))",
                        border:"none",borderRadius:9,color:aiInsightLoad?"var(--txt3)":"#fff",
                        fontSize:12,fontWeight:700,cursor:aiInsightLoad||!analytics?"not-allowed":"pointer",
                        display:"flex",alignItems:"center",gap:6,flexShrink:0}}>
                      {aiInsightLoad?<><Spin sz={11} c="var(--txt3)"/>Analyzing…</>:<>🧠 Analyze Now</>}
                    </button>
                  </div>
                  <div style={{padding:"18px",background:"var(--glass)",display:"flex",flexDirection:"column",gap:12}}>

                    {/* ── Custom Analytics Instructions ── */}
                    <div style={{background:"var(--surface2)",borderRadius:12,overflow:"hidden",border:"1px solid var(--border)"}}>
                      <div style={{padding:"10px 14px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"var(--surface)"}}>
                        <div style={{display:"flex",alignItems:"center",gap:7}}>
                          <span style={{fontSize:14}}>📋</span>
                          <div>
                            <div style={{fontSize:11,fontWeight:700,color:"var(--txt)"}}>Custom Analytics Instructions</div>
                            <div style={{fontSize:10,color:"var(--txt3)"}}>Tell AI what to focus on when analyzing your pipeline</div>
                          </div>
                        </div>
                        {aiAnalyticsInst&&(
                          <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:6,background:"var(--accentbg)",color:"var(--accent)",border:"1px solid var(--accent)33",letterSpacing:.4}}>✓ Custom Active</span>
                        )}
                      </div>
                      <div style={{padding:"12px 14px"}}>
                        <textarea value={aiAnalyticsInst} onChange={e=>setAiAnalyticsInst(e.target.value)} rows={5}
                          placeholder="Leave blank for default, or customize:&#10;&#10;e.g. Focus on PCD pharma leads from North India.&#10;Highlight leads who mentioned ₹25k+ budget.&#10;Suggest 3 WhatsApp follow-up messages for warm leads." 
                          style={{width:"100%",padding:"10px 12px",borderRadius:8,border:"1.5px solid var(--border)",background:"var(--surface)",color:"var(--txt)",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit",minHeight:108}}/>
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginTop:4}}>
                          <div style={{fontSize:10,color:"var(--txt3)"}}>{aiAnalyticsInst.length} chars · {aiAnalyticsInst?"Custom instructions active":"Using default analysis"}</div>
                          {aiAnalyticsInst&&<button onClick={()=>{setAiAnalyticsInst("");localStorage.removeItem("t172_ai_analytics_inst");}} style={{fontSize:10,color:"var(--txt3)",background:"none",border:"none",cursor:"pointer",padding:0,fontWeight:600}}>× Clear</button>}
                        </div>
                      </div>
                    </div>

                    {/* Quick presets */}
                    <div>
                      <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6}}>Quick Presets</div>
                      <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                        {[
                          {l:"🏙️ City Breakdown",v:"Which cities are our leads from? Which city has best conversion? Suggest city-specific strategies."},
                          {l:"💰 Budget Analysis",v:"Identify leads who mentioned specific budgets. Highlight high-value prospects. Show budget distribution."},
                          {l:"💊 Pharma PCD",     v:"Focus on PCD pharma franchise leads. Who has drug license? Who wants franchise? Suggest next steps."},
                          {l:"🔥 Hot Lead Plan",  v:"Focus only on hot leads. What they have in common? Give specific follow-up message for each hot lead."},
                          {l:"📉 Fix Drop-offs",  v:"Why are leads going cold? Give 3 specific WhatsApp messages to re-engage cold leads this week."},
                        ].map(p=>(
                          <button key={p.l} onClick={()=>setAiAnalyticsInst(p.v)}
                            style={{fontSize:10,padding:"5px 11px",borderRadius:18,border:"1px solid var(--border2)",background:aiAnalyticsInst===p.v?"var(--accentbg)":"var(--surface2)",color:aiAnalyticsInst===p.v?"var(--accent)":"var(--txt2)",cursor:"pointer",fontWeight:600,whiteSpace:"nowrap",transition:"all .15s"}}>
                            {p.l}
                          </button>
                        ))}
                      </div>
                    </div>

                    {!analytics&&(
                      <div style={{fontSize:12,color:"var(--txt3)",padding:"8px 0"}}>
                        Open the <strong style={{color:"var(--txt)"}}>Analytics</strong> page first to load your campaign data, then come back here to analyze.
                      </div>
                    )}
                    {analytics&&!aiInsight&&(
                      <div style={{fontSize:12,color:"var(--txt2)",display:"flex",alignItems:"center",gap:8,padding:"8px",background:"var(--surface2)",borderRadius:9,border:"1px solid var(--border)"}}>
                        <span style={{fontSize:16}}>💡</span>
                        <span>Click <strong>Analyze Now</strong> — AI will read your {conts.length} leads, {conts.filter(c=>c.tag==="hot").length} hot, campaign stats and give you actionable insights.</span>
                      </div>
                    )}
                    {aiInsight?.loading&&(
                      <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"var(--txt3)",padding:"12px 0"}}><Spin sz={13}/>Analyzing your full pipeline with AI…</div>
                    )}
                    {aiInsight&&!aiInsight.loading&&(
                      <div style={{display:"flex",flexDirection:"column",gap:10}}>
                        {/* Summary */}
                        {aiInsight.summary&&(
                          <div style={{padding:"11px 14px",borderRadius:10,background:"var(--accentbg)",border:"1px solid var(--accent)22"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>📊 Campaign Summary</div>
                            <div style={{fontSize:13,fontWeight:600,color:"var(--txt)",lineHeight:1.55}}>{aiInsight.summary}</div>
                          </div>
                        )}
                        {/* Funnel + Lead Quality */}
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                          {aiInsight.funnel&&(
                            <div style={{padding:"10px 12px",borderRadius:10,background:"var(--surface2)",border:"1px solid var(--border)"}}>
                              <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>🎯 Funnel</div>
                              <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{aiInsight.funnel}</div>
                            </div>
                          )}
                          {aiInsight.lead_quality&&(
                            <div style={{padding:"10px 12px",borderRadius:10,background:"var(--surface2)",border:"1px solid var(--border)"}}>
                              <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>👥 Lead Quality</div>
                              <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{aiInsight.lead_quality}</div>
                            </div>
                          )}
                        </div>
                        {/* Main Problem */}
                        {aiInsight.main_problem&&(
                          <div style={{padding:"11px 14px",borderRadius:10,background:"rgba(239,68,68,0.07)",border:"1px solid #ef444433"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"#ef4444",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>🚨 Main Problem</div>
                            <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.5,fontWeight:500}}>{aiInsight.main_problem}</div>
                          </div>
                        )}
                        {/* Suggestions */}
                        {aiInsight.suggestions?.length>0&&(
                          <div style={{padding:"11px 14px",borderRadius:10,background:"rgba(74,170,39,0.06)",border:"1px solid var(--accent)33"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>⚡ Actionable Fixes</div>
                            {aiInsight.suggestions.map((s,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<aiInsight.suggestions.length-1?6:0}}>
                                <span style={{fontSize:11,fontWeight:800,color:"var(--accent)",flexShrink:0,marginTop:1}}>{i+1}.</span>
                                <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{s}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {/* Refresh button */}
                        <button onClick={doAiAnalytics} disabled={aiInsightLoad}
                          style={{padding:"8px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface)",
                            color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer",textAlign:"center"}}>
                          🔄 Re-analyze
                        </button>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ═════ PEOPLE PAGE ═════ */}
          {page==="people"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{maxWidth:760,margin:"0 auto",padding:"24px 20px",display:"flex",flexDirection:"column",gap:20}}>

                {/* Header */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:10}}>
                  <div>
                    <div style={{fontSize:20,fontWeight:800,color:"var(--txt)",marginBottom:4}}>🔥 Hot Lead Alerts</div>
                    <div style={{fontSize:12,color:"var(--txt2)"}}>When a lead goes HOT — instant WhatsApp notification to your sales team · Round-robin rotation</div>
                  </div>
                  <button onClick={()=>setShowAddAlert(v=>!v)}
                    style={{padding:"10px 18px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:6}}>
                    📱 Add WhatsApp Number
                  </button>
                </div>

                {/* How it works banner */}
                <div style={{background:"linear-gradient(135deg,rgba(74,170,39,0.08),rgba(26,173,82,0.04))",border:"1.5px solid rgba(74,170,39,0.2)",borderRadius:16,padding:"16px 18px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>⚡ How It Works</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12}}>
                    {[
                      {icon:"🤖",title:"AI detects HOT lead",desc:"When any lead scores high or triggers hot keywords"},
                      {icon:"🔄",title:"Round-robin assigns",desc:"Next person in rotation gets the lead automatically"},
                      {icon:"📲",title:"Instant WhatsApp alert",desc:"Name, phone, AI score, reason — sent in seconds"},
                      {icon:"⚡",title:"Close faster",desc:"Sales rep gets the lead while it's still hot"},
                    ].map((s,i)=>(
                      <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start"}}>
                        <span style={{fontSize:22,flexShrink:0}}>{s.icon}</span>
                        <div>
                          <div style={{fontSize:12,fontWeight:700,color:"var(--txt)",marginBottom:3}}>{s.title}</div>
                          <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{s.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ⚠️ 24-hour window instruction */}
                <div style={{background:"rgba(251,191,36,0.06)",border:"1.5px solid rgba(251,191,36,0.25)",borderRadius:14,padding:"14px 18px",display:"flex",gap:12,alignItems:"flex-start"}}>
                  <span style={{fontSize:22,flexShrink:0}}>⚠️</span>
                  <div>
                    <div style={{fontSize:12,fontWeight:800,color:"var(--amber)",marginBottom:6}}>One-Time Setup Required — WhatsApp 24hr Window</div>
                    <div style={{fontSize:12,color:"var(--txt2)",lineHeight:1.65}}>
                      Each sales rep must <strong style={{color:"var(--txt)"}}>send one WhatsApp message to your business number first</strong> to unlock the conversation. This is a WhatsApp rule (not our limitation). After that first message, all HOT alerts arrive instantly with no restrictions.
                    </div>
                    <div style={{fontSize:11,color:"var(--amber)",marginTop:8,fontWeight:600}}>
                      Steps: 1. Save business number in rep's phone → 2. Rep sends "Hi" to business WhatsApp → 3. Click Test → ✅ Done
                    </div>
                  </div>
                </div>

                {/* Add Number Form */}
                {showAddAlert&&(
                  <div style={{background:"var(--surface2)",border:"1.5px solid var(--accent)44",borderRadius:16,padding:"20px",animation:"scaleIn .2s cubic-bezier(.22,1,.36,1) both"}}>
                    <div style={{fontSize:12,fontWeight:800,color:"var(--accent)",marginBottom:16,textTransform:"uppercase",letterSpacing:.8}}>📱 Add Sales Team Member</div>
                    <div className="laptop-form-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
                      <div>
                        <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6}}>Name</div>
                        <input placeholder="e.g. Rahul Sharma" value={newAlert.name}
                          onChange={e=>setNewAlert(p=>({...p,name:e.target.value}))}
                          style={{width:"100%",padding:"10px 13px",borderRadius:10,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none"}}/>
                      </div>
                      <div>
                        <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6}}>WhatsApp Number</div>
                        <input placeholder="917658886030 (with country code)" value={newAlert.wa_phone}
                          type="tel" onChange={e=>setNewAlert(p=>({...p,wa_phone:e.target.value}))}
                          style={{width:"100%",padding:"10px 13px",borderRadius:10,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none",fontFamily:"monospace"}}/>
                        <div style={{fontSize:10,color:"var(--txt3)",marginTop:5}}>Include country code. India = 91xxxxxxxxxx</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:10}}>
                      <button onClick={addTeamAlert} disabled={alertSaving}
                        style={{padding:"10px 20px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:7}}>
                        {alertSaving?<><Spin sz={12} c="#fff"/>Adding…</>:<>📱 Add & Enable Alerts</>}
                      </button>
                      <button onClick={()=>setShowAddAlert(false)} style={{padding:"10px 16px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:10,color:"var(--txt2)",fontSize:13,cursor:"pointer"}}>Cancel</button>
                    </div>
                  </div>
                )}

                {/* Team Members List */}
                <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                  <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>📋 Sales Team ({teamAlerts.filter(t=>t.active).length} active)</div>
                    {teamLoad&&<Spin sz={14}/>}
                  </div>

                  {teamAlerts.length===0?(
                    <div style={{padding:"40px 20px",textAlign:"center"}}>
                      <div style={{fontSize:32,marginBottom:12}}>📱</div>
                      <div style={{fontSize:14,fontWeight:700,color:"var(--txt)",marginBottom:8}}>No team members yet</div>
                      <div style={{fontSize:12,color:"var(--txt2)",marginBottom:16}}>Add WhatsApp numbers above. When any lead goes HOT, they'll get an instant notification.</div>
                      <button onClick={()=>setShowAddAlert(true)}
                        style={{padding:"10px 20px",background:"var(--accentbg)",border:"1.5px solid rgba(74,170,39,0.3)",borderRadius:10,color:"var(--accent)",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                        + Add First Number
                      </button>
                    </div>
                  ):(
                    <div>
                      {/* RR indicator */}
                      <div style={{padding:"10px 18px",background:"rgba(74,170,39,0.04)",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontSize:14}}>🔄</span>
                        <span style={{fontSize:11,color:"var(--txt2)"}}>Round-robin active — next lead goes to <strong style={{color:"var(--accent)"}}>{teamAlerts.filter(t=>t.active)[0]?.name||"—"}</strong></span>
                      </div>
                      {teamAlerts.map((m,i)=>(
                        <div key={m.id} style={{
                          padding:"16px 18px",borderTop:i===0?"none":"1px solid var(--border)",
                          display:"flex",alignItems:"center",gap:14,flexWrap:"wrap",
                        }}>
                          {/* Avatar */}
                          <div style={{
                            width:42,height:42,borderRadius:12,flexShrink:0,
                            background:m.active?"linear-gradient(135deg,var(--accent),var(--accent2))":"var(--surface3)",
                            display:"flex",alignItems:"center",justifyContent:"center",
                            fontWeight:800,fontSize:15,color:m.active?"#000":"var(--txt3)",
                          }}>{(m.name[0]||"?").toUpperCase()}</div>

                          {/* Info */}
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
                              <span style={{fontSize:14,fontWeight:700,color:"var(--txt)"}}>{m.name}</span>
                              {m.active?(
                                <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:100,background:"var(--accentbg)",color:"var(--accent)",border:"1px solid rgba(74,170,39,0.2)",letterSpacing:.5}}>ACTIVE</span>
                              ):(
                                <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:100,background:"var(--surface3)",color:"var(--txt3)",letterSpacing:.5}}>PAUSED</span>
                              )}
                            </div>
                            <div style={{fontSize:12,color:"var(--txt2)",marginTop:3,fontFamily:"monospace",display:"flex",alignItems:"center",gap:6}}>
                              📱 +{m.wa_phone.replace(/[^0-9]/g,"")}
                            </div>
                          </div>

                          {/* Actions */}
                          <div style={{display:"flex",gap:8,flexShrink:0,flexWrap:"wrap"}}>
                            {/* Test button */}
                            <button onClick={()=>sendTestAlert(m.wa_phone, m.name)}
                              style={{padding:"7px 13px",borderRadius:9,border:"1px solid rgba(74,170,39,0.3)",background:"var(--accentbg)",color:"var(--accent)",fontSize:11,fontWeight:700,cursor:"pointer",whiteSpace:"nowrap"}}>
                              🧪 Test
                            </button>
                            {/* Toggle active */}
                            <button onClick={()=>toggleTeamAlert(m.id, !m.active)}
                              style={{
                                width:44,height:24,borderRadius:12,border:"none",cursor:"pointer",
                                background:m.active?"var(--accent)":"var(--border2)",
                                position:"relative",transition:"background .2s",flexShrink:0,
                              }}>
                              <div style={{width:18,height:18,borderRadius:"50%",background:"#fff",position:"absolute",top:3,transition:"left .2s",left:m.active?23:3}}/>
                            </button>
                            {/* Delete */}
                            <button onClick={()=>deleteTeamAlert(m.id, m.name)}
                              style={{padding:"7px 11px",borderRadius:9,border:"1px solid rgba(255,107,138,0.2)",background:"var(--redbg)",color:"var(--red)",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                              ✕
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Alert Message Preview */}
                <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                  <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)"}}>
                    <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>📨 Alert Message Preview</div>
                    <div style={{fontSize:11,color:"var(--txt2)",marginTop:3}}>This is exactly what your team receives on WhatsApp when a lead goes HOT</div>
                  </div>
                  <div style={{padding:"18px",display:"flex",justifyContent:"center"}}>
                    <div style={{
                      background:"#dcf8c6",borderRadius:16,padding:"14px 16px",maxWidth:340,
                      boxShadow:"0 2px 8px rgba(0,0,0,0.15)",position:"relative",
                    }}>
                      <div style={{fontSize:13,color:"#000",lineHeight:1.6,fontFamily:"system-ui",whiteSpace:"pre-wrap"}}>
                        {`🔥 *HOT LEAD ALERT* — HandsOff.ai

👤 *Name:* Rahul Gupta
📱 *Phone:* +91 98765 43210
🏆 *Score:* 82/100
💡 *Reason:* Budget confirmed, wants field visit

👉 *Assigned to:* You

_Contact immediately — ready to close!_`}
                      </div>
                      <div style={{fontSize:10,color:"#888",textAlign:"right",marginTop:6}}>Now ✓✓</div>
                      <div style={{position:"absolute",bottom:0,right:-8,width:0,height:0,borderLeft:"10px solid #dcf8c6",borderBottom:"10px solid transparent"}}/>
                    </div>
                  </div>
                </div>

                {/* ══ ANALYTICS ══ */}
                {teamAnalytics&&(
                  <div style={{display:"flex",flexDirection:"column",gap:14}}>

                    {/* Overview stat tiles */}
                    <div className="stat-tiles-4" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10}}>
                      {[
                        {l:"Today",     v:teamAnalytics.totals?.today    ||0, c:"var(--green)"},
                        {l:"This Week", v:teamAnalytics.totals?.week     ||0, c:"var(--blue)"},
                        {l:"This Month",v:teamAnalytics.totals?.month    ||0, c:"var(--amber)"},
                        {l:"All Time",  v:teamAnalytics.totals?.all_time ||0, c:"var(--purple)"},
                      ].map((s,i)=>(
                        <div key={i} style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 14px",textAlign:"center"}}>
                          <div style={{fontSize:28,fontWeight:900,color:s.c,letterSpacing:-1,lineHeight:1}}>{s.v}</div>
                          <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",marginTop:5,letterSpacing:.4,textTransform:"uppercase"}}>{s.l}</div>
                        </div>
                      ))}
                    </div>

                    {/* Per-member breakdown */}
                    {teamAnalytics.byMember?.length>0&&(
                      <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                        <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>👤 Leads Assigned Per Rep</div>
                          <div style={{display:"flex",gap:6}}>
                            {["today","week","month","all"].map(r=>(
                              <button key={r} onClick={()=>setTaRange(r)}
                                style={{padding:"4px 10px",borderRadius:100,fontSize:10,fontWeight:700,cursor:"pointer",border:"none",
                                  background:taRange===r?"var(--accent)":"var(--surface3)",
                                  color:taRange===r?"#000":"var(--txt3)"}}>
                                {r==="all"?"All Time":r==="today"?"Today":r==="week"?"7 Days":"30 Days"}
                              </button>
                            ))}
                          </div>
                        </div>
                        {teamAnalytics.byMember.map((m,i)=>{
                          const val = taRange==="today"?m.today:taRange==="week"?m.week:taRange==="month"?(m.week*4):m.total; // approx month
                          const maxVal = Math.max(...teamAnalytics.byMember.map(x=>taRange==="today"?x.today:taRange==="week"?x.week:taRange==="month"?(x.week*4):x.total),1);
                          const pct = Math.round((val/maxVal)*100);
                          return(
                            <div key={i} style={{padding:"14px 18px",borderTop:i===0?"none":"1px solid var(--border)",display:"flex",alignItems:"center",gap:14}}>
                              <div style={{
                                width:38,height:38,borderRadius:10,flexShrink:0,
                                background:"linear-gradient(135deg,var(--accent),var(--accent2))",
                                display:"flex",alignItems:"center",justifyContent:"center",
                                fontWeight:800,fontSize:15,color:"#000",
                              }}>{(m.assigned_to[0]||"?").toUpperCase()}</div>
                              <div style={{flex:1,minWidth:0}}>
                                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
                                  <span style={{fontSize:13,fontWeight:700,color:"var(--txt)"}}>{m.assigned_to}</span>
                                  <span style={{fontSize:13,fontWeight:900,color:"var(--accent)"}}>{val} leads</span>
                                </div>
                                <div style={{height:6,borderRadius:3,background:"var(--surface3)",overflow:"hidden"}}>
                                  <div style={{height:"100%",borderRadius:3,width:pct+"%",background:"linear-gradient(90deg,var(--accent),var(--accent2))",transition:"width .4s cubic-bezier(.22,1,.36,1)"}}/>
                                </div>
                                <div style={{fontSize:10,color:"var(--txt3)",marginTop:4}}>Avg score: <span style={{color:"var(--accent)",fontWeight:700}}>{Math.round(m.avg_score||0)}</span> · All time: {m.total}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 14-day bar chart */}
                    {teamAnalytics.byDay?.length>0&&(()=>{
                      // Build last 14 days
                      const days14 = Array.from({length:14},(_,i)=>{
                        const d = new Date(); d.setDate(d.getDate()-i);
                        return d.toISOString().split("T")[0];
                      }).reverse();
                      const dayTotals = {};
                      teamAnalytics.byDay.forEach(r=>{dayTotals[r.day]=(dayTotals[r.day]||0)+r.total;});
                      const maxDay = Math.max(...Object.values(dayTotals),1);
                      return(
                        <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,padding:"18px"}}>
                          <div style={{fontSize:13,fontWeight:800,color:"var(--txt)",marginBottom:18}}>📅 Hot Leads Per Day (14 days)</div>
                          <div style={{display:"flex",alignItems:"flex-end",gap:5,height:80}}>
                            {days14.map(day=>{
                              const v = dayTotals[day]||0;
                              const h = Math.round((v/maxDay)*72);
                              const isToday = day===new Date().toISOString().split("T")[0];
                              return(
                                <div key={day} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                                  {v>0&&<span style={{fontSize:9,fontWeight:700,color:"var(--accent)"}}>{v}</span>}
                                  <div title={day+": "+v+" leads"} style={{
                                    width:"100%",borderRadius:"3px 3px 0 0",
                                    minHeight:3,height:Math.max(h,3),
                                    background:isToday?"var(--accent)":"rgba(74,170,39,0.35)",
                                    transition:"height .3s",cursor:"default",
                                  }}/>
                                  <span style={{fontSize:7,color:"var(--txt3)",writingMode:"vertical-lr",transform:"rotate(180deg)",height:22,overflow:"hidden"}}>
                                    {new Date(day+"T00:00:00").toLocaleDateString([],{month:"short",day:"numeric"})}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Recent log */}
                    {teamLog.length>0&&(
                      <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,overflow:"hidden"}}>
                        <div style={{padding:"14px 18px",borderBottom:"1px solid var(--border)"}}>
                          <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>📋 Recent Alerts</div>
                        </div>
                        {teamLog.slice(0,6).map((log,i)=>(
                          <div key={i} style={{padding:"11px 18px",borderTop:i===0?"none":"1px solid var(--border)",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
                            <div style={{width:32,height:32,borderRadius:8,background:"var(--redbg)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>🔥</div>
                            <div style={{flex:1,minWidth:0}}>
                              <div style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>{log.lead_name||log.lead_phone}</div>
                              <div style={{fontSize:11,color:"var(--txt2)"}}>→ <span style={{color:"var(--accent)",fontWeight:600}}>{log.assigned_to}</span> · <span style={{color:"var(--red)",fontWeight:700}}>{log.score}/100</span></div>
                            </div>
                            <div style={{fontSize:10,color:"var(--txt3)",whiteSpace:"nowrap",textAlign:"right"}}>
                              <div>{new Date(log.sent_at).toLocaleDateString([],{month:"short",day:"numeric"})}</div>
                              <div>{new Date(log.sent_at).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                  </div>
                )}
                {/* Empty analytics state */}
                {teamAnalytics&&teamAnalytics.totals?.all_time===0&&(
                  <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:16,padding:"32px 20px",textAlign:"center"}}>
                    <div style={{fontSize:28,marginBottom:8}}>📊</div>
                    <div style={{fontSize:13,fontWeight:700,color:"var(--txt)",marginBottom:6}}>No alerts sent yet</div>
                    <div style={{fontSize:12,color:"var(--txt2)"}}>Analytics will appear here once your first HOT lead triggers an alert</div>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* ═════ CHATBOX WIDGET PAGE ═════ */}
          {page==="chatbox"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{maxWidth:720,margin:"0 auto",padding:"24px 20px",display:"flex",flexDirection:"column",gap:20}}>
                <div>
                  <div style={{fontSize:20,fontWeight:800,color:"var(--txt)",marginBottom:4}}>📱 WhatsApp Chatbox Widget</div>
                  <div style={{fontSize:12,color:"var(--txt2)"}}>Embed this on your website — leads can chat directly with your AI agent</div>
                </div>
                {/* Live preview */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"20px",display:"flex",gap:20,flexWrap:"wrap"}}>
                  <div style={{flex:1,minWidth:260}}>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>Widget Preview</div>
                    {/* Floating WhatsApp button */}
                    <div style={{position:"relative",height:200,background:"var(--surface2)",borderRadius:12,overflow:"hidden",border:"1px solid var(--border)"}}>
                      <div style={{position:"absolute",bottom:16,right:16,width:56,height:56,borderRadius:"50%",background:"#4AAA27",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 20px rgba(74,170,39,.4)",cursor:"pointer"}}>
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="white"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.108.55 4.088 1.512 5.806L.075 23.517a.75.75 0 00.908.908l5.71-1.437A11.952 11.952 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-1.933 0-3.742-.523-5.293-1.437l-.38-.226-3.927.988.988-3.927-.226-.38A9.945 9.945 0 012 12C2 6.477 6.477 2 12 2s10 4.477 10 10-4.477 10-10 10z" fillRule="evenodd"/></svg>
                      </div>
                      <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",textAlign:"center"}}>
                        <div style={{fontSize:11,color:"var(--txt3)"}}>Your website here</div>
                        <div style={{fontSize:10,color:"var(--txt3)",marginTop:4}}>↘ Chat button</div>
                      </div>
                    </div>
                  </div>
                  <div style={{flex:1,minWidth:260}}>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>Embed Code</div>
                    <div style={{background:"#0a0f0d",borderRadius:10,padding:"14px",fontFamily:"monospace",fontSize:11,color:"#4ade80",lineHeight:1.7,whiteSpace:"pre-wrap",wordBreak:"break-all",border:"1px solid var(--border)",marginBottom:10}}>
{WIDGET_CODE}
                    </div>
                    <button onClick={()=>{
                      navigator.clipboard.writeText(WIDGET_CODE).then(()=>notify("Code copied!"));
                    }} style={{padding:"8px 16px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                      Copy Code
                    </button>
                  </div>
                </div>
                {/* Stats */}
                <div style={{background:"var(--glass)",border:"1px solid var(--border)",borderRadius:14,padding:"16px 20px"}}>
                  <div style={{fontSize:11,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:12}}>What leads see with widget</div>
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:10}}>
                    {[
                      {icon:"🤖",t:"AI Sales Agent",d:"24x7 auto-reply with your trained instructions"},
                      {icon:"📊",t:"Lead Scoring",d:"Auto-scored based on conversation intent"},
                      {icon:"🏷️",t:"Auto Status",d:"Open→Cold→Warm→Hot pipeline auto-updates"},
                      {icon:"💬",t:"WhatsApp Native",d:"Opens directly in WhatsApp — familiar UX"},
                    ].map(f=>(
                      <div key={f.t} style={{background:"var(--surface2)",borderRadius:10,padding:"12px"}}>
                        <div style={{fontSize:20,marginBottom:6}}>{f.icon}</div>
                        <div style={{fontSize:12,fontWeight:700,color:"var(--txt)",marginBottom:3}}>{f.t}</div>
                        <div style={{fontSize:10,color:"var(--txt3)",lineHeight:1.4}}>{f.d}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═════ MOBILE ANALYTICS PAGE ═════ */}
          {page==="m_analytics"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",padding:"16px",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <AnalyticsDashboard
                data={analytics} loading={aLoad}
                range={aRange}
                onRangeChange={r=>{setARange(r);aRangeRef.current=r;fetchA(r,aFromRef.current,aToRef.current);}}
                fromDate={aFrom} toDate={aTo}
                onFromChange={v=>{setAFrom(v);aFromRef.current=v;if(aToRef.current)fetchA("custom",v,aToRef.current);}}
                onToChange={v=>{setATo(v);aToRef.current=v;if(aFromRef.current)fetchA("custom",aFromRef.current,v);}}
                onRefresh={()=>fetchA(aRangeRef.current,aFromRef.current,aToRef.current)}
                conts={conts}
                aiInsight={aiInsight} aiInsightLoad={aiInsightLoad}
                onAiAnalyze={doAiAnalytics}
              />
            </div>
          )}

          {/* ═════ CAMPAIGNS ═════ */}
          {page==="campaigns"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both",paddingBottom:"env(safe-area-inset-bottom,0px)"}}>
              <div style={{...ph}}>
                <div style={{fontWeight:800,fontSize:17,color:"var(--txt)"}}>Campaigns</div>
                <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>Bulk WhatsApp · 1.2s delay between sends</div>
              </div>
              <div style={{padding:"14px",overflowX:"hidden"}}>
                {/* Grid: 2 cols on desktop, 1 col on mobile via CSS */}
                <div className="camp-grid" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:14,maxWidth:860,width:"100%"}}>

                  {/* ① Contact List — CSV or Smart Leads */}
                  <div style={{...card,padding:"14px"}}>
                    <div style={lbl}>① Contact List</div>

                    {/* Mode toggle — segmented pill */}
                    <div style={{display:"flex",gap:0,marginBottom:14,background:"var(--surface)",borderRadius:10,padding:3,border:"1px solid var(--border)"}}>
                      {[{k:"csv",icon:"📁",l:"CSV"},{k:"leads",icon:"🎯",l:"Leads"},{k:"manual",icon:"✏️",l:"Manual"}].map((m,i)=>(
                        <button key={m.k} onClick={()=>setCMode(m.k)}
                          style={{
                            flex:1,padding:"9px 2px",
                            borderRadius:8,border:"none",cursor:"pointer",
                            background:cMode===m.k?"linear-gradient(135deg,var(--accent),var(--accent2))":"transparent",
                            color:cMode===m.k?"#fff":"var(--txt3)",
                            fontSize:10,fontWeight:700,
                            display:"flex",alignItems:"center",justifyContent:"center",gap:3,
                            transition:"all .2s",whiteSpace:"nowrap",overflow:"hidden",
                            boxShadow:cMode===m.k?"0 2px 8px rgba(74,170,39,0.3)":"none",
                          }}>
                          <span style={{fontSize:13}}>{m.icon}</span>
                          <span>{m.l}</span>
                        </button>
                      ))}
                    </div>

                    {/* CSV mode */}
                    {cMode==="csv"&&(
                      <>
                        <div onClick={()=>fileRef.current?.click()}
                          style={{border:"2px dashed "+csvNm?"var(--green)":"var(--border2)",borderRadius:12,padding:"20px 14px",textAlign:"center",cursor:"pointer",background:csvNm?"var(--greenbg)":"var(--surface)",marginBottom:10,transition:"all .2s"}}>
                          <div style={{fontSize:24,marginBottom:5}}>{csvNm?"📋":"📁"}</div>
                          <div style={{fontSize:12,fontWeight:600,color:csvNm?"var(--green)":"var(--txt3)"}}>{csvNm||"Tap to upload CSV"}</div>
                          {csv.length>0&&<div style={{fontSize:11,color:"var(--txt2)",marginTop:3}}>{csv.length} contacts ready</div>}
                          <div style={{fontSize:9,color:"var(--txt3)",marginTop:4}}>name,phone · e.g. 919876543210</div>
                        </div>
                        <input ref={fileRef} type="file" accept=".csv" style={{display:"none"}} onChange={parseCSV}/>
                        <a href={"data:text/csv;charset=utf-8,name%2Cphone%0ARajesh%20Kumar%2C919876543210%0AMeera%20Singh%2C918800112233"}
                           download="sample_contacts.csv"
                           style={{fontSize:11,color:"var(--accent)",textDecoration:"none",fontWeight:500}}>⬇ Download sample CSV</a>
                      </>
                    )}

                    {/* Manual entry mode */}
                    {cMode==="manual"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:10}}>
                        <div style={{fontSize:11,color:"var(--txt2)",marginBottom:2}}>Enter contacts manually — name is optional, phone is required (include country code).</div>
                        <div style={{display:"flex",flexDirection:"column",gap:6,maxHeight:260,overflowY:"auto",padding:"2px 0"}}>
                          {manualRows.map((row,idx)=>(
                            <div key={idx} style={{display:"flex",flexDirection:"column",gap:6,padding:"8px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)"}}>
                              <div style={{display:"flex",alignItems:"center",gap:6}}>
                                <span style={{fontSize:11,color:"var(--txt3)",minWidth:20,flexShrink:0,fontWeight:700}}>{idx+1}.</span>
                                <input
                                  placeholder="Name (optional)"
                                  value={row.name}
                                  onChange={e=>setManualRows(p=>p.map((r,i)=>i===idx?{...r,name:e.target.value}:r))}
                                  style={{flex:1,padding:"8px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:13,outline:"none"}}/>
                                <button onClick={()=>setManualRows(p=>p.filter((_,i)=>i!==idx))}
                                  style={{width:30,height:30,borderRadius:8,border:"none",background:"var(--redbg)",color:"var(--red)",cursor:"pointer",fontSize:16,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",minHeight:30}}>×</button>
                              </div>
                              <input
                                placeholder="91XXXXXXXXXX (with country code)"
                                value={row.phone}
                                type="tel"
                                onChange={e=>setManualRows(p=>p.map((r,i)=>i===idx?{...r,phone:e.target.value.replace(/[^0-9+]/g,"")}:r))}
                                style={{width:"100%",padding:"8px 10px",borderRadius:8,border:"1.5px solid "+(row.phone&&row.phone.replace(/\D/g,"").length<10&&row.phone.length>0?"var(--red)":"var(--border)"),background:"var(--surface2)",color:"var(--txt)",fontSize:13,outline:"none",fontFamily:"monospace"}}/>
                            </div>
                          ))}
                        </div>
                        {/* Add row buttons */}
                        <div style={{display:"flex",gap:6}}>
                          {[1,5,10].map(n=>(
                            <button key={n} onClick={()=>setManualRows(p=>[...p,...Array(n).fill({name:"",phone:""})])}
                              style={{flex:1,padding:"6px 4px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                              + {n} Row{n>1?"s":""}
                            </button>
                          ))}
                        </div>
                        {/* Valid contacts preview */}
                        <div style={{padding:"8px 12px",borderRadius:9,background:manualValid.length>0?"var(--accentbg)":"var(--surface)",border:"1px solid "+manualValid.length>0?"var(--accent)":"var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                          <div>
                            <span style={{fontSize:13,fontWeight:800,color:manualValid.length>0?"var(--accent)":"var(--txt3)"}}>{manualValid.length} valid contact{manualValid.length!==1?"s":""}</span>
                            {manualRows.length-manualValid.length>0&&<span style={{fontSize:10,color:"var(--red)",marginLeft:6}}>{manualRows.length-manualValid.length} incomplete</span>}
                          </div>
                          {manualValid.length>0&&<button onClick={()=>setManualRows([{name:"",phone:""}])}
                            style={{fontSize:10,color:"var(--txt3)",background:"none",border:"none",cursor:"pointer"}}>Clear all</button>}
                        </div>
                      </div>
                    )}

                    {/* Smart Leads mode */}
                    {cMode==="leads"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:12}}>

                        {/* Tag filter — all 6 statuses */}
                        <div>
                          <div style={{fontSize:9,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:7}}>Lead Status</div>
                          <div style={{display:"flex",gap:4,flexWrap:"wrap"}}>
                            {[
                              {k:"all",         l:"All",          icon:"👥", count:conts.length},
                              {k:"open",        l:"Open",         icon:"🔓", count:conts.filter(x=>x.tag==="open").length},
                              {k:"cold",        l:"Cold",         icon:"❄️", count:conts.filter(x=>x.tag==="cold").length},
                              {k:"warm",        l:"Warm",         icon:"🌡️", count:conts.filter(x=>x.tag==="warm").length},
                              {k:"hot",         l:"Hot",          icon:"🔥", count:conts.filter(x=>x.tag==="hot").length},
                              {k:"acquired",    l:"Acquired",     icon:"✅", count:conts.filter(x=>x.tag==="acquired").length},
                              {k:"disqualified",l:"Disqualified", icon:"🚫", count:conts.filter(x=>x.tag==="disqualified").length},
                            ].map(t=>(
                              <button key={t.k} onClick={()=>setCLeadTag(t.k)}
                                style={{padding:"6px 8px",borderRadius:9,border:"1px solid "+(cLeadTag===t.k?(TAG[t.k]?.border||"var(--accent)"):"var(--border)"),
                                  background:cLeadTag===t.k?(TAG[t.k]?.bg||"var(--accentbg)"):"transparent",
                                  cursor:"pointer",transition:"all .15s",display:"flex",flexDirection:"column",alignItems:"center",gap:1,minWidth:60}}>
                                <span style={{fontSize:14}}>{t.icon}</span>
                                <span style={{fontSize:8,fontWeight:700,color:cLeadTag===t.k?(TAG[t.k]?.text||"var(--accent)"):"var(--txt3)",textTransform:"uppercase",letterSpacing:.2}}>{t.l}</span>
                                <span style={{fontSize:12,fontWeight:800,color:cLeadTag===t.k?(TAG[t.k]?.text||"var(--accent)"):"var(--txt)"}}>{t.count}</span>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Date range filter */}
                        <div>
                          <div style={{fontSize:9,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:7}}>Last Active</div>
                          <div style={{display:"flex",gap:5,flexWrap:"wrap"}}>
                            {[
                              {k:"all",   l:"All Time"},
                              {k:"today", l:"Today"},
                              {k:"7d",    l:"7 Days"},
                              {k:"30d",   l:"30 Days"},
                              {k:"month", l:"This Month"},
                            ].map(r=>(
                              <button key={r.k} onClick={()=>setCLeadRange(r.k)}
                                style={{padding:"5px 11px",borderRadius:20,border:"1px solid "+cLeadRange===r.k?"var(--accent)":"var(--border)",
                                  background:cLeadRange===r.k?"var(--accentbg)":"transparent",
                                  color:cLeadRange===r.k?"var(--accent)":"var(--txt2)",
                                  fontSize:10,fontWeight:700,cursor:"pointer",transition:"all .15s",letterSpacing:.2}}>
                                {r.l}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Preview count */}
                        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"10px 14px",
                          background:campLeads.length>0?"var(--accentbg)":"var(--surface)",
                          borderRadius:10,border:"1px solid "+campLeads.length>0?"var(--accent)":"var(--border)"}}>
                          <div>
                            <div style={{fontSize:13,fontWeight:800,color:campLeads.length>0?"var(--accent)":"var(--txt3)"}}>
                              {campLeads.length} leads selected
                            </div>
                            <div style={{fontSize:10,color:"var(--txt3)",marginTop:1}}>
                              {cLeadTag==="all"?"All tags":(TAG[cLeadTag]?.label||cLeadTag)} ·
                              {cLeadRange==="all"?" All time":cLeadRange==="today"?" Today":cLeadRange==="7d"?" Last 7 days":cLeadRange==="30d"?" Last 30 days":" This month"}
                            </div>
                          </div>
                          {campLeads.length>0&&(
                            <div style={{fontSize:10,color:"var(--txt2)"}}>
                              {campLeads.slice(0,3).map(l=>l.name||l.phone).join(", ")}
                              {campLeads.length>3&&" +"+(campLeads.length-3)+" more"}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ② Template */}
                  <div style={{...card,padding:"18px"}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                      <div style={lbl}>② Select Template</div>
                      <button onClick={fetchT} style={{fontSize:10,background:"var(--surface)",border:"1px solid var(--border)",borderRadius:6,padding:"3px 8px",color:"var(--txt2)",cursor:"pointer"}}>
                        {tLd?<Spin sz={10}/>:"↺"}
                      </button>
                    </div>
                    {tLd?<div style={{display:"flex",justifyContent:"center",padding:18}}><Spin/></div>
                    :tplErr?<div style={{textAlign:"center",color:"var(--red)",fontSize:11,padding:14,lineHeight:1.5}}>{tplErr}</div>
                    :tpls.length===0?<div style={{textAlign:"center",color:"var(--txt3)",fontSize:11,padding:14}}>No templates found — click ↺ to refresh</div>
                    :(
                      <div style={{display:"flex",flexDirection:"column",gap:5,maxHeight:280,overflowY:"auto"}}>
                        {tpls.map(t=>{
                          const approved = t.status==="APPROVED";
                          const selected = sTpl===t.name;
                          const st = STATUS[t.status]||STATUS.PENDING;
                          return(
                          <button key={t.name} onClick={()=>{if(approved){setSTpl(t.name);setHeaderMediaUrl("");setHeaderFilename("");}}}
                            style={{display:"flex",alignItems:"center",gap:8,padding:"9px 10px",borderRadius:9,border:"1px solid "+(selected?"var(--accent)":"var(--border)"),
                              background:selected?"var(--accentbg)":approved?"transparent":"var(--surface)",
                              cursor:approved?"pointer":"not-allowed",textAlign:"left",
                              width:"100%",boxSizing:"border-box",opacity:approved?1:0.55}}>
                            <span style={{fontSize:13,flexShrink:0}}>{CAT_ICON[t.category]||"📄"}</span>
                            <div style={{flex:1,minWidth:0,overflow:"hidden"}}>
                              <div style={{display:"flex",alignItems:"center",gap:5,marginBottom:1}}>
                                <span style={{fontSize:11,fontWeight:700,color:selected?"var(--accent)":"var(--txt)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.name}</span>
                                <span style={{fontSize:8,fontWeight:700,padding:"1px 5px",borderRadius:4,letterSpacing:.3,textTransform:"uppercase",background:st.bg,color:st.text,border:"1px solid "+st.border,flexShrink:0}}>{st.label}</span>
                              </div>
                              {t.preview&&<div style={{fontSize:9,color:"var(--txt2)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.preview}</div>}
                            </div>
                            {selected&&<span style={{color:"var(--accent)",fontSize:14,flexShrink:0}}>✓</span>}
                          </button>
                          );
                        })}
                      </div>
                    )}
                    {curTpl && curTpl.headerFormat && curTpl.headerFormat!=="TEXT" && (
                      <div style={{marginTop:10,padding:"10px 12px",borderRadius:9,border:"1px solid var(--accent)",background:"var(--accentbg)"}}>
                        <div style={{fontSize:10,fontWeight:700,color:"var(--accent)",marginBottom:6}}>
                          📎 This template needs a {curTpl.headerFormat.toLowerCase()} header — paste a public link below
                        </div>
                        <input
                          type="text"
                          value={headerMediaUrl}
                          onChange={e=>setHeaderMediaUrl(e.target.value)}
                          placeholder={`https://example.com/your-${curTpl.headerFormat.toLowerCase()}.${curTpl.headerFormat==="IMAGE"?"jpg":curTpl.headerFormat==="VIDEO"?"mp4":"pdf"}`}
                          style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:7,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none",marginBottom:curTpl.headerFormat==="DOCUMENT"?6:0}}
                        />
                        {curTpl.headerFormat==="DOCUMENT" && (
                          <input
                            type="text"
                            value={headerFilename}
                            onChange={e=>setHeaderFilename(e.target.value)}
                            placeholder="filename.pdf (optional)"
                            style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:7,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}
                          />
                        )}
                        <div style={{fontSize:9,color:"var(--txt3)",marginTop:6}}>
                          Must be a link anyone can open without logging in (e.g. hosted on your site, S3, or a CDN) — every send fetches this URL fresh.
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ③ Launch — full width */}
                  <div style={{...card,padding:"18px",gridColumn:"1/-1"}}>
                    <div style={lbl}>③ Launch</div>
                    {cSt==="idle"&&(
                      <div style={{display:"flex",flexDirection:"column",gap:14}}>
                        {curTpl&&activeCsv.length>0?(
                          <>
                          {/* ── Campaign Preview Card ── */}
                          <div style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:12,padding:"14px 16px",display:"flex",flexDirection:"column",gap:10}}>
                            <div style={{fontSize:9,fontWeight:800,color:"var(--accent)",letterSpacing:1,textTransform:"uppercase",marginBottom:2}}>📋 Campaign Preview</div>
                            {/* Template preview — WhatsApp-style bubble */}
                            <div style={{background:"var(--surface)",borderRadius:9,padding:"10px 12px",border:"1px solid var(--border)"}}>
                              <div style={{fontSize:10,color:"var(--txt3)",marginBottom:8,fontWeight:600}}>MESSAGE PREVIEW</div>
                              {/* Phone mockup bubble */}
                              <div style={{background:"#e2ffc7",borderRadius:"4px 12px 12px 12px",padding:"10px 13px",maxWidth:280,boxShadow:"0 1px 2px #0002",position:"relative"}}>
                                <div style={{fontSize:10,fontWeight:700,color:"#075e54",marginBottom:4}}>{curTpl.name}</div>
                                {curTpl.headerFormat==="IMAGE" && headerMediaUrl && (
                                  <img src={headerMediaUrl} alt="header preview"
                                    onError={e=>{e.target.style.display="none";}}
                                    style={{width:"100%",maxHeight:140,objectFit:"cover",borderRadius:6,marginBottom:6,display:"block"}}/>
                                )}
                                {curTpl.headerFormat==="DOCUMENT" && headerMediaUrl && (
                                  <div style={{display:"flex",alignItems:"center",gap:8,background:"#f0f0f0",borderRadius:6,padding:"8px 10px",marginBottom:6}}>
                                    <span style={{fontSize:22}}>📄</span>
                                    <div>
                                      <div style={{fontSize:11,fontWeight:700,color:"#333"}}>{headerFilename||decodeURIComponent(headerMediaUrl.split("/").pop().split("?")[0])||"document.pdf"}</div>
                                      <div style={{fontSize:9,color:"#888"}}>PDF Document</div>
                                    </div>
                                  </div>
                                )}
                                {curTpl.headerFormat==="VIDEO" && headerMediaUrl && (
                                  <div style={{display:"flex",alignItems:"center",gap:8,background:"#f0f0f0",borderRadius:6,padding:"8px 10px",marginBottom:6}}>
                                    <span style={{fontSize:22}}>🎥</span>
                                    <div>
                                      <div style={{fontSize:11,fontWeight:700,color:"#333"}}>{decodeURIComponent(headerMediaUrl.split("/").pop().split("?")[0])||"video.mp4"}</div>
                                      <div style={{fontSize:9,color:"#888"}}>Video</div>
                                    </div>
                                  </div>
                                )}
                                {curTpl.headerFormat&&curTpl.headerFormat!=="TEXT"&&!headerMediaUrl && (
                                  <div style={{fontSize:10,color:"#b45309",background:"#fef3c7",borderRadius:6,padding:"4px 7px",marginBottom:6}}>
                                    ⚠️ No {curTpl.headerFormat.toLowerCase()} link added yet — add one above
                                  </div>
                                )}
                                {(curTpl.header)&&<div style={{fontSize:12,fontWeight:700,color:"#111",marginBottom:3}}>{curTpl.header}</div>}
                                {(curTpl.body||curTpl.preview)&&<div style={{fontSize:12,color:"#111",lineHeight:1.55,whiteSpace:"pre-wrap"}}>{curTpl.body||curTpl.preview}</div>}
                                {(curTpl.footer)&&<div style={{fontSize:10,color:"#888",marginTop:4,borderTop:"1px solid #d4edda",paddingTop:4}}>{curTpl.footer}</div>}
                                <div style={{fontSize:9,color:"#999",textAlign:"right",marginTop:4}}>10:30 ✓✓</div>
                              </div>
                            </div>
                            {/* Stats row */}
                            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8}}>
                              {[
                                {label:"Contacts",value:activeCsv.length,icon:"👥",color:"var(--accent)"},
                                {label:"Base Cost",value:"₹"+(activeCsv.length*0.82).toFixed(0),icon:"💰",color:"var(--accent2)"},
                                {label:"Total + GST",value:"₹"+(activeCsv.length*0.82*1.18).toFixed(0),icon:"🧾",color:"#f59e0b"},
                              ].map(s=>(
                                <div key={s.label} style={{background:"var(--surface)",borderRadius:8,padding:"8px 10px",textAlign:"center"}}>
                                  <div style={{fontSize:14}}>{s.icon}</div>
                                  <div style={{fontSize:14,fontWeight:800,color:s.color,lineHeight:1.2,marginTop:2}}>{s.value}</div>
                                  <div style={{fontSize:9,color:"var(--txt3)",marginTop:1}}>{s.label}</div>
                                </div>
                              ))}
                            </div>
                            <div style={{fontSize:9,color:"var(--txt3)",display:"flex",gap:4,alignItems:"center"}}>
                              <span>ℹ️</span> ₹0.82/msg × {activeCsv.length} + 18% GST = <strong style={{color:"var(--txt2)"}}>₹{(activeCsv.length*0.82*1.18).toFixed(2)}</strong> total
                            </div>
                          </div>
                          {/* Recipients preview */}
                          {activeCsv.length>0&&(
                            <div style={{fontSize:11,color:"var(--txt2)"}}>
                              <span style={{color:"var(--txt3)"}}>To: </span>
                              {activeCsv.slice(0,4).map(x=>x.name||x.phone).join(", ")}
                              {activeCsv.length>4&&<span style={{color:"var(--accent)"}}> +{activeCsv.length-4} more</span>}
                            </div>
                          )}
                          </>
                        ):(
                          <div style={{fontSize:11,color:"var(--txt3)",padding:"8px 0"}}>Complete steps ① and ② to see preview & cost</div>
                        )}
                        {/* Schedule picker */}
                        <div style={{display:"flex",gap:8,alignItems:"center",marginBottom:8}}>
                          <input type="datetime-local" value={schedAt} onChange={e=>setSchedAt(e.target.value)}
                            min={new Date().toISOString().slice(0,16)}
                            style={{flex:1,padding:"8px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface2)",color:"var(--txt)",fontSize:12,outline:"none"}}
                            title="Leave blank to send now"/>
                          {schedAt&&<button onClick={()=>setSchedAt("")} style={{padding:"7px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface3)",color:"var(--txt3)",fontSize:11,cursor:"pointer",flexShrink:0}}>Clear</button>}
                        </div>
                        {schedAt&&<div style={{fontSize:10,color:"var(--amber)",marginBottom:8,fontWeight:600}}>⏰ Scheduled for {new Date(schedAt).toLocaleString()}</div>}
                        <div style={{display:"flex",gap:8}}>
                          <button onClick={async()=>{
                            if(!activeCsv.length||!sTpl) return;
                            const needsHeaderMedia = curTpl?.headerFormat && curTpl.headerFormat!=="TEXT";
                            if(needsHeaderMedia && !headerMediaUrl.trim())
                              return notify(`"${curTpl.name}" has a ${curTpl.headerFormat.toLowerCase()} header — paste a public link to the ${curTpl.headerFormat.toLowerCase()} above first.`,"error");
                            if(schedAt){
                              try{
                                await fetch(API+"/scheduled-campaigns",{method:"POST",headers:H(),body:JSON.stringify({
                                  name:sTpl+" ("+activeCsv.length+" contacts)",
                                  template_name:sTpl,
                                  contacts:activeCsv.map(c=>({phone:c.phone,name:c.name,industry:c.industry})),
                                  scheduled_at:new Date(schedAt).toISOString()
                                })});
                                notify("Scheduled for "+new Date(schedAt).toLocaleString()+"!");
                                setSchedAt(""); fetchSchedCamps();
                              }catch(e){notify("Schedule failed","error");}
                            } else { runCamp(); }
                          }}
                            style={{flex:1,padding:"13px 22px",background:activeCsv.length&&sTpl?"linear-gradient(135deg,var(--accent),var(--accent2))":"var(--surface)",color:activeCsv.length&&sTpl?"#fff":"var(--txt3)",border:"none",borderRadius:10,fontSize:14,fontWeight:700,cursor:activeCsv.length&&sTpl?"pointer":"not-allowed",transition:"all .2s",boxShadow:activeCsv.length&&sTpl?"0 4px 20px var(--accentbg2)":"none",display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                            {schedAt?<>⏰ Schedule ({activeCsv.length})</>:<>🚀 Send Now ({activeCsv.length})</>}
                          </button>
                          <button onClick={()=>{setShowSchedList(v=>!v);fetchSchedCamps();}}
                            style={{padding:"13px",borderRadius:10,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",fontSize:16,cursor:"pointer",flexShrink:0}} title="View scheduled">
                            📅
                          </button>
                        </div>
                        {showSchedList&&(
                          <div style={{marginTop:8,borderRadius:12,border:"1px solid var(--border)",background:"var(--surface2)",overflow:"hidden"}}>
                            {schedCamps.length===0?<div style={{padding:"12px 14px",fontSize:11,color:"var(--txt3)"}}>No scheduled campaigns</div>:
                            schedCamps.slice(0,5).map((s,i)=>(
                              <div key={s.id} style={{padding:"9px 14px",borderTop:i===0?"none":"1px solid var(--border)",display:"flex",gap:10,alignItems:"center"}}>
                                <div style={{flex:1,minWidth:0}}>
                                  <div style={{fontSize:11,fontWeight:600,color:"var(--txt)",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{s.name}</div>
                                  <div style={{fontSize:10,color:"var(--txt3)"}}>{new Date(s.scheduled_at).toLocaleString()}</div>
                                </div>
                                <span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:100,background:s.status==="done"?"var(--accentbg)":"rgba(251,191,36,0.1)",color:s.status==="done"?"var(--accent)":"var(--amber)"}}>{s.status}</span>
                                {s.status==="pending"&&<button onClick={async()=>{if(!window.confirm("Cancel?"))return;await fetch(API+"/scheduled-campaigns?id="+s.id,{method:"DELETE",headers:H()});fetchSchedCamps();notify("Cancelled");}} style={{fontSize:10,padding:"2px 8px",borderRadius:6,border:"none",background:"var(--redbg)",color:"var(--red)",cursor:"pointer"}}>✕</button>}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    {(cSt==="running"||cSt==="done")&&(
                      <div>
                        <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",background:cSt==="done"?(cErr>0?"var(--redbg)":"var(--greenbg)"):"var(--accentbg)",borderRadius:10,marginBottom:12}}>
                          <span style={{fontSize:18}}>{cSt==="running"?<Spin sz={16} c="var(--accent)"/>:cErr>0?"⚠️":"✅"}</span>
                          <div style={{flex:1}}>
                            <div style={{fontSize:12,fontWeight:700,color:cSt==="done"?(cErr>0?"var(--red)":"var(--green)"):"var(--accent)"}}>
                              {cSt==="running"?"Campaign running… "+cSent+cErr+"/"+cTot+" ("+cProg+"%)"
                                :cErr>0?"Done with "+cErr+" errors — "+cSent+" sent"
                :"All "+cSent+" sent successfully!"}
                            </div>
                            <div style={{height:4,background:"var(--border2)",borderRadius:2,overflow:"hidden",marginTop:6}}>
                              <div style={{height:"100%",width:cProg+"%",background:cSt==="done"?(cErr>0?"#dc2626":"#16a34a"):"linear-gradient(90deg,var(--accent),var(--accent2))",borderRadius:2,transition:"width .4s"}}/>
                            </div>
                          </div>
                        </div>
                        <div style={{display:"flex",gap:14,marginBottom:cLog.length?10:0}}>
                          <div style={{fontSize:12}}><span style={{color:"#16a34a",fontWeight:700}}>{cSent}</span> <span style={{color:"var(--txt2)"}}>sent</span></div>
                          {cErr>0&&<div style={{fontSize:12}}><span style={{color:"#dc2626",fontWeight:700}}>{cErr}</span> <span style={{color:"var(--txt2)"}}>failed</span></div>}
                          {cSt==="running"&&<div style={{fontSize:12}}><span style={{color:"var(--txt2)"}}>{cTot-cSent-cErr}</span> <span style={{color:"var(--txt3)"}}>left · you can navigate freely</span></div>}
                        </div>
                        {cLog.length>0&&(
                          <div style={{maxHeight:180,overflowY:"auto",border:"1px solid var(--border)",borderRadius:9,overflow:"hidden",marginTop:8}}>
                            {cLog.map((l,i)=>(
                              <div key={i} style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:"8px 12px",borderTop:i===0?"none":"1px solid #f5f5f5",fontSize:11,background:i%2===0?"#fafbff":"#fff",gap:8}}>
                                <span style={{color:"var(--txt)",fontWeight:600,flexShrink:0,minWidth:70,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l.name}</span>
                                <span style={{color:"var(--txt2)",fontSize:10,flexShrink:0,display:"none"}} className="phone-col">{l.phone}</span>
                                <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:2,flexShrink:0}}>
                                  <span style={{fontSize:10,fontWeight:700,padding:"2px 7px",borderRadius:5,background:l.status==="sent"?"#dcfce7":"#fff1f2",color:l.status==="sent"?"#16a34a":"#dc2626",border:"1px solid "+l.status==="sent"?"#86efac":"#fca5a5"}}>{l.status==="sent"?"✓ Sent":"✕ Failed"}</span>
                                  {l.reason&&<span style={{fontSize:9,color:"#dc2626",maxWidth:160,textAlign:"right",lineHeight:1.3}}>{l.reason}</span>}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {cSt==="done"&&<button onClick={resetCamp} style={{marginTop:10,padding:"6px 14px",background:"var(--surface)",border:"1.5px solid var(--border)",borderRadius:7,color:"var(--txt2)",fontSize:11,cursor:"pointer",fontWeight:600}}>↺ New Campaign</button>}
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* ══ AI CAMPAIGN COACH ══ */}
              <div style={{padding:"0 14px 14px"}}>
                <div style={{borderRadius:16,overflow:"hidden",border:"1.5px solid var(--border)",background:"var(--surface)"}}>
                  {/* Header */}
                  <div style={{padding:"14px 16px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"linear-gradient(135deg,rgba(74,170,39,0.06),rgba(96,165,250,0.04))"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:38,height:38,borderRadius:11,background:"linear-gradient(135deg,var(--accent),var(--accent2))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0,boxShadow:"0 4px 14px rgba(74,170,39,0.3)"}}>🧠</div>
                      <div>
                        <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>AI Campaign Coach</div>
                        <div style={{fontSize:11,color:"var(--txt2)"}}>Reads stats, replies & templates → tells you exactly what to fix</div>
                      </div>
                    </div>
                    <button onClick={doAiCampCoach} disabled={campCoachLoad}
                      style={{padding:"9px 16px",borderRadius:10,border:"none",
                        background:campCoachLoad?"var(--surface2)":"linear-gradient(135deg,var(--accent),var(--accent2))",
                        color:campCoachLoad?"var(--txt3)":"#fff",
                        fontSize:12,fontWeight:700,cursor:campCoachLoad?"not-allowed":"pointer",
                        display:"flex",alignItems:"center",gap:6,flexShrink:0,
                        boxShadow:campCoachLoad?"none":"0 4px 16px rgba(74,170,39,0.3)"}}>
                      {campCoachLoad?<><Spin sz={12} c="var(--txt3)"/>Analyzing…</>:<>🧠 Analyze</>}
                    </button>
                  </div>

                  {/* Body */}
                  <div style={{padding:"14px 16px"}}>
                    {!campCoach&&!campCoachLoad&&(
                      <div style={{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",background:"var(--accentbg)",borderRadius:10,border:"1px solid var(--accent)22"}}>
                        <span style={{fontSize:20}}>💡</span>
                        <div style={{fontSize:12,color:"var(--txt2)"}}>
                          Click <strong style={{color:"var(--accent)"}}>Analyze</strong> — AI reads your campaign history, reply rates, templates, and lead pipeline to coach you on what to change.
                        </div>
                      </div>
                    )}
                    {campCoachLoad&&(
                      <div style={{display:"flex",alignItems:"center",gap:8,fontSize:12,color:"var(--txt3)",padding:"8px 0"}}><Spin sz={13}/>Reading your campaigns, templates and lead data…</div>
                    )}
                    {campCoach&&(
                      <div style={{display:"flex",flexDirection:"column",gap:12}}>

                        {/* Score verdict */}
                        <div style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px",borderRadius:11,
                          background:campCoach.score>=70?"rgba(74,170,39,0.08)":campCoach.score>=40?"rgba(251,191,36,0.08)":"rgba(239,68,68,0.08)",
                          border:"1.5px solid "+(campCoach.score>=70?"rgba(74,170,39,0.25)":campCoach.score>=40?"rgba(251,191,36,0.25)":"rgba(239,68,68,0.25)")}}>
                          <div style={{width:52,height:52,borderRadius:14,
                            background:campCoach.score>=70?"#4AAA27":campCoach.score>=40?"#fbbf24":"#ef4444",
                            display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",flexShrink:0,
                            boxShadow:"0 4px 14px "+(campCoach.score>=70?"rgba(74,170,39,0.35)":campCoach.score>=40?"rgba(251,191,36,0.35)":"rgba(239,68,68,0.35)")}}>
                            <span style={{fontSize:18,fontWeight:900,color:"#fff",lineHeight:1}}>{campCoach.score}</span>
                            <span style={{fontSize:8,color:"rgba(255,255,255,0.8)",fontWeight:600}}>/ 100</span>
                          </div>
                          <div>
                            <div style={{fontSize:14,fontWeight:800,color:"var(--txt)"}}>
                              {campCoach.score>=70?"✅ Good campaign":"⚠️ Needs improvement"}
                            </div>
                            {campCoach.best_time&&<div style={{fontSize:11,color:"var(--txt2)",marginTop:3}}>⏰ {campCoach.best_time}</div>}
                          </div>
                        </div>

                        {/* What's wrong */}
                        {campCoach.whats_wrong?.length>0&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(239,68,68,0.06)",border:"1px solid rgba(239,68,68,0.18)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"#ef4444",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>🚨 What's Wrong</div>
                            {campCoach.whats_wrong.map((w,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<campCoach.whats_wrong.length-1?6:0}}>
                                <span style={{fontSize:11,fontWeight:800,color:"#ef4444",flexShrink:0}}>✕</span>
                                <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{w}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* What to change */}
                        {campCoach.what_to_change?.length>0&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(74,170,39,0.06)",border:"1px solid rgba(74,170,39,0.18)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>✅ What to Change</div>
                            {campCoach.what_to_change.map((w,i)=>(
                              <div key={i} style={{display:"flex",gap:8,marginBottom:i<campCoach.what_to_change.length-1?6:0}}>
                                <span style={{fontSize:11,fontWeight:800,color:"var(--accent)",flexShrink:0}}>{i+1}.</span>
                                <span style={{fontSize:12,color:"var(--txt)",lineHeight:1.5}}>{w}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Improved message */}
                        {campCoach.improved_message&&(
                          <div style={{padding:"12px 14px",borderRadius:10,background:"rgba(96,165,250,0.06)",border:"1px solid rgba(96,165,250,0.2)"}}>
                            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:8}}>
                              <div style={{fontSize:9,fontWeight:700,color:"#60a5fa",letterSpacing:.8,textTransform:"uppercase"}}>✨ Improved Message</div>
                              <button onClick={()=>{navigator.clipboard?.writeText(campCoach.improved_message);notify("Copied!");}}
                                style={{fontSize:9,padding:"2px 8px",borderRadius:6,border:"1px solid rgba(96,165,250,0.3)",background:"rgba(96,165,250,0.08)",color:"#60a5fa",cursor:"pointer",fontWeight:600}}>
                                Copy
                              </button>
                            </div>
                            <div style={{fontSize:13,color:"var(--txt)",lineHeight:1.6,background:"var(--surface2)",padding:"10px 12px",borderRadius:8,border:"1px solid var(--border)",fontStyle:"italic",whiteSpace:"pre-wrap"}}>
                              "{campCoach.improved_message}"
                            </div>
                          </div>
                        )}

                        {/* Quick win */}
                        {campCoach.quick_win&&(
                          <div style={{padding:"10px 14px",borderRadius:10,background:"rgba(251,191,36,0.07)",border:"1px solid rgba(251,191,36,0.22)",display:"flex",gap:10,alignItems:"flex-start"}}>
                            <span style={{fontSize:20,flexShrink:0}}>⚡</span>
                            <div>
                              <div style={{fontSize:9,fontWeight:700,color:"#fbbf24",letterSpacing:.8,textTransform:"uppercase",marginBottom:4}}>Quick Win</div>
                              <div style={{fontSize:12,color:"var(--txt)",lineHeight:1.5,fontWeight:600}}>{campCoach.quick_win}</div>
                            </div>
                          </div>
                        )}

                        <button onClick={doAiCampCoach} disabled={campCoachLoad}
                          style={{padding:"8px",borderRadius:9,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer",textAlign:"center"}}>
                          🔄 Re-analyze
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ── Campaign History ── */}
              {campHistory.length>0&&(
                <div style={{padding:"0 14px 14px"}}>
                  <CampHistory history={campHistory} onClear={()=>{setCampHistory([]);localStorage.removeItem("t172_camp_history");}}/>
                </div>
              )}
            </div>
          )}

          {/* ═════ TEMPLATES ═════ */}
          {page==="templates"&&(
            <div className="page-scroll-all" style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",background:"var(--bg2)"}}>
              <div style={{...ph,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div>
                  <div style={{fontWeight:800,fontSize:17,color:"var(--txt)"}}>Templates</div>
                  <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>Live from Meta · {tpls.length} templates{tpls.length>=500?" · engine limit 500":""}</div>
                </div>
                <div style={{display:"flex",gap:8,flexWrap:"wrap",justifyContent:"flex-end"}}>
                  <button onClick={fetchT}
                    style={{display:"flex",alignItems:"center",gap:5,padding:"7px 13px",background:"var(--surface2)",border:"1.5px solid var(--border)",borderRadius:9,color:"var(--txt2)",fontSize:12,cursor:"pointer",fontWeight:600}}>
                    {tLd?<Spin sz={12}/>:"↺"} Refresh
                  </button>
                  <button onClick={()=>{setShowAiTplGen(true);setAiTplResult(null);}}
                    style={{display:"flex",alignItems:"center",gap:5,padding:"7px 14px",
                      background:"linear-gradient(135deg,#7c3aed,#6d28d9)",border:"none",borderRadius:9,color:"#fff",
                      fontSize:12,cursor:"pointer",fontWeight:700,boxShadow:"0 2px 12px rgba(124,58,237,0.35)"}}>
                    🧠 AI Generate
                  </button>
                  <button onClick={()=>setShowCreateTpl(true)}
                    style={{display:"flex",alignItems:"center",gap:5,padding:"7px 14px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:9,color:"#fff",fontSize:12,cursor:"pointer",fontWeight:700,boxShadow:"0 2px 8px var(--accentbg2)"}}>
                    + Manual
                  </button>
                </div>
              </div>
              <div style={{flex:1,overflowY:"auto",padding:"12px 14px 80px 14px"}}>
                {tLd?<div style={{display:"flex",justifyContent:"center",padding:46}}><Spin sz={24}/></div>
                :tplErr?<div style={{textAlign:"center",padding:46,color:"var(--red)",fontSize:12,lineHeight:1.55,maxWidth:520,margin:"0 auto"}}>{tplErr}</div>
                :tpls.length===0?<div style={{textAlign:"center",padding:46,color:"var(--txt3)",fontSize:12}}>No templates — check WABA_ID env variable</div>
                :(
                  <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(250px,1fr))",gap:12}}>
                    {tpls.map((t,i)=>{
                      const st=STATUS[t.status]||STATUS.PENDING;
                      return(
                        <div key={t.name} className="hov-card"
                          style={{...card,padding:"16px",animation:"scaleIn .2s cubic-bezier(.22,1,.36,1) both",animationDelay:Math.min(i*.04,.5)+"s"}}>
                          <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:9}}>
                            <span style={{fontSize:22}}>{CAT_ICON[t.category]||"📄"}</span>
                            <span style={{fontSize:9,fontWeight:700,padding:"3px 8px",borderRadius:5,letterSpacing:.5,textTransform:"uppercase",background:st.bg,color:st.text,border:"1px solid "+st.border}}>{st.label}</span>
                          </div>
                          <div style={{fontSize:13,fontWeight:700,color:"var(--txt)",marginBottom:2}}>{t.name}</div>
                          <div style={{fontSize:9,color:"var(--txt3)",marginBottom:t.preview?8:12,textTransform:"uppercase",letterSpacing:.5}}>{t.category} · {t.language}</div>
                          {t.preview&&<div style={{fontSize:11,color:"var(--txt2)",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,padding:"7px 9px",marginBottom:11,lineHeight:1.5,fontStyle:"italic"}}>"{t.preview}"</div>}
                          {t.status==="APPROVED"?(
                            <button className="use-btn" onClick={()=>{setSTpl(t.name);setPage("campaigns");}}
                              style={{width:"100%",padding:"7px",background:"#dcfce7",border:"1px solid #86efac",borderRadius:7,color:"#16a34a",fontSize:10,fontWeight:700,cursor:"pointer",letterSpacing:.4,transition:"background .14s"}}>
                              USE IN CAMPAIGN →
                            </button>
                          ):(
                            <div style={{fontSize:10,color:"var(--txt3)",textAlign:"center",padding:"7px 0"}}>Cannot use — {st.label}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ═════ PROFILE & SETTINGS PAGE ═════ */}
          {page==="profile"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{maxWidth:800,margin:"0 auto",padding:"24px 20px 60px",display:"flex",flexDirection:"column",gap:16}}>

                {/* Page title */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                  <div>
                    <div style={{fontSize:20,fontWeight:800,color:"var(--txt)",letterSpacing:-.5}}>⚙️ Profile & Settings</div>
                    <div style={{fontSize:12,color:"var(--txt2)",marginTop:3}}>WhatsApp Business profile · CRM settings · Billing</div>
                  </div>
                  {profileLoad&&<Spin sz={18}/>}
                </div>

                {/* ══ WhatsApp Business Profile ══ */}
                <div style={{borderRadius:16,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden",boxShadow:"var(--shadow2)"}}>
                  {/* Section header */}
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:34,height:34,borderRadius:10,background:"#4AAA2720",border:"1.5px solid #4AAA2740",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>💬</div>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>WhatsApp Business Profile</div>
                        <div style={{fontSize:11,color:"var(--txt2)"}}>What leads see when they open your chat</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:7}}>
                      <button onClick={fetchProfile} title="Refresh from Meta"
                        style={{padding:"6px 12px",background:"var(--surface)",border:"1px solid var(--border2)",borderRadius:8,color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                        ↺ Refresh
                      </button>
                      {!profileEdit&&(
                        <button onClick={()=>setProfileEdit(true)}
                          style={{padding:"6px 14px",background:"var(--accentbg)",border:"1px solid var(--accent)44",borderRadius:8,color:"var(--accent)",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                          ✏️ Edit Profile
                        </button>
                      )}
                    </div>
                  </div>

                  <div style={{padding:"18px"}}>
                    {/* Phone info banner */}
                    {(()=>{
                      const name  = waPhoneInfo?.verified_name || "Tech 172";
                      const phone = waPhoneInfo?.display_phone_number || "+91 76588 86030";
                      const qual  = waPhoneInfo?.quality_rating || "GREEN";
                      const qualColor = qual==="GREEN"?"#4AAA27":qual==="YELLOW"?"#f59e0b":"#ef4444";
                      return(
                        <div style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",background:"#4AAA2710",borderRadius:12,border:"1.5px solid #4AAA2730",marginBottom:16}}>
                          <div style={{width:50,height:50,borderRadius:14,background:"#4AAA27",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0,boxShadow:"0 4px 14px #4AAA2740"}}>💬</div>
                          <div style={{flex:1}}>
                            <div style={{fontSize:16,fontWeight:800,color:"var(--txt)"}}>{name}</div>
                            <div style={{fontSize:12,color:"var(--txt2)",marginTop:2}}>{phone}</div>
                            <div style={{display:"flex",gap:7,marginTop:5}}>
                              <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:5,background:qualColor+"18",color:qualColor,border:"1px solid "+qualColor+"44",textTransform:"uppercase",letterSpacing:.5}}>
                                ● {qual} Quality
                              </span>
                              <span style={{fontSize:9,fontWeight:700,padding:"2px 8px",borderRadius:5,background:"#4AAA2718",color:"#4AAA27",border:"1px solid #4AAA2740",textTransform:"uppercase",letterSpacing:.5}}>
                                ✓ Connected
                              </span>
                            </div>
                          </div>
                          {profileLoad&&<Spin sz={14}/>}
                        </div>
                      );
                    })()}

                    {/* VIEW MODE */}
                    {!profileEdit&&(
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                        {[
                          {l:"About / Status",    v:waProfile?.about     ||profileForm.about     ||"Not set"},
                          {l:"Business Category", v:waProfile?.vertical  ||profileForm.vertical  ||"OTHER"},
                          {l:"Email",             v:waProfile?.email     ||profileForm.email     ||"Not set"},
                          {l:"Address",           v:waProfile?.address   ||profileForm.address   ||"Not set"},
                          {l:"Website 1",         v:(waProfile?.websites||profileForm.websites)?.[0]||"Not set"},
                          {l:"Website 2",         v:(waProfile?.websites||profileForm.websites)?.[1]||"Not set"},
                          {l:"Description",       v:waProfile?.description||profileForm.description||"Not set", full:true},
                        ].map(f=>(
                          <div key={f.l} style={{gridColumn:f.full?"1/-1":"auto",padding:"10px 12px",background:"var(--surface2)",borderRadius:9,border:"1px solid var(--border)"}}>
                            <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:4}}>{f.l}</div>
                            <div style={{fontSize:13,color:f.v==="Not set"?"var(--txt3)":"var(--txt)",lineHeight:1.5,fontStyle:f.v==="Not set"?"italic":"normal"}}>{f.v}</div>
                          </div>
                        ))}
                        {!waProfile&&!profileLoad&&(
                          <div style={{gridColumn:"1/-1",padding:"10px 14px",background:"var(--accentbg)",borderRadius:9,border:"1px solid var(--accent)22",fontSize:11,color:"var(--txt2)",display:"flex",alignItems:"center",gap:6}}>
                            <span>💡</span> Deploy updated worker.js first, then click ↺ Refresh to load live profile data from Meta.
                          </div>
                        )}
                      </div>
                    )}

                    {/* EDIT MODE */}
                    {profileEdit&&(
                      <div style={{display:"flex",flexDirection:"column",gap:12}}>
                        {[
                          {k:"about",       l:"About / Status (shown in chat)",    t:"input",   ph:"e.g. India's #1 WhatsApp Automation Platform"},
                          {k:"description", l:"Business Description",              t:"textarea", ph:"About your business..."},
                          {k:"vertical",    l:"Business Category",                 t:"select",  opts:["AUTOMOTIVE","BEAUTY","CLOTHING","EDUCATION","ENTERTAINMENT","FINANCE","FOOD","GOVERNMENT","HEALTHCARE","HOTEL","NONPROFIT","PROFESSIONAL","RESTAURANT","RETAIL","TRAVEL","OTHER"]},
                          {k:"address",     l:"Address",                           t:"input",   ph:"Plot 337, Industrial Area Phase II, Chandigarh 160002"},
                          {k:"email",       l:"Email",                             t:"input",   ph:"tech172chd@gmail.com"},
                        ].map(f=>{
                          const fInp={width:"100%",padding:"9px 13px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none"};
                          return(
                            <div key={f.k}>
                              <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5,display:"block"}}>{f.l}</label>
                              {f.t==="textarea"
                                ? <textarea value={profileForm[f.k]} onChange={e=>setProfileForm(p=>({...p,[f.k]:e.target.value}))}
                                    placeholder={f.ph} rows={3} style={{...fInp,resize:"vertical",lineHeight:1.6,fontFamily:"inherit"}}/>
                                : f.t==="select"
                                  ? <select value={profileForm[f.k]} onChange={e=>setProfileForm(p=>({...p,[f.k]:e.target.value}))} style={{...fInp,cursor:"pointer"}}>
                                      {f.opts.map(o=><option key={o} value={o}>{o}</option>)}
                                    </select>
                                  : <input value={profileForm[f.k]} onChange={e=>setProfileForm(p=>({...p,[f.k]:e.target.value}))} placeholder={f.ph} style={fInp}/>
                              }
                            </div>
                          );
                        })}
                        {/* Websites */}
                        <div>
                          <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5,display:"block"}}>Websites</label>
                          {[0,1].map(i=>(
                            <input key={i} value={profileForm.websites[i]||""}
                              onChange={e=>setProfileForm(p=>({...p,websites:p.websites.map((w,j)=>j===i?e.target.value:w)}))}
                              placeholder={"https://website"+(i+1)+".com"}
                              style={{width:"100%",padding:"9px 13px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none",marginBottom:i===0?6:0}}/>
                          ))}
                        </div>
                        {/* Action buttons */}
                        <div style={{display:"flex",gap:10,justifyContent:"flex-end",paddingTop:4}}>
                          <button onClick={()=>setProfileEdit(false)} style={{padding:"10px 20px",background:"var(--surface2)",border:"1px solid var(--border2)",borderRadius:9,color:"var(--txt2)",fontSize:13,cursor:"pointer",fontWeight:600}}>Cancel</button>
                          <button onClick={saveProfile} disabled={profileSave}
                            style={{padding:"10px 24px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:9,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",gap:7,boxShadow:"0 4px 16px rgba(74,170,39,0.3)"}}>
                            {profileSave?<><Spin sz={13} c="#fff"/>Saving to Meta…</>:"💾 Save Profile"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ══ CRM Settings ══ */}
                <div style={{borderRadius:16,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden",boxShadow:"var(--shadow2)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,padding:"14px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)"}}>
                    <div style={{width:34,height:34,borderRadius:10,background:"var(--accentbg)",border:"1.5px solid var(--accent)33",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>⚙️</div>
                    <div>
                      <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>CRM Configuration</div>
                      <div style={{fontSize:11,color:"var(--txt2)"}}>Internal settings stored in your D1 database</div>
                    </div>
                  </div>
                  <div style={{padding:"18px",display:"flex",flexDirection:"column",gap:12}}>
                    <div className="laptop-form-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                      {[
                        {k:"crmBusinessName",l:"Business Name",   ph:"Tech 172",           icon:"🏢"},
                        {k:"crmContact",     l:"Support Contact", ph:"tech172chd@gmail.com",icon:"📧"},
                        {k:"followup_delay", l:"Follow-up Delay (hours)",ph:"24",           icon:"⏱️"},
                      ].map(f=>(
                        <div key={f.k} style={{gridColumn:f.k==="crmBusinessName"||f.k==="crmContact"?"auto":"auto"}}>
                          <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5,display:"flex",alignItems:"center",gap:4}}>
                            <span>{f.icon}</span>{f.l}
                          </label>
                          <input value={crmSettings[f.k]||""} onChange={e=>setCrmSettings(p=>({...p,[f.k]:e.target.value}))}
                            placeholder={f.ph}
                            style={{width:"100%",padding:"9px 13px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none"}}/>
                        </div>
                      ))}
                    </div>
                    {/* Auto-qualify toggle */}
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 14px",background:"var(--surface2)",borderRadius:10,border:"1.5px solid var(--border)"}}>
                      <div>
                        <div style={{fontSize:13,fontWeight:700,color:"var(--txt)",display:"flex",alignItems:"center",gap:6}}>🤖 Auto-qualify leads with AI</div>
                        <div style={{fontSize:11,color:"var(--txt3)",marginTop:2}}>Re-score every lead on each new incoming message</div>
                      </div>
                      <button onClick={()=>setCrmSettings(p=>({...p,auto_qualify:p.auto_qualify==="true"?"false":"true"}))}
                        style={{width:46,height:26,borderRadius:13,border:"none",cursor:"pointer",flexShrink:0,
                          background:crmSettings.auto_qualify==="true"?"var(--accent)":"var(--border2)",position:"relative",transition:"background .2s",boxShadow:crmSettings.auto_qualify==="true"?"0 2px 10px rgba(74,170,39,0.3)":"none"}}>
                        <div style={{width:20,height:20,borderRadius:"50%",background:"#fff",position:"absolute",top:3,transition:"left .2s cubic-bezier(.22,1,.36,1)",left:crmSettings.auto_qualify==="true"?23:3,boxShadow:"0 1px 4px rgba(0,0,0,0.2)"}}/>
                      </button>
                    </div>
                    <button onClick={async()=>{
                      try{
                        const r=await fetch(`${API}/crm-settings`,{method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},body:JSON.stringify(crmSettings)});
                        if(r.ok) notify("✅ CRM settings saved!");
                        else notify("Save failed","error");
                      }catch{notify("Save failed — check if worker is deployed","error");}
                    }} style={{padding:"11px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 14px rgba(74,170,39,0.28)"}}>
                      💾 Save CRM Settings
                    </button>
                  </div>
                </div>

                {/* ══ Meta Billing ══ */}
                <div style={{borderRadius:16,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden",boxShadow:"var(--shadow2)"}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"14px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:10}}>
                      <div style={{width:34,height:34,borderRadius:10,background:"rgba(24,119,242,0.10)",border:"1.5px solid rgba(24,119,242,0.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0}}>💳</div>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>Meta Billing & Payments</div>
                        <div style={{fontSize:11,color:"var(--txt2)"}}>WhatsApp Business conversation costs</div>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:7}}>
                      <button onClick={fetchBilling}
                        style={{padding:"6px 12px",background:"var(--surface)",border:"1px solid var(--border2)",borderRadius:8,color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer",display:"flex",alignItems:"center",gap:5}}>
                        {billingLoad?<Spin sz={10}/>:"↺"} Refresh
                      </button>
                      <a href="https://business.facebook.com/latest/billing_hub/accounts" target="_blank" rel="noreferrer"
                        style={{padding:"6px 14px",background:"rgba(24,119,242,0.08)",border:"1.5px solid rgba(24,119,242,0.22)",borderRadius:8,color:"#1877f2",fontSize:11,fontWeight:700,textDecoration:"none",display:"flex",alignItems:"center",gap:4}}>
                        Open Meta Billing ↗
                      </a>
                    </div>
                  </div>
                  <div style={{padding:"18px",display:"flex",flexDirection:"column",gap:12}}>
                    {/* Account info cards */}
                    <div className="laptop-3col" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:10}}>
                      {[
                        {icon:"🏢",l:"Business Account",v:billing?.waba?.name||"Tech 172"},
                        {icon:"💱",l:"Currency",         v:billing?.waba?.currency||"INR"},
                        {icon:"📋",l:"Templates",         v:(billing?.waba?.message_templates_count||"—")+" created"},
                      ].map(s=>(
                        <div key={s.l} style={{padding:"12px 14px",background:"var(--surface2)",borderRadius:10,border:"1.5px solid var(--border)"}}>
                          <div style={{fontSize:22,marginBottom:6}}>{s.icon}</div>
                          <div style={{fontSize:10,color:"var(--txt3)",fontWeight:600,marginBottom:2,textTransform:"uppercase",letterSpacing:.5}}>{s.l}</div>
                          <div style={{fontSize:13,fontWeight:700,color:"var(--txt)"}}>{s.v}</div>
                        </div>
                      ))}
                    </div>
                    {/* Pricing table */}
                    <div style={{background:"var(--accentbg)",borderRadius:12,padding:"14px 16px",border:"1px solid var(--accent)22"}}>
                      <div style={{fontSize:10,fontWeight:800,color:"var(--accent)",letterSpacing:.8,textTransform:"uppercase",marginBottom:10}}>💰 Meta WhatsApp Pricing — India</div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                        {[
                          {type:"Marketing",          rate:"₹0.82",  desc:"Campaigns & promotions",  color:"var(--red)"},
                          {type:"Utility",            rate:"₹0.12",  desc:"OTP, order updates",      color:"var(--accent2)"},
                          {type:"Authentication",     rate:"₹0.12",  desc:"Login OTPs",              color:"#0288d1"},
                          {type:"Service (Incoming)", rate:"Free ✓", desc:"Customer-initiated chats", color:"var(--accent)"},
                        ].map(p=>(
                          <div key={p.type} style={{padding:"10px 12px",background:"var(--surface2)",borderRadius:9,border:"1px solid var(--border)"}}>
                            <div style={{fontSize:11,fontWeight:600,color:"var(--txt)",marginBottom:2}}>{p.type}</div>
                            <div style={{fontSize:18,fontWeight:800,color:p.color,lineHeight:1.2}}>{p.rate}</div>
                            <div style={{fontSize:9,color:"var(--txt3)",marginTop:3}}>{p.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                    {/* Quick links */}
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                      {[
                        {icon:"💰",l:"Payment Activity",   url:"https://business.facebook.com/latest/billing_hub/accounts",   bg:"rgba(24,119,242,0.06)",border:"rgba(24,119,242,0.18)",color:"#1877f2"},
                        {icon:"📊",l:"Messaging Insights", url:"https://business.facebook.com/latest/whatsapp_manager/insights", bg:"var(--accentbg)",border:"var(--accent)22",color:"var(--accent)"},
                        {icon:"📋",l:"Manage Templates",   url:"https://business.facebook.com/latest/whatsapp_manager/message-templates", bg:"var(--surface2)",border:"var(--border)",color:"var(--txt)"},
                        {icon:"📞",l:"Phone Numbers",      url:"https://business.facebook.com/latest/whatsapp_manager/phone-numbers",    bg:"var(--surface2)",border:"var(--border)",color:"var(--txt)"},
                      ].map(l=>(
                        <a key={l.l} href={l.url} target="_blank" rel="noreferrer"
                          style={{display:"flex",alignItems:"center",gap:10,padding:"12px 14px",background:l.bg,borderRadius:10,border:"1.5px solid "+l.border,textDecoration:"none",color:l.color,fontSize:12,fontWeight:700,transition:"all .15s"}}>
                          <span style={{fontSize:20}}>{l.icon}</span>
                          <span>{l.l} ↗</span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                {/* ══ Danger Zone ══ */}
                <div style={{borderRadius:16,border:"1.5px solid rgba(239,68,68,0.22)",background:"rgba(239,68,68,0.02)",padding:"16px 18px"}}>
                  <div style={{fontSize:10,fontWeight:800,color:"#ef4444",letterSpacing:.8,textTransform:"uppercase",marginBottom:10}}>⚠️ Danger Zone</div>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 14px",borderRadius:10,border:"1px solid rgba(239,68,68,0.12)",background:"rgba(239,68,68,0.03)"}}>
                    <div>
                      <div style={{fontSize:13,fontWeight:600,color:"var(--txt)"}}>Sign out of CRM</div>
                      <div style={{fontSize:11,color:"var(--txt3)",marginTop:2}}>Clears local session — you'll need your access key to log back in</div>
                    </div>
                    <button onClick={onLogout} style={{padding:"9px 20px",background:"rgba(239,68,68,0.07)",border:"1.5px solid rgba(239,68,68,0.25)",borderRadius:9,color:"#ef4444",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                      🚪 Logout
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ═════ AUTO REMINDERS PAGE ═════ */}
          {page==="reminders"&&(
            <div className="page-scroll-all" style={{flex:1,overflowY:"auto",background:"var(--bg2)",animation:"pageIn .22s cubic-bezier(.22,1,.36,1) both"}}>
              <div style={{maxWidth:820,margin:"0 auto",padding:"22px 20px 60px",display:"flex",flexDirection:"column",gap:14}}>

                {/* Header */}
                <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:4}}>
                  <div>
                    <div style={{fontSize:20,fontWeight:800,color:"var(--txt)",letterSpacing:-.5}}>🔔 AI Auto Reminders</div>
                    <div style={{fontSize:12,color:"var(--txt2)",marginTop:3}}>AI monitors leads and sends intelligent follow-ups based on status × time</div>
                  </div>
                  <div style={{display:"flex",gap:8,alignItems:"center"}}>
                    <button onClick={fetchReminders} style={{padding:"7px 12px",background:"var(--surface2)",border:"1px solid var(--border2)",borderRadius:8,color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                      {remLoad?<Spin sz={10}/>:"↺"} Refresh
                    </button>
                    <button onClick={runRemindersNow} disabled={remRunning||remSettings.remind_enabled!=="true"}
                      style={{padding:"9px 18px",background:remSettings.remind_enabled==="true"?"linear-gradient(135deg,var(--accent),var(--accent2))":"var(--surface2)",
                        border:"none",borderRadius:9,color:remSettings.remind_enabled==="true"?"#fff":"var(--txt3)",
                        fontSize:12,fontWeight:700,cursor:remSettings.remind_enabled==="true"?"pointer":"not-allowed",
                        display:"flex",alignItems:"center",gap:7,boxShadow:remSettings.remind_enabled==="true"?"0 4px 16px rgba(74,170,39,0.3)":"none"}}>
                      {remRunning?<><Spin sz={12} c="#fff"/>Sending…</>:"🚀 Run Reminders Now"}
                    </button>
                  </div>
                </div>

                {/* ══════ SYSTEM STATUS — diagnostic indicator ══════ */}
                {remHealth && (() => {
                  const overall = remHealth.overall || "warn";
                  const palette = {
                    ok:    { fg:"var(--accent)", bg:"rgba(74,170,39,0.06)",  border:"rgba(74,170,39,0.35)", ico:"✓" },
                    warn:  { fg:"#fbbf24",       bg:"rgba(251,191,36,0.06)",  border:"rgba(251,191,36,0.35)", ico:"⚠" },
                    error: { fg:"var(--red)",    bg:"rgba(255,107,138,0.06)", border:"rgba(255,107,138,0.4)", ico:"✕" },
                  };
                  const p = palette[overall];
                  const checks = remHealth.checks || [];
                  return (
                    <div style={{borderRadius:14,border:"1.5px solid "+p.border,background:p.bg,overflow:"hidden"}}>
                      {/* Banner */}
                      <div style={{padding:"12px 18px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
                        <div style={{width:36,height:36,borderRadius:10,background:p.fg+"22",border:"1px solid "+p.fg+"55",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,color:p.fg,fontWeight:900,fontSize:18}}>
                          {p.ico}
                        </div>
                        <div style={{flex:1,minWidth:200}}>
                          <div style={{fontSize:13,fontWeight:800,color:p.fg,letterSpacing:.3,textTransform:"uppercase"}}>
                            {overall === "ok" ? "System OK" : overall === "warn" ? "System Working — with warnings" : "Action Required"}
                          </div>
                          <div style={{fontSize:11,color:"var(--txt2)",marginTop:2,lineHeight:1.5}}>{remHealth.message}</div>
                        </div>
                        <button onClick={fetchReminders}
                          style={{padding:"6px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--txt2)",fontSize:10,fontWeight:700,cursor:"pointer",flexShrink:0}}>
                          ↺ Re-check
                        </button>
                      </div>
                      {/* Check rows */}
                      <div style={{padding:"6px 0"}}>
                        {checks.map((c,i)=>{
                          const cp = palette[c.status] || palette.warn;
                          return (
                            <div key={i} style={{display:"flex",alignItems:"flex-start",gap:10,padding:"9px 18px",borderTop: i>0 ? "1px solid var(--border)" : "none"}}>
                              <span style={{width:20,height:20,borderRadius:"50%",background:cp.fg+"22",border:"1px solid "+cp.fg+"55",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:900,color:cp.fg,flexShrink:0,marginTop:1}}>
                                {cp.ico}
                              </span>
                              <div style={{flex:1,minWidth:0}}>
                                <div style={{fontSize:12,fontWeight:700,color:"var(--txt)",marginBottom:2}}>{c.label}</div>
                                <div style={{fontSize:11,color:c.status==="error"?"var(--red)":c.status==="warn"?"var(--txt2)":"var(--txt2)",lineHeight:1.55,wordBreak:"break-word"}}>{c.detail}</div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Master toggle */}
                <div style={{padding:"14px 18px",background:remSettings.remind_enabled==="true"?"var(--accentbg)":"var(--surface2)",border:"1.5px solid "+(remSettings.remind_enabled==="true"?"var(--accent)44":"var(--border2)"),borderRadius:14,display:"flex",alignItems:"center",justifyContent:"space-between",transition:"all .2s"}}>
                  <div>
                    <div style={{fontSize:14,fontWeight:800,color:"var(--txt)",display:"flex",alignItems:"center",gap:8}}>
                      🤖 Auto Reminders
                      <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:6,
                        background:remSettings.remind_enabled==="true"?"var(--accent)":"var(--border2)",
                        color:remSettings.remind_enabled==="true"?"#fff":"var(--txt3)",textTransform:"uppercase",letterSpacing:.5}}>
                        {remSettings.remind_enabled==="true"?"ACTIVE":"DISABLED"}
                      </span>
                    </div>
                    <div style={{fontSize:11,color:"var(--txt2)",marginTop:3}}>AI generates and sends personalized messages automatically via cron (every hour)</div>
                  </div>
                  <button onClick={()=>{
                    const next = remSettings.remind_enabled==="true"?"false":"true";
                    setRemSettings(p=>({...p,remind_enabled:next}));
                    fetch(`${API}/auto-reminders`,{method:"POST",headers:{"Content-Type":"application/json","X-Access-Key":ak},body:JSON.stringify({remind_enabled:next})})
                      .then(()=>notify(next==="true"?"✅ Auto reminders ENABLED":"🔕 Auto reminders disabled"));
                  }} style={{width:52,height:28,borderRadius:14,border:"none",cursor:"pointer",flexShrink:0,
                    background:remSettings.remind_enabled==="true"?"var(--accent)":"var(--border2)",
                    position:"relative",transition:"background .25s",boxShadow:remSettings.remind_enabled==="true"?"0 2px 12px rgba(74,170,39,0.4)":"none"}}>
                    <div style={{width:22,height:22,borderRadius:"50%",background:"#fff",position:"absolute",top:3,transition:"left .25s cubic-bezier(.22,1,.36,1)",
                      left:remSettings.remind_enabled==="true"?27:3,boxShadow:"0 1px 4px rgba(0,0,0,0.25)"}}/>
                  </button>
                </div>

                {/* ── Queue Preview — 2 active + 1 disabled ── */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                  {/* COLD — Re-engagement */}
                  <div style={{padding:"12px 10px",borderRadius:14,border:"1.5px solid #90caf944",background:"rgba(144,202,249,0.08)",display:"flex",flexDirection:"column",gap:6,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <span style={{fontSize:18}}>❄️</span>
                      <div style={{fontSize:24,fontWeight:900,color:"#90caf9",lineHeight:1}}>{remQueue.cold}</div>
                    </div>
                    <div style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>Cold</div>
                    <div style={{fontSize:9,color:"var(--txt3)"}}>Inactive 7+ days</div>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span style={{fontSize:9,color:"var(--txt2)",fontWeight:600}}>Every</span>
                      <input type="number" min="1" max="30" value={remSettings.cold_days} onChange={e=>setRemSettings(p=>({...p,cold_days:e.target.value}))}
                        style={{width:40,padding:"3px 6px",borderRadius:6,border:"1px solid #90caf944",background:"var(--surface2)",color:"var(--txt)",fontSize:12,fontWeight:700,textAlign:"center",outline:"none"}}/>
                      <span style={{fontSize:9,color:"var(--txt2)",fontWeight:600}}>days</span>
                    </div>
                  </div>

                  {/* WARM — Push to close (moved up from HOT) */}
                  <div style={{padding:"12px 10px",borderRadius:14,border:"1.5px solid #ffb74d44",background:"rgba(255,183,77,0.08)",display:"flex",flexDirection:"column",gap:6,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <span style={{fontSize:18}}>🌡️</span>
                      <div style={{fontSize:24,fontWeight:900,color:"#ffb74d",lineHeight:1}}>{remQueue.warm}</div>
                    </div>
                    <div style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>Warm</div>
                    <div style={{fontSize:9,color:"var(--txt3)"}}>Needs a push to close</div>
                    <div style={{display:"flex",alignItems:"center",gap:4}}>
                      <span style={{fontSize:9,color:"var(--txt2)",fontWeight:600}}>Every</span>
                      <input type="number" min="1" max="30" value={remSettings.warm_days} onChange={e=>setRemSettings(p=>({...p,warm_days:e.target.value}))}
                        style={{width:40,padding:"3px 6px",borderRadius:6,border:"1px solid #ffb74d44",background:"var(--surface2)",color:"var(--txt)",fontSize:12,fontWeight:700,textAlign:"center",outline:"none"}}/>
                      <span style={{fontSize:9,color:"var(--txt2)",fontWeight:600}}>days</span>
                    </div>
                  </div>

                  {/* HOT — DISABLED, handled by sales team */}
                  <div style={{padding:"12px 10px",borderRadius:14,border:"1.5px solid rgba(255,107,138,0.2)",background:"rgba(255,107,138,0.04)",display:"flex",flexDirection:"column",gap:6,minWidth:0,opacity:.7}}>
                    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <span style={{fontSize:18}}>🔥</span>
                      <span style={{fontSize:9,fontWeight:700,padding:"2px 7px",borderRadius:100,background:"rgba(255,107,138,0.1)",color:"var(--red)",border:"1px solid rgba(255,107,138,0.2)"}}>MANUAL</span>
                    </div>
                    <div style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>Hot</div>
                    <div style={{fontSize:9,color:"var(--txt3)",lineHeight:1.5}}>Handled by sales team via instant WhatsApp alerts</div>
                    <div style={{fontSize:9,color:"var(--red)",fontWeight:600}}>🔔 See People → Hot Alerts</div>
                  </div>
                </div>

                {/* ── How it works ── */}
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:10}}>
                  {[
                    {icon:"❄️",tag:"COLD",day:remSettings.cold_days+"d",color:"#90caf9",
                      strategy:"Re-engagement",
                      msg:"AI sends a warm, friendly message asking if they still need help. References their industry. Ends with an open question.",
                      prompt:"e.g. Hi! It's been a while — we've helped pharma companies 3x their demo bookings. Still interested?"},
                    {icon:"🌡️",tag:"WARM",day:remSettings.warm_days+"d",color:"#ffb74d",
                      strategy:"Push to Close",
                      msg:"AI creates urgency — references their budget, city, demo. Direct CTA to confirm, pay, book, or call. No soft questions.",
                      prompt:"e.g. Your franchise slot for Chandigarh is open! Most partners close within 48hrs. Shall we confirm now? 🔥"},
                  ].map(s=>(
                    <div key={s.tag} style={{padding:"14px",borderRadius:12,border:"1px solid var(--border)",background:"var(--surface2)"}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                        <span style={{fontSize:16}}>{s.icon}</span>
                        <span style={{fontSize:11,fontWeight:800,color:s.color,letterSpacing:.5}}>{s.tag}</span>
                        <span style={{fontSize:9,color:"var(--txt3)",marginLeft:"auto",fontWeight:600}}>Every {s.day}</span>
                      </div>
                      <div style={{fontSize:11,fontWeight:700,color:"var(--txt)",marginBottom:4}}>{s.strategy}</div>
                      <div style={{fontSize:10,color:"var(--txt2)",lineHeight:1.5,marginBottom:8}}>{s.msg}</div>
                      <div style={{fontSize:9,color:s.color,background:s.color+"10",padding:"5px 8px",borderRadius:6,lineHeight:1.5,fontStyle:"italic"}}>{s.prompt}</div>
                    </div>
                  ))}
                  {/* HOT — manual card */}
                  <div style={{padding:"14px",borderRadius:12,border:"1px solid rgba(255,107,138,0.2)",background:"rgba(255,107,138,0.04)"}}>
                    <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:8}}>
                      <span style={{fontSize:16}}>🔥</span>
                      <span style={{fontSize:11,fontWeight:800,color:"var(--red)",letterSpacing:.5}}>HOT</span>
                      <span style={{fontSize:9,padding:"2px 8px",borderRadius:100,background:"rgba(255,107,138,0.1)",color:"var(--red)",marginLeft:"auto",fontWeight:700}}>NO AUTO REMINDERS</span>
                    </div>
                    <div style={{fontSize:11,fontWeight:700,color:"var(--txt)",marginBottom:4}}>Handled by Sales Team</div>
                    <div style={{fontSize:10,color:"var(--txt2)",lineHeight:1.5,marginBottom:8}}>Hot leads get instant WhatsApp alerts sent directly to your sales team via round-robin. The rep calls them personally — no AI messages needed.</div>
                    <div style={{fontSize:9,color:"var(--red)",background:"rgba(255,107,138,0.08)",padding:"5px 8px",borderRadius:6,lineHeight:1.5,fontStyle:"italic"}}>📱 Set up your team → People → Hot Lead Alerts</div>
                  </div>
                </div>

                {/* ══════ TEMPLATE SETUP — CRITICAL for re-engagement outside 24h window ══════ */}
                <div style={{borderRadius:14,border:"1.5px solid rgba(167,139,250,0.3)",background:"rgba(167,139,250,0.05)",overflow:"hidden"}}>
                  <div style={{padding:"12px 18px",borderBottom:"1px solid var(--border)",background:"rgba(167,139,250,0.08)",display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:18}}>📨</span>
                    <div style={{flex:1}}>
                      <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>Re-engagement Templates</div>
                      <div style={{fontSize:11,color:"var(--txt2)",marginTop:1}}>WhatsApp blocks free-form messages after 24h silence. Templates work 24×7 but cost per send.</div>
                    </div>
                  </div>
                  <div style={{padding:"16px 18px",display:"flex",flexDirection:"column",gap:14}}>
                    {/* Helpful explanation */}
                    <div style={{padding:"10px 12px",background:"rgba(96,165,250,0.06)",border:"1px solid rgba(96,165,250,0.18)",borderRadius:8,fontSize:11,color:"var(--txt2)",lineHeight:1.65}}>
                      <strong style={{color:"var(--blue)"}}>How sending works:</strong> If a lead replied within the last 24 hours, we send personalised AI text (free). If outside that window, we send the template you pick here (costs ~₹{(remInsights?.template_cost_inr||0.8).toFixed(2)}/send via Meta). Approved templates only.
                    </div>

                    {/* Cold template picker */}
                    <div>
                      <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:6,display:"block"}}>❄️ Cold Template (7d+ silence)</label>
                      {remTemplates.length === 0 ? (
                        <div style={{padding:"10px 12px",background:"rgba(255,107,138,0.06)",border:"1px solid rgba(255,107,138,0.2)",borderRadius:8,fontSize:11,color:"var(--red)",lineHeight:1.5}}>
                          ⚠ No APPROVED templates found. Go to <strong>Templates</strong> page → create and submit a re-engagement template to Meta. Until then, cold reminders cannot be sent.
                        </div>
                      ) : (
                        <div className="laptop-form-grid" style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:8}}>
                          <select value={remSettings.cold_template} onChange={e=>setRemSettings(p=>({...p,cold_template:e.target.value}))}
                            style={{padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:600,outline:"none"}}>
                            <option value="">— Select template —</option>
                            {remTemplates.map(t => (
                              <option key={t.name+t.language} value={t.name}>{t.name} ({t.category||"?"})</option>
                            ))}
                          </select>
                          <select value={remSettings.cold_template_lang} onChange={e=>setRemSettings(p=>({...p,cold_template_lang:e.target.value}))}
                            style={{padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:600,outline:"none"}}>
                            <option value="en">en</option>
                            <option value="en_US">en_US</option>
                            <option value="en_GB">en_GB</option>
                            <option value="hi">hi</option>
                            <option value="hi_IN">hi_IN</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Warm template picker */}
                    <div>
                      <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:6,display:"block"}}>🌡️ Warm Template (3d+ silence)</label>
                      {remTemplates.length === 0 ? (
                        <div style={{padding:"10px 12px",background:"rgba(255,107,138,0.06)",border:"1px solid rgba(255,107,138,0.2)",borderRadius:8,fontSize:11,color:"var(--red)",lineHeight:1.5}}>
                          ⚠ No APPROVED templates available.
                        </div>
                      ) : (
                        <div className="laptop-form-grid" style={{display:"grid",gridTemplateColumns:"2fr 1fr",gap:8}}>
                          <select value={remSettings.warm_template} onChange={e=>setRemSettings(p=>({...p,warm_template:e.target.value}))}
                            style={{padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:600,outline:"none"}}>
                            <option value="">— Select template —</option>
                            {remTemplates.map(t => (
                              <option key={t.name+t.language} value={t.name}>{t.name} ({t.category||"?"})</option>
                            ))}
                          </select>
                          <select value={remSettings.warm_template_lang} onChange={e=>setRemSettings(p=>({...p,warm_template_lang:e.target.value}))}
                            style={{padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:600,outline:"none"}}>
                            <option value="en">en</option>
                            <option value="en_US">en_US</option>
                            <option value="en_GB">en_GB</option>
                            <option value="hi">hi</option>
                            <option value="hi_IN">hi_IN</option>
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Daily caps */}
                    <div className="laptop-form-grid" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:4}}>
                      <div>
                        <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:5,display:"block"}}>Cold daily limit</label>
                        <input type="number" min="0" max="1000" value={remSettings.cold_daily_cap}
                          onChange={e=>setRemSettings(p=>({...p,cold_daily_cap:e.target.value}))}
                          style={{width:"100%",padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:700,textAlign:"center",outline:"none",boxSizing:"border-box"}}/>
                        <div style={{fontSize:9,color:"var(--txt3)",marginTop:3,textAlign:"center"}}>~₹{(parseFloat(remSettings.cold_daily_cap||"0") * (remInsights?.template_cost_inr||0.8)).toFixed(0)}/day max</div>
                      </div>
                      <div>
                        <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:5,display:"block"}}>Warm daily limit</label>
                        <input type="number" min="0" max="1000" value={remSettings.warm_daily_cap}
                          onChange={e=>setRemSettings(p=>({...p,warm_daily_cap:e.target.value}))}
                          style={{width:"100%",padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,fontWeight:700,textAlign:"center",outline:"none",boxSizing:"border-box"}}/>
                        <div style={{fontSize:9,color:"var(--txt3)",marginTop:3,textAlign:"center"}}>~₹{(parseFloat(remSettings.warm_daily_cap||"0") * (remInsights?.template_cost_inr||0.8)).toFixed(0)}/day max</div>
                      </div>
                    </div>

                    {/* Header media URLs — only shown when selected template has image/video/doc header */}
                    {[
                      {tag:"cold", label:"❄️ Cold", tplName: remSettings.cold_template},
                      {tag:"warm", label:"🌡️ Warm", tplName: remSettings.warm_template},
                    ].map(({tag,label,tplName})=>{
                      const tplObj = remTemplates.find(t=>t.name===tplName);
                      if(!tplObj || !tplObj.headerFormat || tplObj.headerFormat==="TEXT") return null;
                      const urlKey = `${tplName}_header_url`;
                      return (
                        <div key={tag} style={{marginTop:8,padding:"10px 12px",borderRadius:9,border:"1.5px solid var(--accent)",background:"var(--accentbg)"}}>
                          <div style={{fontSize:10,fontWeight:700,color:"var(--accent)",marginBottom:6}}>
                            📎 {label} template has a {tplObj.headerFormat.toLowerCase()} header — paste a public link
                          </div>
                          <input
                            type="text"
                            value={remSettings[urlKey]||""}
                            onChange={e=>setRemSettings(p=>({...p,[urlKey]:e.target.value}))}
                            placeholder={`https://example.com/your-file.${tplObj.headerFormat==="IMAGE"?"jpg":tplObj.headerFormat==="VIDEO"?"mp4":"pdf"}`}
                            style={{width:"100%",boxSizing:"border-box",padding:"8px 10px",borderRadius:7,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}
                          />
                          <div style={{fontSize:9,color:"var(--txt3)",marginTop:4}}>Must be publicly accessible (no login). Saved as AI setting key: <code>{urlKey}</code></div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ══════ REMINDER INSIGHTS — daily breakdown & errors ══════ */}
                {remInsights && (
                  <div style={{borderRadius:14,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden"}}>
                    <div style={{padding:"12px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <span style={{fontSize:16}}>📊</span>
                        <div>
                          <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>Reminder Insights</div>
                          <div style={{fontSize:11,color:"var(--txt2)"}}>Today vs yesterday · 7-day rolling stats</div>
                        </div>
                      </div>
                    </div>
                    <div style={{padding:"16px 18px",display:"flex",flexDirection:"column",gap:14}}>
                      {/* Today stat row */}
                      <div>
                        <div style={{fontSize:10,fontWeight:700,color:"var(--accent)",letterSpacing:.6,textTransform:"uppercase",marginBottom:8}}>Today</div>
                        <div className="stat-tiles-4" style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8}}>
                          {[
                            { l:"❄️ Cold sent",  v: remInsights.breakdown?.today?.cold?.sent || 0,    color:"#90caf9" },
                            { l:"🌡️ Warm sent",  v: remInsights.breakdown?.today?.warm?.sent || 0,    color:"#ffb74d" },
                            { l:"⚠ Failed",      v: remInsights.breakdown?.today?.totals?.failed || 0,color:"var(--red)" },
                            { l:"₹ Spent (est)", v: "₹" + (remInsights.breakdown?.today?.totals?.est_cost_inr || 0).toFixed(0), color:"var(--accent)" },
                          ].map((s,i)=>(
                            <div key={i} style={{padding:"10px 8px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)",textAlign:"center"}}>
                              <div style={{fontSize:18,fontWeight:900,color:s.color,lineHeight:1,marginBottom:4}}>{s.v}</div>
                              <div style={{fontSize:9,color:"var(--txt2)",fontWeight:600}}>{s.l}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Yesterday + 7d + 30d compact row */}
                      <div className="laptop-3col" style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                        {[
                          { label:"Yesterday", k:"yesterday" },
                          { label:"7-day",     k:"week" },
                          { label:"30-day",    k:"month" },
                        ].map(w => {
                          const T = remInsights.breakdown?.[w.k]?.totals || {sent:0,failed:0,templates:0,text:0,est_cost_inr:0};
                          return (
                            <div key={w.k} style={{padding:"10px 12px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)"}}>
                              <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:6}}>{w.label}</div>
                              <div style={{fontSize:16,fontWeight:900,color:"var(--txt)",lineHeight:1,marginBottom:6}}>{T.sent}</div>
                              <div style={{fontSize:9,color:"var(--txt2)",lineHeight:1.4}}>
                                {T.templates} tpl · {T.text} text<br/>
                                <span style={{color:"var(--accent)"}}>₹{(T.est_cost_inr||0).toFixed(0)} est</span> · <span style={{color:T.failed>0?"var(--red)":"var(--txt3)"}}>{T.failed} failed</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Reply conversion */}
                      {remInsights.conversion && (Object.keys(remInsights.conversion).length > 0) && (
                        <div>
                          <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:6}}>Reply rate (14-day)</div>
                          <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                            {Object.entries(remInsights.conversion).map(([tag,c])=>(
                              <div key={tag} style={{flex:"1 1 140px",padding:"10px 12px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)"}}>
                                <div style={{fontSize:10,fontWeight:700,color:tag==="cold"?"#90caf9":"#ffb74d",letterSpacing:.6,textTransform:"uppercase",marginBottom:4}}>{tag}</div>
                                <div style={{fontSize:20,fontWeight:900,color:"var(--txt)",lineHeight:1}}>{c.rate}%</div>
                                <div style={{fontSize:10,color:"var(--txt2)",marginTop:3}}>{c.replied} replied / {c.sent} sent</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Top errors */}
                      {remInsights.top_errors && remInsights.top_errors.length > 0 && (
                        <div>
                          <div style={{fontSize:10,fontWeight:700,color:"var(--red)",letterSpacing:.6,textTransform:"uppercase",marginBottom:6}}>Top Errors (7d)</div>
                          <div style={{display:"flex",flexDirection:"column",gap:4}}>
                            {remInsights.top_errors.map((e,i)=>(
                              <div key={i} style={{display:"flex",alignItems:"center",gap:8,padding:"8px 10px",background:"rgba(255,107,138,0.06)",border:"1px solid rgba(255,107,138,0.18)",borderRadius:8,fontSize:11,flexWrap:"wrap"}}>
                                <span style={{fontWeight:800,color:"var(--red)",minWidth:60}}>×{e.c}</span>
                                <span style={{fontWeight:700,color:"var(--txt)",minWidth:80}}>{e.code || "(unknown)"}</span>
                                <span style={{color:"var(--txt2)",flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{e.sample}</span>
                              </div>
                            ))}
                          </div>
                          <div style={{fontSize:10,color:"var(--txt3)",marginTop:6,lineHeight:1.5}}>
                            Common: <strong>131026</strong> = 24h window closed (template needed) · <strong>132001</strong> = template missing/not approved · <strong>131047</strong> = re-engagement blocked
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── Custom Prompts ── */}
                <div style={{borderRadius:14,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden"}}>
                  <div style={{padding:"12px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)",display:"flex",alignItems:"center",gap:8}}>
                    <span style={{fontSize:16}}>✏️</span>
                    <div>
                      <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>Custom AI Instructions (Optional)</div>
                      <div style={{fontSize:11,color:"var(--txt2)"}}>Customize what AI says for each lead type — leave blank for smart defaults</div>
                    </div>
                  </div>
                  <div style={{padding:"16px 18px",display:"flex",flexDirection:"column",gap:12}}>
                    {[
                      {k:"cold_prompt",l:"❄️ Cold Lead Instructions",ph:"e.g. Always mention our Pharma franchise. Ask about their city. Mention ₹30k/month potential."},
                      {k:"warm_prompt",l:"🌡️ Warm Lead Instructions (Push to Close)",ph:"e.g. Create urgency. Mention limited slots. Push for payment link, call booking, or demo confirmation. Be direct."},
                    ].map(f=>(
                      <div key={f.k}>
                        <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.6,textTransform:"uppercase",marginBottom:5,display:"block"}}>{f.l}</label>
                        <textarea value={remSettings[f.k]} onChange={e=>setRemSettings(p=>({...p,[f.k]:e.target.value}))}
                          placeholder={f.ph} rows={2}
                          style={{width:"100%",padding:"9px 12px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
                      </div>
                    ))}
                    <button onClick={saveRemSettings}
                      style={{padding:"11px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:10,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 14px rgba(74,170,39,0.28)"}}>
                      💾 Save Reminder Settings
                    </button>
                  </div>
                </div>

                {/* ── Activity Log ── */}
                <div style={{borderRadius:14,border:"1.5px solid var(--border2)",background:"var(--surface3)",overflow:"hidden"}}>
                  <div style={{padding:"12px 18px",borderBottom:"1px solid var(--border)",background:"var(--surface2)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:16}}>📋</span>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>Reminder Activity Log</div>
                        <div style={{fontSize:11,color:"var(--txt2)"}}>{remLog.length} recent sends</div>
                      </div>
                    </div>
                    <button onClick={fetchReminders} style={{padding:"5px 11px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:7,color:"var(--txt2)",fontSize:10,fontWeight:600,cursor:"pointer"}}>
                      ↺ Refresh
                    </button>
                  </div>
                  <div style={{maxHeight:360,overflowY:"auto"}}>
                    {remLog.length===0&&(
                      <div style={{padding:"32px",textAlign:"center",color:"var(--txt3)",fontSize:12}}>
                        No reminders sent yet. Enable auto reminders and click "Run Now" to start.
                      </div>
                    )}
                    {remLog.map((l,i)=>{
                      const tagColors={cold:"#90caf9",warm:"#ffb74d",hot:"#ef5350"};
                      const tagColor = tagColors[l.tag]||"var(--txt3)";
                      const sentAgo  = l.sent_at ? new Date(l.sent_at).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}) : "";
                      const isTpl    = l.channel === "template";
                      const statusColor = l.status==="sent" ? "var(--accent)" : l.status==="skipped" ? "var(--amber)" : "var(--red)";
                      const statusLabel = l.status==="sent" ? "✓ Sent" : l.status==="skipped" ? "⊘ Skipped" : "✕ Failed";
                      return(
                        <div key={l.id||i} style={{display:"flex",alignItems:"flex-start",gap:12,padding:"11px 18px",borderBottom:"1px solid var(--border)",background:i%2===0?"transparent":"var(--surface)"}}>
                          {/* Tag badge */}
                          <div style={{width:32,height:32,borderRadius:8,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:tagColor+"15",border:"1px solid "+tagColor+"44"}}>
                            <span style={{fontSize:14}}>{l.tag==="cold"?"❄️":l.tag==="warm"?"🌡️":"🔥"}</span>
                          </div>
                          <div style={{flex:1,minWidth:0}}>
                            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:3,flexWrap:"wrap"}}>
                              <span style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>{l.name||l.phone}</span>
                              <span style={{fontSize:8,fontWeight:700,padding:"1px 6px",borderRadius:4,background:tagColor+"18",color:tagColor,border:"1px solid "+tagColor+"33",textTransform:"uppercase",letterSpacing:.4}}>{l.tag}</span>
                              {l.channel && (
                                <span style={{fontSize:8,fontWeight:700,padding:"1px 6px",borderRadius:4,background:isTpl?"rgba(167,139,250,0.15)":"rgba(96,165,250,0.15)",color:isTpl?"#a78bfa":"#60a5fa",border:"1px solid "+(isTpl?"rgba(167,139,250,0.3)":"rgba(96,165,250,0.3)"),textTransform:"uppercase",letterSpacing:.4}}>
                                  {isTpl ? "TEMPLATE" : "TEXT"}
                                </span>
                              )}
                              {l.error_code && (
                                <span style={{fontSize:8,fontWeight:700,padding:"1px 6px",borderRadius:4,background:"rgba(255,107,138,0.12)",color:"var(--red)",border:"1px solid rgba(255,107,138,0.3)",fontFamily:"monospace"}}>{l.error_code}</span>
                              )}
                              <span style={{fontSize:9,color:statusColor,fontWeight:600,marginLeft:"auto",flexShrink:0}}>{statusLabel}</span>
                            </div>
                            <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{l.message||"—"}</div>
                            <div style={{fontSize:9,color:"var(--txt3)",marginTop:2}}>{sentAgo} · {l.phone}{l.template_name?" · tpl: "+l.template_name:""}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ── Cron setup note ── */}
                <div style={{padding:"12px 16px",background:"rgba(24,119,242,0.06)",borderRadius:10,border:"1px solid rgba(24,119,242,0.15)",fontSize:11,color:"#1877f2",lineHeight:1.6}}>
                  <strong>⏱️ Cron Setup:</strong> Add <code style={{background:"rgba(24,119,242,0.1)",padding:"1px 5px",borderRadius:4,fontSize:10,fontFamily:"monospace"}}>crons = ["0 * * * *"]</code> to your <code style={{background:"rgba(24,119,242,0.1)",padding:"1px 5px",borderRadius:4,fontSize:10,fontFamily:"monospace"}}>wrangler.toml</code> to run every hour automatically. Without cron, use "Run Now" to trigger manually.
                </div>

              </div>
            </div>
          )}

        </div>
      </div>

      {/* 📊 CAMPAIGN DOCK — sits in normal flow, pushes content up */}
      <div style={{
        flexShrink:0,
        borderTop: cSt==="idle" ? "1px solid var(--border)" : "1px solid var(--accent)33",
        background:"var(--glass)",
        backdropFilter:"blur(20px)",
        WebkitBackdropFilter:"blur(20px)",
        transition:"all .3s ease",
      }}>
        {/* Thin progress track — always visible */}
        <div style={{height:3,background:"var(--surface2)",overflow:"hidden"}}>
          <div style={{
            height:"100%",
            width: cSt==="idle" ? "0%" : cProg+"%",
            background: cSt==="done"
              ? (cErr>0 ? "#dc2626" : "#16a34a")
              : "var(--accent)",
            transition:"width .5s ease",
          }}/>
        </div>
        {/* Detail row — only when campaign active */}
        {cSt!=="idle"&&(
          <div style={{display:"flex",alignItems:"center",gap:14,padding:"8px 24px"}}>
            {/* Status icon */}
            <div style={{
              width:34,height:34,borderRadius:"50%",flexShrink:0,
              display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,
              background:cSt==="done"?(cErr>0?"var(--redbg)":"var(--greenbg)"):"var(--accentbg)",
              boxShadow:cSt==="done"?(cErr>0?"0 0 12px rgba(248,113,113,0.4)":"0 0 12px rgba(74,222,128,0.4)"):"0 0 12px rgba(74,222,128,0.3)"
            }}>
              {cSt==="running"?<Spin sz={16} c="var(--accent)"/>:cErr>0?"⚠️":"✅"}
            </div>
            {/* Progress + text */}
            <div style={{flex:1,minWidth:0}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                <span style={{fontSize:12,fontWeight:700,color:cSt==="done"?(cErr>0?"var(--red)":"var(--green)"):"var(--accent)"}}>
                  {cSt==="running"
                    ? "Sending "+cSent+" of "+cTot+"..."
                    : cErr>0 ? "Done — "+cSent+" sent, "+cErr+" failed"
                    : "All "+cSent+" messages delivered!"}
                </span>
                <span style={{fontSize:11,fontWeight:700,color:"var(--txt2)",flexShrink:0,marginLeft:12}}>{cProg}%</span>
              </div>
              <div style={{height:5,background:"var(--surface3)",borderRadius:3,overflow:"hidden"}}>
                <div style={{
                  height:"100%",borderRadius:3,
                  width:cProg+"%",
                  transition:"width .5s ease",
                  background:cSt==="done"?(cErr>0?"#dc2626":"#16a34a"):"var(--accent)",
                  boxShadow:cSt==="running"?"0 0 8px rgba(74,222,128,0.4)":"none"
                }}/>
              </div>
              {cSt==="running"&&<div style={{fontSize:9,color:"var(--txt2)",marginTop:2}}>
                ✓ {cSent} sent {cErr>0&&"· ✕ "+cErr+" failed"} · {cTot-cSent-cErr} remaining
              </div>}
            </div>
            {/* Buttons */}
            <div style={{display:"flex",gap:8,flexShrink:0}}>
              {cSt==="running"&&(
                <button onClick={()=>setPage("campaigns")} style={{padding:"6px 12px",background:"var(--accentbg)",border:"1px solid var(--accent)44",borderRadius:8,color:"var(--accent)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                  View Details
                </button>
              )}
              {cSt==="done"&&(
                <button onClick={downloadCampReport} style={{padding:"6px 12px",background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:8,color:"var(--txt)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                  Report
                </button>
              )}
              {cSt==="done"&&(
                <button onClick={resetCamp} style={{padding:"6px 14px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:8,color:"#fff",fontSize:11,fontWeight:700,cursor:"pointer"}}>
                  New Campaign
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ═══ MOBILE BOTTOM NAV ═══ */}
      <div className="m-nav" style={{
        background:"var(--glass)",backdropFilter:"blur(32px)",WebkitBackdropFilter:"blur(32px)",
        borderTop:"1px solid var(--border)",flexShrink:0,zIndex:50,
        boxShadow:"0 -8px 32px rgba(0,0,0,0.22)",position:"relative",
      }}>
        <div className="m-nav-inner" style={{display:"flex",alignItems:"stretch",height:58}}>
          {[
            {id:"inbox",       icon:"inbox", label:"Chats",    badge:totalUnread},
            {id:"contacts",    icon:"contacts", label:"Leads",    badge:0},
            {id:"m_analytics", icon:"analytics", label:"Stats",    badge:0},
            {id:"campaigns",   icon:"campaigns", label:"Send",     badge:0},
            {id:"__more",      icon:"more",  label:"More",     badge:0},
          ].map(n=>{
            const isMore = n.id==="__more";
            const active = isMore ? showMobileMore : page===n.id;
            return(
              <button key={n.id}
                onClick={()=>{
                  if(isMore){ setShowMobileMore(p=>!p); return; }
                  setShowMobileMore(false);
                  setPage(n.id);
                  setChatOpen(false);
                }}
                style={{
                  flex:1,border:"none",background:"transparent",cursor:"pointer",
                  display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
                  gap:3,position:"relative",minWidth:0,
                  WebkitTapHighlightColor:"transparent",transition:"opacity .12s",
                  padding:"6px 2px 4px",
                }}>
                {/* Active top bar */}
                {active&&<span style={{
                  position:"absolute",top:0,left:"50%",transform:"translateX(-50%)",
                  width:32,height:2.5,background:"var(--accent)",borderRadius:"0 0 4px 4px",
                  boxShadow:"0 0 10px var(--accent)88",
                }}/>}
                {/* Icon */}
                <span style={{
                  display:"flex",
                  color:active?"var(--accent)":"var(--txt2)",
                }}>
                  <NavIcon name={n.icon} size={20}/>
                </span>
                {/* Label */}
                <span style={{
                  fontSize:9,fontWeight:active?800:500,
                  color:active?"var(--accent)":"var(--txt3)",
                  letterSpacing:.3,lineHeight:1,transition:"color .18s",
                }}>
                  {n.label}
                </span>
                {/* Badge */}
                {(n.badge||0)>0&&(
                  <span style={{
                    position:"absolute",top:4,left:"50%",marginLeft:6,
                    background:"var(--red)",color:"#fff",borderRadius:10,
                    fontSize:7,fontWeight:900,padding:"1px 4px",
                    minWidth:14,textAlign:"center",lineHeight:"14px",
                    boxShadow:"0 0 0 2px var(--bg)",
                  }}>
                    {n.badge>99?"99+":n.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* ── More sheet — slides up from bottom nav ── */}
        {showMobileMore&&(
          <>
            {/* Backdrop */}
            <div onClick={()=>setShowMobileMore(false)} style={{position:"fixed",inset:0,zIndex:48,background:"rgba(0,0,0,0.4)",backdropFilter:"blur(4px)",WebkitBackdropFilter:"blur(4px)"}}/>
            {/* Sheet */}
            <div style={{
              position:"fixed",left:0,right:0,bottom:0,zIndex:49,
              background:"var(--surface2)",borderRadius:"22px 22px 0 0",
              border:"1px solid var(--border)",borderBottom:"none",
              boxShadow:"0 -12px 48px rgba(0,0,0,0.4)",
              padding:"20px 20px",
              paddingBottom:"calc(82px + env(safe-area-inset-bottom,0px))",
              animation:"slideIn2up .28s cubic-bezier(.22,1,.36,1) both",
            }}>
              {/* Handle */}
              <div style={{width:36,height:4,borderRadius:2,background:"var(--border2)",margin:"-8px auto 20px"}}/>
              <div style={{fontSize:11,fontWeight:700,color:"var(--txt3)",letterSpacing:.8,textTransform:"uppercase",marginBottom:14}}>All Features</div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10}}>
                {[
                  {id:"templates",  icon:"templates", label:"Templates"},
                  {id:"ai_agent",   icon:"ai_agent", label:"AI Agent"},
                  {id:"reminders",  icon:"reminders", label:"Reminders"},
                  {id:"people",     icon:"people", label:"People"},
                  {id:"chatbox",    icon:"chatbox", label:"Chatbox"},
                  {id:"profile",    icon:"profile", label:"Profile"},
                ].map(n=>{
                  const active = page===n.id;
                  return(
                    <button key={n.id}
                      onClick={()=>{setPage(n.id);setChatOpen(false);setShowMobileMore(false);}}
                      style={{
                        padding:"16px 8px 14px",borderRadius:16,
                        border:"1.5px solid "+(active?"var(--accent)":"var(--border)"),
                        background:active?"var(--accentbg)":"var(--surface)",
                        display:"flex",flexDirection:"column",alignItems:"center",gap:6,
                        cursor:"pointer",WebkitTapHighlightColor:"transparent",
                        transition:"all .15s",
                      }}>
                      <span style={{color:active?"var(--accent)":"var(--txt2)"}}><NavIcon name={n.icon} size={22}/></span>
                      <span style={{fontSize:11,fontWeight:700,color:active?"var(--accent)":"var(--txt2)",lineHeight:1}}>{n.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Export Dialog Modal ── */}
      {showExportDlg&&(
        <div style={{position:"fixed",inset:0,zIndex:10001,background:"rgba(0,0,0,.5)",display:"flex",alignItems:"center",justifyContent:"center",padding:16}}
          onClick={e=>e.target===e.currentTarget&&setShowExportDlg(false)}>
          <div style={{background:"var(--surface2)",borderRadius:20,width:"100%",maxWidth:440,boxShadow:"var(--shadow)",overflow:"hidden",animation:"scaleIn .2s ease"}}>
            <div style={{padding:"18px 22px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div style={{fontWeight:800,fontSize:16,color:"var(--txt)"}}>📥 Export Contacts</div>
              <button onClick={()=>setShowExportDlg(false)} style={{background:"none",border:"none",fontSize:20,cursor:"pointer",color:"var(--txt3)"}}>×</button>
            </div>
            <div style={{padding:"20px 22px",display:"flex",flexDirection:"column",gap:14}}>
              {/* Status filter */}
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>Lead Status</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {[{k:"all",l:"All"},{k:"open",l:"Open"},{k:"cold",l:"Cold"},{k:"warm",l:"Warm"},{k:"hot",l:"Hot 🔥"},{k:"acquired",l:"Acquired"},{k:"disqualified",l:"Disqualified"}].map(s=>(
                    <button key={s.k} onClick={()=>setExportFilter(p=>({...p,tag:s.k}))}
                      style={{padding:"5px 12px",borderRadius:20,border:"1px solid "+exportFilter.tag===s.k?"var(--accent)":"var(--border)",background:exportFilter.tag===s.k?"var(--accentbg)":"var(--surface)",color:exportFilter.tag===s.k?"var(--accent)":"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                      {s.l}
                    </button>
                  ))}
                </div>
              </div>
              {/* Date range */}
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>Date Range (Last Active)</div>
                <div style={{display:"flex",gap:8,alignItems:"center"}}>
                  <input type="date" value={exportFilter.from} onChange={e=>setExportFilter(p=>({...p,from:e.target.value}))}
                    style={{flex:1,padding:"8px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                  <span style={{color:"var(--txt3)",flexShrink:0}}>→</span>
                  <input type="date" value={exportFilter.to} onChange={e=>setExportFilter(p=>({...p,to:e.target.value}))}
                    style={{flex:1,padding:"8px 10px",borderRadius:8,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                </div>
                {(exportFilter.from||exportFilter.to)&&<button onClick={()=>setExportFilter(p=>({...p,from:"",to:""}))} style={{marginTop:5,fontSize:10,color:"var(--txt3)",background:"none",border:"none",cursor:"pointer",padding:0}}>Clear dates</button>}
              </div>
              {/* Sort */}
              <div>
                <div style={{fontSize:10,fontWeight:700,color:"var(--txt2)",letterSpacing:.8,textTransform:"uppercase",marginBottom:8}}>Sort By</div>
                <div style={{display:"flex",gap:6}}>
                  {[{k:"recent",l:"📅 Date"},{k:"score",l:"📊 Score"},{k:"name",l:"🔤 Name"}].map(s=>(
                    <button key={s.k} onClick={()=>setExportFilter(p=>({...p,sort:s.k}))}
                      style={{flex:1,padding:"7px",borderRadius:8,border:"1px solid "+exportFilter.sort===s.k?"var(--accent)":"var(--border)",background:exportFilter.sort===s.k?"var(--accentbg)":"var(--surface)",color:exportFilter.sort===s.k?"var(--accent)":"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer"}}>
                      {s.l}
                    </button>
                  ))}
                </div>
              </div>
              {/* Preview count */}
              <div style={{fontSize:12,color:"var(--txt2)",padding:"8px 12px",background:"var(--surface)",borderRadius:8}}>
                {(()=>{
                  let rows=[...conts];
                  if(exportFilter.tag!=="all") rows=rows.filter(r=>(r.tag||"cold")===exportFilter.tag);
                  if(exportFilter.from) rows=rows.filter(r=>r.last_time&&new Date(r.last_time)>=new Date(exportFilter.from));
                  if(exportFilter.to)   rows=rows.filter(r=>r.last_time&&new Date(r.last_time)<=new Date(exportFilter.to+"T23:59:59Z"));
                  return <><strong style={{color:"var(--accent)"}}>{rows.length}</strong> contacts will be exported</>;
                })()}
              </div>
            </div>
            <div style={{padding:"14px 22px",borderTop:"1px solid var(--border)",display:"flex",gap:10,justifyContent:"flex-end",background:"var(--surface)"}}>
              <button onClick={()=>setShowExportDlg(false)} style={{padding:"10px 20px",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:9,color:"var(--txt2)",fontSize:13,cursor:"pointer",fontWeight:600}}>Cancel</button>
              <button onClick={()=>exportContacts(exportFilter)}
                style={{padding:"10px 24px",background:"linear-gradient(135deg,var(--accent),var(--accent2))",border:"none",borderRadius:9,color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                📥 Download CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {toast&&<Toast msg={toast.msg} type={toast.type}/>}

      {/* Create Template Modal */}
      {showCreateTpl&&(
        <CreateTemplateModal
          ak={ak}
          onClose={()=>setShowCreateTpl(false)}
          onCreated={()=>{fetchT();notify("Template submitted to Meta for review!");}}
        />
      )}



      {/* ── QUICK REPLY MANAGER ── */}
      {showQrManager&&(
        <div style={{position:"fixed",inset:0,zIndex:10001,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.65)",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",padding:16}}
          onClick={e=>e.target===e.currentTarget&&setShowQrManager(false)}>
          <div style={{background:"var(--surface2)",borderRadius:22,width:"100%",maxWidth:500,maxHeight:"90dvh",overflow:"auto",boxShadow:"var(--shadow)",animation:"scaleIn .22s cubic-bezier(.22,1,.36,1) both"}}>
            {/* Header */}
            <div style={{padding:"18px 20px 14px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
              <div>
                <div style={{fontSize:15,fontWeight:800,color:"var(--txt)"}}>⚡ Quick Replies</div>
                <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>Type / in chat to pick. Press Enter to insert.</div>
              </div>
              <button onClick={()=>setShowQrManager(false)} style={{width:30,height:30,borderRadius:8,border:"none",background:"var(--surface3)",cursor:"pointer",fontSize:16,color:"var(--txt2)"}}>×</button>
            </div>
            {/* Add new */}
            <div style={{padding:"16px 20px",borderBottom:"1px solid var(--border)"}}>
              <div style={{display:"grid",gridTemplateColumns:"100px 1fr",gap:8,marginBottom:8}}>
                <div>
                  <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5}}>Shortcut</div>
                  <div style={{display:"flex",alignItems:"center",gap:4}}>
                    <span style={{fontSize:13,color:"var(--accent)",fontWeight:700}}>/</span>
                    <input value={newQR.shortcut} onChange={e=>setNewQR(p=>({...p,shortcut:e.target.value.toLowerCase().replace(/\s/g,"_")}))}
                      placeholder="pricing" maxLength={20}
                      style={{width:"100%",padding:"7px 10px",borderRadius:8,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none",fontFamily:"monospace"}}/>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5}}>Title</div>
                  <input value={newQR.title} onChange={e=>setNewQR(p=>({...p,title:e.target.value}))}
                    placeholder="Pricing Details"
                    style={{width:"100%",padding:"7px 10px",borderRadius:8,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,outline:"none"}}/>
                </div>
              </div>
              <div style={{marginBottom:10}}>
                <div style={{fontSize:9,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:5}}>Message Text</div>
                <textarea value={newQR.message} onChange={e=>setNewQR(p=>({...p,message:e.target.value}))}
                  placeholder="Our pricing starts at ₹5,000/month. Includes AI agent, campaigns, analytics. Want a demo?" rows={3}
                  style={{width:"100%",padding:"8px 11px",borderRadius:9,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:12,lineHeight:1.6,resize:"vertical",outline:"none",fontFamily:"inherit"}}/>
              </div>
              <button onClick={()=>{if(!newQR.shortcut||!newQR.title||!newQR.message)return notify("Fill all fields","error");saveQR(newQR);}}
                style={{padding:"9px 18px",borderRadius:10,border:"none",background:"linear-gradient(135deg,var(--accent),var(--accent2))",color:"#000",fontSize:12,fontWeight:700,cursor:"pointer"}}>
                + Save Quick Reply
              </button>
            </div>
            {/* Existing replies */}
            <div style={{padding:"14px 20px"}}>
              <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:12}}>{quickReplies.length} saved replies</div>
              {quickReplies.length===0&&<div style={{fontSize:12,color:"var(--txt3)",textAlign:"center",padding:"20px 0"}}>No quick replies yet. Add one above.</div>}
              {quickReplies.map((r,i)=>(
                <div key={r.id} style={{padding:"12px 14px",borderRadius:10,background:"var(--surface)",border:"1px solid var(--border)",marginBottom:8,display:"flex",gap:10}}>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:5}}>
                      <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:100,background:"rgba(74,170,39,0.1)",color:"var(--accent)",fontFamily:"monospace"}}>/{r.shortcut}</span>
                      <span style={{fontSize:12,fontWeight:700,color:"var(--txt)"}}>{r.title}</span>
                    </div>
                    <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5,overflow:"hidden",display:"-webkit-box",WebkitLineClamp:2,WebkitBoxOrient:"vertical"}}>{r.message}</div>
                  </div>
                  <button onClick={()=>deleteQR(r.id)} style={{background:"var(--redbg)",border:"1px solid rgba(255,107,138,0.2)",borderRadius:8,color:"var(--red)",cursor:"pointer",padding:"6px 10px",fontSize:12,flexShrink:0}}>✕</button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── CALL REMARK DIALOG ── */}
      {callState==="remark"&&(
        <div style={{position:"fixed",inset:0,zIndex:10000,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.65)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)"}}>
          <div className="call-remark-dialog" style={{background:"var(--surface2)",border:"1px solid var(--border)",borderRadius:20,padding:"28px 28px 24px",width:400,maxWidth:"90vw",boxShadow:"var(--shadow)",animation:"scaleIn .22s cubic-bezier(.22,1,.36,1) both"}}>
            <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:20}}>
              <div style={{width:46,height:46,borderRadius:14,background:"rgba(74,170,39,0.12)",border:"1.5px solid rgba(74,170,39,0.25)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0}}>📞</div>
              <div>
                <div style={{fontSize:15,fontWeight:800,color:"var(--txt)"}}>Call Ended</div>
                <div style={{fontSize:11,color:"var(--txt2)",marginTop:2}}>{sel&&(sel.name&&sel.name!=="undefined"?sel.name:sel.phone)} · {Math.floor(callDuration/60)}m {callDuration%60}s</div>
              </div>
            </div>
            <div style={{marginBottom:12}}>
              <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:8}}>Quick Remark</div>
              <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                {["✅ Interested","💰 Budget discussed","📅 Follow-up set","🔥 Ready to close","❄️ Not interested","📵 No answer","🕐 Call later"].map((t,i)=>{
                  const vals=["Lead is interested and wants more details.","Budget discussed — lead has allocation ready.","Follow-up call or meeting scheduled.","Lead is ready to proceed. Send payment link.","Lead not interested at this time.","Call not answered. Will retry later.","Asked to call back at a different time."];
                  return(
                    <button key={t} onClick={()=>setCallRemark(r=>r?r+". "+vals[i]:vals[i])}
                      style={{padding:"5px 11px",borderRadius:20,border:"1px solid var(--border2)",background:"var(--surface)",color:"var(--txt2)",fontSize:11,fontWeight:600,cursor:"pointer",whiteSpace:"nowrap"}}>
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>
            <div style={{marginBottom:20}}>
              <div style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6}}>Notes</div>
              <textarea value={callRemark} onChange={e=>setCallRemark(e.target.value)} rows={3} autoFocus
                placeholder="What did they say? Budget, location, interest level, next steps..."
                style={{width:"100%",padding:"10px 13px",borderRadius:10,border:"1.5px solid var(--border2)",background:"var(--input-bg)",color:"var(--txt)",fontSize:13,lineHeight:1.6,resize:"none",outline:"none",fontFamily:"inherit"}}/>
            </div>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>{setCallState("idle");setCallDuration(0);setCallStart(null);}}
                style={{flex:1,padding:"11px",borderRadius:11,border:"1px solid var(--border)",background:"var(--surface)",color:"var(--txt2)",fontSize:13,fontWeight:600,cursor:"pointer"}}>
                Skip
              </button>
              <button onClick={saveCallRemark}
                style={{flex:2,padding:"11px",borderRadius:11,border:"none",background:"linear-gradient(135deg,var(--accent),var(--accent2))",color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",boxShadow:"0 4px 16px rgba(74,170,39,0.3)",display:"flex",alignItems:"center",justifyContent:"center",gap:7}}>
                💾 Save & Log Call
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ AI TEMPLATE GENERATOR MODAL ══ */}
      {showAiTplGen&&(
        <div style={{position:"fixed",inset:0,zIndex:10001,display:"flex",alignItems:"center",justifyContent:"center",background:"rgba(0,0,0,0.65)",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",padding:16}}
          onClick={e=>e.target===e.currentTarget&&setShowAiTplGen(false)}>
          <div style={{background:"var(--surface2)",borderRadius:22,width:"100%",maxWidth:540,maxHeight:"90dvh",overflow:"auto",boxShadow:"0 32px 80px rgba(0,0,0,0.7)",animation:"scaleIn .22s cubic-bezier(.22,1,.36,1) both"}}>
            {/* Header */}
            <div style={{padding:"20px 22px 16px",borderBottom:"1px solid var(--border)",background:"linear-gradient(135deg,rgba(124,58,237,0.12),rgba(109,40,217,0.06))"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:42,height:42,borderRadius:12,background:"linear-gradient(135deg,#7c3aed,#6d28d9)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,boxShadow:"0 4px 16px rgba(124,58,237,0.4)"}}>🧠</div>
                  <div>
                    <div style={{fontSize:15,fontWeight:800,color:"var(--txt)"}}>AI Template Generator</div>
                    <div style={{fontSize:11,color:"var(--txt2)"}}>Creates Hook + Body + CTA for your industry</div>
                  </div>
                </div>
                <button onClick={()=>setShowAiTplGen(false)} style={{width:32,height:32,borderRadius:9,border:"none",background:"var(--surface3)",cursor:"pointer",fontSize:18,color:"var(--txt2)",display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
              </div>
            </div>

            <div style={{padding:"20px 22px",display:"flex",flexDirection:"column",gap:16}}>
              {/* Form fields */}
              {[
                {k:"industry",l:"Industry / Business Type",opts:["Pharma / PCD","Real Estate","Franchise / MLM","Digital Marketing","WhatsApp Automation","Education","Healthcare","Retail / eCommerce","Finance / Loans","General Business"]},
                {k:"goal",    l:"Campaign Goal",            opts:["Get leads to reply","Book a demo","Generate inquiries","Share product details","Re-engage cold leads","Announce an offer","Get phone calls"]},
                {k:"tone",    l:"Message Tone",             opts:["Friendly & professional","Urgent & persuasive","Soft & helpful","Bold & confident","Simple & direct"]},
              ].map(f=>(
                <div key={f.k}>
                  <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6,display:"block"}}>{f.l}</label>
                  <select value={aiTplForm[f.k]} onChange={e=>setAiTplForm(p=>({...p,[f.k]:e.target.value}))}
                    style={{width:"100%",padding:"10px 13px",borderRadius:10,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none",cursor:"pointer"}}>
                    {f.opts.map(o=><option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
              <div>
                <label style={{fontSize:10,fontWeight:700,color:"var(--txt3)",letterSpacing:.7,textTransform:"uppercase",marginBottom:6,display:"block"}}>Extra Context (optional)</label>
                <input value={aiTplForm.extra} onChange={e=>setAiTplForm(p=>({...p,extra:e.target.value}))}
                  placeholder="e.g. PAN India franchise, ₹25k investment, 40% margin..."
                  style={{width:"100%",padding:"10px 13px",borderRadius:10,border:"1.5px solid var(--border2)",background:"var(--surface)",color:"var(--txt)",fontSize:13,outline:"none"}}/>
              </div>

              {/* Generate button */}
              <button onClick={doAiTplGen} disabled={aiTplLoad}
                style={{padding:"13px",borderRadius:12,border:"none",cursor:aiTplLoad?"not-allowed":"pointer",
                  background:aiTplLoad?"var(--surface3)":"linear-gradient(135deg,#7c3aed,#6d28d9)",
                  color:aiTplLoad?"var(--txt3)":"#fff",fontSize:14,fontWeight:800,
                  display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                  boxShadow:aiTplLoad?"none":"0 6px 24px rgba(124,58,237,0.4)",
                  transition:"all .2s"}}>
                {aiTplLoad?<><Spin sz={14} c="var(--txt3)"/>Generating with AI…</>:<>✨ Generate Template</>}
              </button>

              {/* Result */}
              {aiTplResult&&(
                <div style={{display:"flex",flexDirection:"column",gap:12,borderTop:"1px solid var(--border)",paddingTop:16}}>
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <div style={{fontSize:13,fontWeight:800,color:"var(--txt)"}}>✅ Your Template</div>
                    <span style={{fontSize:10,padding:"2px 9px",borderRadius:7,background:"rgba(124,58,237,0.10)",color:"#7c3aed",border:"1px solid rgba(124,58,237,0.2)",fontWeight:700,fontFamily:"monospace"}}>{aiTplResult.name}</span>
                  </div>

                  {/* 3-part breakdown */}
                  {[
                    {label:"🪝 Hook",     text:aiTplResult.hook,   color:"#7c3aed",bg:"rgba(124,58,237,0.07)"},
                    {label:"📝 Body",     text:aiTplResult.body,   color:"var(--blue)",bg:"rgba(96,165,250,0.07)"},
                    {label:"📣 CTA",      text:aiTplResult.cta,    color:"var(--accent)",bg:"rgba(74,170,39,0.07)"},
                  ].filter(p=>p.text).map(p=>(
                    <div key={p.label} style={{padding:"10px 13px",borderRadius:10,background:p.bg,border:"1px solid "+p.color+"33"}}>
                      <div style={{fontSize:9,fontWeight:700,color:p.color,letterSpacing:.8,textTransform:"uppercase",marginBottom:5}}>{p.label}</div>
                      <div style={{fontSize:13,color:"var(--txt)",lineHeight:1.6}}>{p.text}</div>
                    </div>
                  ))}

                  {/* Full message with copy */}
                  {aiTplResult.full_message&&(
                    <div style={{borderRadius:12,overflow:"hidden",border:"1.5px solid rgba(74,170,39,0.25)"}}>
                      <div style={{padding:"8px 13px",background:"rgba(74,170,39,0.08)",borderBottom:"1px solid rgba(74,170,39,0.15)",display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                        <span style={{fontSize:10,fontWeight:700,color:"var(--accent)",letterSpacing:.7,textTransform:"uppercase"}}>📱 Full WhatsApp Message</span>
                        <div style={{display:"flex",gap:6}}>
                          <button onClick={()=>{navigator.clipboard?.writeText(aiTplResult.full_message);notify("Copied!");}}
                            style={{fontSize:10,padding:"3px 10px",borderRadius:7,border:"1px solid var(--accent)44",background:"var(--accentbg)",color:"var(--accent)",cursor:"pointer",fontWeight:700}}>
                            Copy
                          </button>
                        </div>
                      </div>
                      <div style={{padding:"12px 14px",background:"var(--surface)",fontSize:13,color:"var(--txt)",lineHeight:1.7,whiteSpace:"pre-wrap",fontStyle:"italic"}}>
                        {aiTplResult.full_message}
                      </div>
                    </div>
                  )}

                  {/* Why it works */}
                  {aiTplResult.why_it_works&&(
                    <div style={{padding:"8px 13px",borderRadius:9,background:"var(--surface)",border:"1px solid var(--border)",display:"flex",gap:8,alignItems:"flex-start"}}>
                      <span style={{fontSize:16,flexShrink:0}}>💡</span>
                      <div style={{fontSize:11,color:"var(--txt2)",lineHeight:1.5}}>{aiTplResult.why_it_works}</div>
                    </div>
                  )}

                  {/* Action buttons */}
                  <div style={{display:"flex",gap:8}}>
                    <button onClick={()=>{setShowAiTplGen(false);setShowCreateTpl(true);}}
                      style={{flex:1,padding:"11px",borderRadius:11,border:"1.5px solid var(--accent)",background:"var(--accentbg)",color:"var(--accent)",fontSize:13,fontWeight:700,cursor:"pointer"}}>
                      + Submit to Meta
                    </button>
                    <button onClick={doAiTplGen} disabled={aiTplLoad}
                      style={{padding:"11px 16px",borderRadius:11,border:"1px solid var(--border)",background:"var(--surface2)",color:"var(--txt2)",fontSize:13,fontWeight:600,cursor:"pointer"}}>
                      🔄 Regenerate
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 🔥 Hot Lead Alert Popup */}
      {hotAlert&&(
        <div style={{position:"fixed",top:20,right:20,zIndex:9999,background:"var(--glass)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",border:"1.5px solid var(--red)",borderRadius:20,padding:"18px 20px",boxShadow:"0 12px 48px rgba(255,59,59,0.3)",animation:"bounceIn .4s cubic-bezier(.22,1,.36,1)",maxWidth:300,fontFamily:"'Inter',sans-serif"}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}>
            <span style={{fontSize:28}}>🔥</span>
            <div>
              <div style={{fontSize:13,fontWeight:800,color:"var(--red)"}}>HOT LEAD ALERT!</div>
              <div style={{fontSize:11,color:"var(--txt2)"}}>New hot lead detected</div>
            </div>
            <button onClick={()=>setHotAlert(null)} style={{marginLeft:"auto",background:"none",border:"none",fontSize:18,cursor:"pointer",color:"var(--txt3)",lineHeight:1}}>×</button>
          </div>
          <div style={{fontSize:13,fontWeight:600,color:"var(--txt)",marginBottom:4}}>{hotAlert.name}</div>
          <div style={{fontSize:11,color:"var(--txt2)",marginBottom:8}}>+{hotAlert.phone}</div>
          <ScoreBar score={hotAlert.score} size="lg"/>
          <div style={{display:"flex",gap:8,marginTop:12}}>
            <button onClick={()=>{
              const cont=conts.find(x=>x.phone===hotAlert.phone);
              if(cont){openChat(cont);setPage("inbox");}
              setHotAlert(null);
            }} style={{flex:1,padding:"9px",background:"var(--red)",color:"#fff",border:"none",borderRadius:10,fontSize:12,fontWeight:700,cursor:"pointer"}}>
              Open Chat →
            </button>
            <button onClick={()=>setHotAlert(null)} style={{padding:"8px 12px",background:"var(--surface)",color:"var(--txt2)",border:"1px solid var(--border)",borderRadius:9,fontSize:12,cursor:"pointer"}}>
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}