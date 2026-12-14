import React, { useEffect, useMemo, useState } from "react";
import { supabase, isConfigured } from "./supabase";
import {
  Menu, X, Globe, Users, ShieldCheck, Camera, Clapperboard, Share2,
  MonitorPlay, Database, BookOpen, CalendarDays, Newspaper, LogIn,
  LogOut, Upload, CheckCircle2, Clock3, ArrowRight, ExternalLink, Plus,
  Trash2, Image as ImageIcon, Video, FileText
} from "lucide-react";

const UNITS = [
  {id:"graphics-photography", name:"Graphics Design & Photography", sw:"Ubunifu wa Picha na Upigaji Picha", icon:Camera},
  {id:"video-editing-shooting", name:"Video Editing & Shooting", sw:"Uhariri na Upigaji Video", icon:Clapperboard},
  {id:"social-content", name:"Social Media & Content Creation", sw:"Mitandao ya Kijamii na Uundaji wa Maudhui", icon:Share2},
  {id:"projection-livestream", name:"Projection & Livestream", sw:"Maonesho ya Skrini na Matangazo Mubashara", icon:MonitorPlay},
  {id:"website-database", name:"Website & Database Management", sw:"Usimamizi wa Tovuti na Hifadhidata", icon:Database}
];
const LEVELS = ["Excellent","Better","Medium","Little"];
const BRAND = "Tanzania Assemblies of God – Shekinah Calvary Temple";

export default function App(){
  const [session,setSession]=useState(null), [profile,setProfile]=useState(null);
  const [lang,setLang]=useState("en"), [page,setPage]=useState("home"), [mobile,setMobile]=useState(false);
  const [notice,setNotice]=useState(""), [busy,setBusy]=useState(false);
  const [resources,setResources]=useState([]), [announcements,setAnnouncements]=useState([]), [schedule,setSchedule]=useState([]);
  const [applications,setApplications]=useState([]), [members,setMembers]=useState([]);
  const [social,setSocial]=useState([]);
  const sw=lang==="sw";
  const t=(en,swText)=>sw?swText:en;

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{ if(session?.user) loadProfile(); else {setProfile(null);setPage("home");} },[session]);
  useEffect(()=>{loadPublicData();},[]);
  useEffect(()=>{if(profile?.role==="admin")loadAdminData();},[profile]);

  async function loadProfile(){
    const {data,error}=await supabase.from("profiles").select("*").eq("id",session.user.id).maybeSingle();
    if(error){setNotice(error.message);return;}
    setProfile(data);
  }
  async function loadPublicData(){
    if(!supabase)return;
    const [r,a,s,links]=await Promise.all([
      supabase.from("resources").select("*").eq("published",true).order("created_at",{ascending:false}).limit(30),
      supabase.from("announcements").select("*").eq("published",true).order("created_at",{ascending:false}).limit(20),
      supabase.from("schedule_assignments").select("*,profiles(full_name),units(name)").gte("service_date",new Date().toISOString().slice(0,10)).order("service_date").limit(40),
      supabase.from("social_links").select("*").eq("active",true).order("platform")
    ]);
    setResources(r.data||[]);setAnnouncements(a.data||[]);setSchedule(s.data||[]);setSocial(links.data||[]);
  }
  async function loadAdminData(){
    const [apps,mem]=await Promise.all([
      supabase.from("applications").select("*,profiles(full_name,email,phone),application_units(level,units(name))").order("created_at",{ascending:false}),
      supabase.from("profiles").select("id,full_name,email,phone,role,created_at").order("created_at",{ascending:false})
    ]);
    setApplications(apps.data||[]);setMembers(mem.data||[]);
  }
  async function signOut(){await supabase.auth.signOut();setNotice(t("Signed out.","Umetoka kwenye akaunti."));}
  function go(p){setPage(p);setMobile(false);window.scrollTo({top:0,behavior:"smooth"});}

  if(!isConfigured) return <SetupScreen />;
  return <div className="app">
    <div className="topline"><span><b>TAG - SCT</b> · {BRAND}</span><span>{t("Serving through creativity and technology","Kutumikia kupitia ubunifu na teknolojia")}</span></div>
    <header className="header"><a className="brand" href="#" onClick={()=>go("home")}><img src="/tag-sct-logo.webp" /><span><b>TAG - SCT</b><small>{BRAND.toUpperCase()}</small><small>MEDIA DEPARTMENT</small></span></a>
      <nav className={mobile?"nav open":"nav"}>
        {["home","units","learning","schedule","updates"].map(p=><button key={p} onClick={()=>go(p)} className={page===p?"active":""}>{({home:t("Home","Mwanzo"),units:t("Our Units","Vitengo"),learning:t("Learning Centre","Mafunzo"),schedule:t("Schedule","Ratiba"),updates:t("Updates","Habari")})[p]}</button>)}
        {session&&<button onClick={()=>go("dashboard")}>{t("My Portal","Akaunti Yangu")}</button>}
        {profile?.role==="admin"&&<button onClick={()=>go("admin")} className="admin-link">Admin</button>}
      </nav>
      <div className="head-actions"><button className="lang" onClick={()=>setLang(sw?"en":"sw")}><Globe size={15}/>{sw?"EN":"SW"}</button>{session?<button className="btn small outline" onClick={signOut}><LogOut size={15}/>{t("Sign out","Toka")}</button>:<button className="btn small gold" onClick={()=>go("auth")}><LogIn size={15}/>{t("Member login","Ingia")}</button>}<button className="icon-btn mobile-toggle" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button></div>
    </header>
    {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice}<button>×</button></div>}
    {page==="home"&&<Home t={t} go={go} announcements={announcements} social={social}/>}
    {page==="units"&&<Units t={t}/>}
    {page==="learning"&&<Learning t={t} resources={resources}/>}
    {page==="schedule"&&<Schedule t={t} schedule={schedule}/>}
    {page==="updates"&&<Updates t={t} announcements={announcements} social={social}/>}
    {page==="auth"&&<Auth t={t} setNotice={setNotice} go={go}/>}
    {page==="dashboard"&&session&&<MemberPortal t={t} session={session} profile={profile} reload={loadProfile} setNotice={setNotice}/>}
    {page==="admin"&&profile?.role==="admin"&&<Admin t={t} applications={applications} members={members} resources={resources} reload={loadAdminData} reloadPublic={loadPublicData} setNotice={setNotice}/>}
    {page==="admin"&&profile?.role!=="admin"&&<section className="section"><h2>{t("Administrator access required","Unahitaji ruhusa ya msimamizi")}</h2></section>}
    <Footer t={t}/>
  </div>;
}

function SetupScreen(){return <div className="setup"><div className="setup-card"><img src="/tag-sct-logo.webp"/><p className="eyebrow">TAG - SCT MEDIA DEPARTMENT</p><h1>Connect your Supabase project</h1><p>This production-ready application needs your Supabase project URL and public anon key before authentication and database features can run.</p><ol><li>Create a Supabase project.</li><li>Run <code>supabase/migrations/001_initial_schema.sql</code> in the SQL Editor.</li><li>Copy <code>.env.example</code> to <code>.env</code> and add your project URL and anon key.</li><li>Place your official logo at <code>public/tag-sct-logo.webp</code>.</li><li>Run <code>npm install</code> then <code>npm run dev</code>.</li></ol><p className="warning">Never put a Supabase service-role key in this frontend or commit it to source control.</p></div></div>}

function Home({t,go,announcements,social}){return <>
<section className="hero"><div className="hero-inner"><div><p className="eyebrow">{t("FAITH · CREATIVITY · EXCELLENCE","IMANI · UBUNIFU · UBORA")}</p><h1>{t("Serving God through media, creativity & technology.","Kumtumikia Mungu kupitia habari, ubunifu na teknolojia.")}</h1><p>{t("Welcome to the TAG – SCT Media Department. Discover our five working units, grow your skills and become part of a team committed to serving with excellence.","Karibu katika Idara ya Habari ya TAG – SCT. Fahamu vitengo vyetu vitano, jenga ujuzi wako na uwe sehemu ya timu inayotumikia kwa ubora.")}</p><div className="actions"><button className="btn gold" onClick={()=>go("auth")}>{t("Join the media team","Jiunge na timu")} <ArrowRight size={17}/></button><button className="btn light" onClick={()=>go("learning")}>{t("Explore learning centre","Tembelea kituo cha mafunzo")}</button></div></div><div className="hero-emblem"><img src="/tag-sct-logo.webp"/><b>TAG - SCT</b><span>{BRAND}</span><strong>MEDIA DEPARTMENT</strong></div></div></section>
<div className="stats"><div><b>05</b><span>{t("Working units","Vitengo vya kazi")}</span></div><div><b>EN / SW</b><span>{t("Bilingual platform","Mfumo wa lugha mbili")}</span></div><div><b>ONE TEAM</b><span>{t("Serving with purpose","Kutumikia kwa kusudi")}</span></div></div>
<Units t={t} compact/>
<section className="section"><div className="section-title"><p className="eyebrow">LATEST</p><h2>{t("Latest news & announcements","Habari na matangazo ya hivi karibuni")}</h2></div><div className="cards">{announcements.length?announcements.slice(0,3).map(a=><article className="card" key={a.id}><span className="tag">{a.category||"UPDATE"}</span><h3>{a.title}</h3><p>{a.body}</p></article>):<Empty text={t("Department news and Sunday service recaps will appear here when published.","Habari za idara na muhtasari wa ibada vitaonekana hapa vitakapochapishwa.")}/>}</div></section>
<section className="social-band"><div><p className="eyebrow">TAG - SCT MEDIA</p><h2>{t("Stay connected with our ministry.","Endelea kuunganishwa nasi.")}</h2></div><div className="social-list">{social.length?social.map(x=><a key={x.id} href={x.url} target="_blank" rel="noreferrer">{x.platform} <ExternalLink size={14}/></a>):<span>{t("Official social links will be published here.","Viungo rasmi vitawekwa hapa.")}</span>}</div></section>
</>}
function Units({t,compact=false}){return <section className="section" id="units"><div className="section-title"><p className="eyebrow">{t("OUR WORK","KAZI ZETU")}</p><h2>{t("Choose your area of service.","Chagua eneo lako la huduma.")}</h2><p>{t("Members can select more than one unit and report a different experience level in each.","Mwanachama anaweza kuchagua vitengo zaidi ya kimoja na kueleza uzoefu kwa kila kimoja.")}</p></div><div className="unit-grid">{UNITS.map((u,i)=>{const Icon=u.icon;return <article className="unit-card" key={u.id}><div className="unit-icon"><Icon/></div><small>UNIT 0{i+1}</small><h3>{u.name}</h3><p>{u.sw}</p></article>})}</div></section>}
function Learning({t,resources}){return <section className="section"><div className="section-title"><p className="eyebrow">LEARN & GROW</p><h2>{t("Media Learning Centre","Kituo cha Mafunzo ya Habari")}</h2><p>{t("Training videos, Photoshop tutorials, colour grading lessons, LUTs and practical guides shared by the department.","Video za mafunzo, Photoshop, color grading, LUTs na miongozo ya vitendo kutoka idarani.")}</p></div><div className="cards">{resources.length?resources.map(r=><ResourceCard key={r.id} r={r}/>):<Empty text={t("No learning resources have been published yet. Approved members will be able to access shared resources here.","Bado hakuna mafunzo yaliyochapishwa. Wanachama walioidhinishwa wataweza kupata rasilimali hapa.")}/>}</div></section>}
function ResourceCard({r}){return <article className="card"><span className="tag">{r.resource_type}</span><h3>{r.title}</h3><p>{r.description}</p>{r.file_url&&<a className="text-link" href={r.file_url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14}/></a>}</article>}
function Schedule({t,schedule}){return <section className="section"><div className="section-title"><p className="eyebrow">SERVE TOGETHER</p><h2>{t("Weekly Media Schedule","Ratiba ya Wiki ya Idara ya Habari")}</h2></div>{schedule.length?<div className="table-wrap"><table><thead><tr><th>Date</th><th>Member</th><th>Unit</th><th>Duty</th><th>Time</th></tr></thead><tbody>{schedule.map(x=><tr key={x.id}><td>{x.service_date}</td><td>{x.profiles?.full_name||"Media member"}</td><td>{x.units?.name||"—"}</td><td>{x.duty_title}</td><td>{x.start_time||"—"}</td></tr>)}</tbody></table></div>:<Empty text={t("The administrator has not published a schedule yet.","Msimamizi bado hajachapisha ratiba.")}/>}</section>}
function Updates({t,announcements,social}){return <section className="section"><div className="section-title"><p className="eyebrow">NEWSROOM</p><h2>{t("Sunday services, events & recaps","Ibada za Jumapili, matukio na muhtasari")}</h2></div><div className="cards">{announcements.length?announcements.map(a=><article className="card" key={a.id}><span className="tag">{a.category}</span><h3>{a.title}</h3><p>{a.body}</p>{a.media_url&&<a className="text-link" href={a.media_url} target="_blank" rel="noreferrer">View media <ExternalLink size={14}/></a>}</article>):<Empty text={t("No updates have been published yet.","Bado hakuna taarifa zilizochapishwa.")}/>}</div><h3 className="subheading">{t("Official social platforms","Mitandao rasmi")}</h3><div className="social-list">{social.map(x=><a key={x.id} href={x.url} target="_blank" rel="noreferrer">{x.platform}<ExternalLink size={14}/></a>)}</div></section>}
function Empty({text}){return <div className="empty"><FileText/><p>{text}</p></div>}

function Auth({t,setNotice,go}){const [mode,setMode]=useState("signup"),[name,setName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[password,setPassword]=useState(""),[via,setVia]=useState("email"),[otp,setOtp]=useState(""),[pending,setPending]=useState(false),[busy,setBusy]=useState(false);
async function submit(e){e.preventDefault();setBusy(true);setNotice("");try{
 if(mode==="signup"){
  const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name,phone}}});if(error)throw error;
  if(data.user){await supabase.from("profiles").upsert({id:data.user.id,full_name:name,email,phone,role:"member"});}
  setPending(true);setNotice(t("Check your email for the verification code. If your project sends a confirmation link, follow that link instead.","Angalia barua pepe yako kwa namba ya uthibitisho. Ikiwa umetumiwa kiungo, kifungue kuthibitisha.")); 
 }else if(mode==="login"){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;go("dashboard");}
 else if(mode==="verify"){const {error}=await supabase.auth.verifyOtp({email,token:otp,type:"signup"});if(error)throw error;setPending(false);go("dashboard");}
 }catch(err){setNotice(err.message||"Authentication failed.");}finally{setBusy(false)}}
async function sendPhoneCode(){setBusy(true);try{const {error}=await supabase.auth.signInWithOtp({phone});if(error)throw error;setPending(true);setNotice(t("A phone OTP request was sent. Complete phone authentication using the code.","Ombi la OTP limetumwa. Thibitisha kwa kutumia namba uliyopokea."));}catch(e){setNotice(e.message)}finally{setBusy(false)}}
return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp"/><p className="eyebrow">TAG - SCT MEDIA</p><h2>{mode==="signup"?t("Create your member account","Fungua akaunti ya mwanachama"):mode==="login"?t("Member login","Ingia kwenye akaunti"):t("Verify your email","Thibitisha barua pepe")}</h2><form onSubmit={submit}>
{mode==="signup"&&<><label>{t("Full name","Jina kamili")}<input required value={name} onChange={e=>setName(e.target.value)} /></label><label>{t("Phone number","Namba ya simu")}<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+255..." /></label></>}
{mode!=="verify"&&<><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>{t("Password","Nenosiri")}<input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)}/></label></>}
{mode==="verify"&&<label>{t("6-digit email code","Namba ya tarakimu 6")}<input inputMode="numeric" required value={otp} onChange={e=>setOtp(e.target.value)}/></label>}
<button className="btn gold full" disabled={busy}>{busy?t("Please wait…","Subiri…"):mode==="signup"?t("Create account","Fungua akaunti"):mode==="login"?t("Sign in","Ingia"):t("Verify account","Thibitisha akaunti")}</button></form>
{mode==="signup"&&<button className="text-button" onClick={()=>{setVia("phone");sendPhoneCode()}}>{t("Use phone OTP instead","Tumia OTP ya simu badala yake")}</button>}
{mode==="signup"&&<button className="text-button" onClick={()=>setMode("verify")}>{t("I received an email code","Nimepokea namba ya barua pepe")}</button>}
{mode==="login"?<button className="text-button" onClick={()=>setMode("signup")}>{t("New here? Create an account","Huna akaunti? Fungua hapa")}</button>:<button className="text-button" onClick={()=>setMode("login")}>{t("Already registered? Sign in","Una akaunti? Ingia")}</button>}
<p className="fineprint">{t("Membership applications are subject to administrator approval. Do not share your password or verification code.","Maombi ya uanachama yanahitaji idhini ya msimamizi. Usimpe mtu nenosiri au namba yako ya uthibitisho.")}</p></div></section>}

function MemberPortal({t,session,profile,reload,setNotice}){const [units,setUnits]=useState([]),[chosen,setChosen]=useState({}),[skills,setSkills]=useState(""),[consent,setConsent]=useState(false),[application,setApplication]=useState(null),[saving,setSaving]=useState(false);
useEffect(()=>{(async()=>{const [u,a]=await Promise.all([supabase.from("units").select("*").order("sort_order"),supabase.from("applications").select("*").eq("user_id",session.user.id).maybeSingle()]);setUnits(u.data||[]);setApplication(a.data);if(a.data){const {data}=await supabase.from("application_units").select("unit_id,level").eq("application_id",a.data.id);const o={};(data||[]).forEach(x=>o[x.unit_id]=x.level);setChosen(o)}})()},[]);
async function apply(e){e.preventDefault();if(!Object.keys(chosen).length){setNotice("Select at least one unit.");return}if(!consent){setNotice("Please confirm your consent.");return}setSaving(true);try{let appId=application?.id;const payload={user_id:session.user.id,status:"pending",skills,consent_text:"I confirm that this is my own voluntary consent to join the TAG – SCT Media Department.",consented_at:new Date().toISOString()};if(appId){const {error}=await supabase.from("applications").update(payload).eq("id",appId);if(error)throw error;await supabase.from("application_units").delete().eq("application_id",appId)}else{const {data,error}=await supabase.from("applications").insert(payload).select().single();if(error)throw error;appId=data.id}const rows=Object.entries(chosen).map(([unit_id,level])=>({application_id:appId,unit_id,level}));const {error}=await supabase.from("application_units").insert(rows);if(error)throw error;setApplication({...application,...payload,id:appId});setNotice("Application submitted for administrator review.");}catch(e){setNotice(e.message)}finally{setSaving(false)}}
return <section className="section"><div className="section-title"><p className="eyebrow">MEMBER PORTAL</p><h2>{t("Welcome","Karibu")}, {profile?.full_name||session.user.email}</h2><p>{t("Your account is active. Complete your media team application below.","Akaunti yako iko tayari. Kamilisha ombi lako la kujiunga na timu ya habari hapa chini.")}</p></div><div className="portal-status"><b>{t("Application status","Hali ya ombi")}: </b><span className={"status "+(application?.status||"not-submitted")}>{application?.status||"Not submitted"}</span></div><form className="form-panel" onSubmit={apply}><h3>{t("Select your working units","Chagua vitengo vyako")}</h3><p className="muted">{t("You may select multiple units. Choose your experience level for each selected unit.","Unaweza kuchagua vitengo zaidi ya kimoja. Chagua kiwango cha uzoefu kwa kila kitengo.")}</p>{units.map(u=><div className="choice-row" key={u.id}><label><input type="checkbox" checked={!!chosen[u.id]} onChange={e=>setChosen(v=>{const n={...v};if(e.target.checked)n[u.id]="Medium";else delete n[u.id];return n})}/><b>{u.name}</b></label><select disabled={!chosen[u.id]} value={chosen[u.id]||""} onChange={e=>setChosen(v=>({...v,[u.id]:e.target.value}))}>{LEVELS.map(l=><option key={l}>{l}</option>)}</select></div>)}<label className="field-label">{t("Skills and experience notes","Maelezo ya ujuzi na uzoefu")}<textarea rows="3" value={skills} onChange={e=>setSkills(e.target.value)} placeholder="Software, tools, experience, interests…"/></label><label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{t("I confirm that this is my own voluntary consent to join the TAG – SCT Media Department. I agree to serve responsibly and follow departmental guidelines.","Ninathibitisha kuwa huu ni uamuzi wangu wa hiari kujiunga na Idara ya Habari ya TAG – SCT. Nakubali kutumikia kwa uwajibikaji na kufuata miongozo ya idara.")}</span></label><button className="btn gold" disabled={saving}>{saving?t("Submitting…","Inatuma…"):t("Submit application","Tuma ombi")}</button></form></section>}

function Admin({t,applications,members,resources,reload,reloadPublic,setNotice}){const [tab,setTab]=useState("applications"),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[url,setUrl]=useState(""),[type,setType]=useState("video"),[category,setCategory]=useState("Sunday Service"),[body,setBody]=useState("");
async function approve(id,status){const {error}=await supabase.from("applications").update({status,reviewed_at:new Date().toISOString()}).eq("id",id);setNotice(error?.message||`Application ${status}.`);reload()}
async function addResource(e){e.preventDefault();const {error}=await supabase.from("resources").insert({title,description,resource_type:type,file_url:url,published:true,created_by:(await supabase.auth.getUser()).data.user.id});setNotice(error?.message||"Resource published.");if(!error){setTitle("");setDescription("");setUrl("");reloadPublic()}}
async function addNews(e){e.preventDefault();const {error}=await supabase.from("announcements").insert({title,body,category,published:true,created_by:(await supabase.auth.getUser()).data.user.id});setNotice(error?.message||"Announcement published.");if(!error){setTitle("");setBody("");reloadPublic()}}
return <section className="section"><div className="section-title"><p className="eyebrow">CONTROL PANEL</p><h2>Administrator Dashboard</h2><p>Manage membership, learning resources and department announcements.</p></div><div className="admin-tabs">{["applications","members","resources","news"].map(x=><button className={tab===x?"selected":""} onClick={()=>setTab(x)}>{x}</button>)}</div>
{tab==="applications"&&<div className="admin-list">{applications.map(a=><article className="admin-item" key={a.id}><div><span className={"status "+a.status}>{a.status}</span><h3>{a.profiles?.full_name||a.profiles?.email}</h3><p>{a.profiles?.email} · {a.profiles?.phone}</p><p>{(a.application_units||[]).map(u=>`${u.units?.name}: ${u.level}`).join(" · ")}</p><small>Submitted {new Date(a.created_at).toLocaleString()}</small></div><div className="actions"><button className="btn small gold" onClick={()=>approve(a.id,"approved")}>Approve</button><button className="btn small outline" onClick={()=>approve(a.id,"rejected")}>Reject</button></div></article>)}{!applications.length&&<Empty text="No applications yet."/ >}</div>}
{tab==="members"&&<div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead><tbody>{members.map(m=><tr key={m.id}><td>{m.full_name}</td><td>{m.email}</td><td>{m.phone}</td><td>{m.role}</td></tr>)}</tbody></table></div>}
{tab==="resources"&&<><form className="form-panel" onSubmit={addResource}><h3>Publish a learning resource</h3><label className="field-label">Title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="field-label">Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><label className="field-label">Type<select value={type} onChange={e=>setType(e.target.value)}><option value="video">Video tutorial</option><option value="document">Document</option><option value="lut">LUT / Preset</option><option value="link">External link</option></select></label><label className="field-label">Resource URL<input required type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://..."/></label><button className="btn gold">Publish resource</button></form><div className="admin-list">{resources.map(r=><div className="admin-item" key={r.id}><div><b>{r.title}</b><p>{r.resource_type} · {r.file_url}</p></div></div>)}</div></>}
{tab==="news"&&<form className="form-panel" onSubmit={addNews}><h3>Publish news or service recap</h3><label className="field-label">Title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="field-label">Category<input value={category} onChange={e=>setCategory(e.target.value)}/></label><label className="field-label">Content<textarea required rows="5" value={body} onChange={e=>setBody(e.target.value)}/></label><button className="btn gold">Publish announcement</button></form>}
</section>}
function Footer({t}){return <footer><div><b>TAG - SCT MEDIA DEPARTMENT</b><span>{BRAND}</span></div><p>© {new Date().getFullYear()} TAG - SCT. {t("Creativity · Technology · Service","Ubunifu · Teknolojia · Huduma")}</p></footer>}
