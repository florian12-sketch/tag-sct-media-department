import React, { useEffect, useMemo, useState } from "react";
import { supabase, isConfigured } from "./supabase";
import {
  Menu, X, Globe, Users, ShieldCheck, Camera, Clapperboard, Share2,
  MonitorPlay, Database, BookOpen, CalendarDays, Newspaper, LogIn,
  LogOut, Upload, CheckCircle2, Clock3, ArrowRight, ExternalLink, Plus,
  Trash2, Image as ImageIcon, Video, FileText, Crown, UserCircle, Save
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
const isAdministratorRole = (role) => role === "admin" || role === "super_admin";

export default function App(){
  const [session,setSession]=useState(null), [profile,setProfile]=useState(null);
  const [showIntro,setShowIntro]=useState(true);
  useEffect(()=>{const timer=setTimeout(()=>setShowIntro(false),5000);return ()=>clearTimeout(timer);},[]);
  const routeToPage = (path) => path === "/admin-login" ? "admin-login" : path === "/admin-register" ? "admin-register" : path === "/forgot-password" ? "forgot-password" : path === "/reset-password" ? "reset-password" : "home";
  const [lang,setLang]=useState("en"), [page,setPage]=useState(()=>routeToPage(window.location.pathname)), [mobile,setMobile]=useState(false);
  const [notice,setNotice]=useState(""), [busy,setBusy]=useState(false);
  const [resources,setResources]=useState([]), [announcements,setAnnouncements]=useState([]), [schedule,setSchedule]=useState([]), [events,setEvents]=useState([]);
  const [applications,setApplications]=useState([]), [members,setMembers]=useState([]), [adminApplications,setAdminApplications]=useState([]);
  const [social,setSocial]=useState([]), [leadership,setLeadership]=useState([]);
  const sw=lang==="sw";
  const t=(en,swText)=>sw?swText:en;

  useEffect(()=>{
    if(!supabase)return;
    supabase.auth.getSession().then(({data})=>setSession(data.session));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,s)=>setSession(s));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{ if(session?.user) loadProfile(); else {setProfile(null);} },[session]);
  useEffect(()=>{
    const onPopState=()=>setPage(routeToPage(window.location.pathname));
    window.addEventListener("popstate",onPopState);
    return ()=>window.removeEventListener("popstate",onPopState);
  },[]);
  useEffect(()=>{
    if(!supabase)return;
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event)=>{
      if(event==="PASSWORD_RECOVERY") setPage("reset-password");
    });
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{loadPublicData();},[]);
  useEffect(()=>{if(isAdministratorRole(profile?.role))loadAdminData();},[profile]);

  async function loadProfile(){
    const {data,error}=await supabase.from("profiles").select("*").eq("id",session.user.id).maybeSingle();
    if(error){setNotice(error.message);return;}
    setProfile(data);
  }
  async function loadPublicData(){
    if(!supabase)return;
    const [r,a,s,links,leaders,eventsResult]=await Promise.all([
      supabase.from("resources").select("*").eq("published",true).order("created_at",{ascending:false}).limit(30),
      supabase.from("announcements").select("*").eq("published",true).order("created_at",{ascending:false}).limit(20),
      supabase.from("schedule_assignments").select("*,profiles(full_name),units(name)").gte("service_date",new Date().toISOString().slice(0,10)).order("service_date").limit(40),
      supabase.from("social_links").select("*").eq("active",true).order("platform"),
      supabase.from("leadership_positions").select("*,profiles(id,full_name,avatar_url)").eq("active",true).order("sort_order"),
      supabase.from("events").select("*").eq("published",true).order("event_date",{ascending:true})
    ]);
    setResources(r.data||[]);setAnnouncements(a.data||[]);setSchedule(s.data||[]);setSocial(links.data||[]);setLeadership(leaders.data||[]);setEvents(eventsResult.data||[]);
  }
  async function loadAdminData(){
    const [apps,mem,adminApps]=await Promise.all([
      supabase.from("applications").select("*,profiles(full_name,email,phone),application_units(level,units(name))").order("created_at",{ascending:false}),
      supabase.from("profiles").select("id,full_name,email,phone,role,member_status,avatar_url,created_at").order("created_at",{ascending:false}),
      supabase.from("admin_applications").select("*").order("created_at",{ascending:false})
    ]);
    if(apps.error)setNotice(apps.error.message);if(mem.error)setNotice(mem.error.message);setApplications(apps.data||[]);setMembers(mem.data||[]);
    const ids=(adminApps.data||[]).map(x=>x.user_id);
    const profs=ids.length?await supabase.from("profiles").select("id,full_name,email").in("id",ids):{data:[]};
    const byId=Object.fromEntries((profs.data||[]).map(x=>[x.id,x]));
    setAdminApplications((adminApps.data||[]).map(x=>({...x,applicant:byId[x.user_id]||{}})));
  }
  async function signOut(){await supabase.auth.signOut();setNotice(t("Signed out.","Umetoka kwenye akaunti."));}
  function go(p){
    const paths={"admin-login":"/admin-login","admin-register":"/admin-register","forgot-password":"/forgot-password","reset-password":"/reset-password"};
    const path=paths[p]||"/";
    if(window.location.pathname!==path) window.history.pushState({}, "", path);
    setPage(p);setMobile(false);window.scrollTo({top:0,behavior:"smooth"});
  }

  if(!isConfigured) return <SetupScreen />;
  return <div className="app">
    {showIntro&&<div role="presentation" style={{position:"fixed",inset:0,zIndex:99999,background:"#000",display:"flex",alignItems:"center",justifyContent:"center"}}>
      <video src="/tag-sct-intro.mp4" autoPlay muted playsInline preload="auto" onEnded={()=>setShowIntro(false)} aria-label="TAG-SCT Media and IT opening video" style={{display:"block",width:"100%",height:"100%",maxWidth:"100vw",maxHeight:"100vh",objectFit:"contain"}}/>
    </div>}
    <div className="topline"><span><b>TAG - SCT</b> · {BRAND}</span><span>{t("Serving through creativity and technology","Kutumikia kupitia ubunifu na teknolojia")}</span></div>
    <header className="header"><a className="brand" href="#" onClick={()=>go("home")}><img src="/tag-sct-logo.webp" /><span><b>TAG - SCT</b><small>{BRAND.toUpperCase()}</small><small>MEDIA DEPARTMENT</small></span></a>
      <nav className={mobile?"nav open":"nav"}>
        {["home","units","leadership","learning","schedule","updates"].map(p=><button key={p} onClick={()=>go(p)} className={page===p?"active":""}>{({home:t("Home","Mwanzo"),units:t("Our Units","Vitengo"),learning:t("Learning Centre","Mafunzo"),schedule:t("Schedule","Ratiba"),updates:t("Updates","Habari"),leadership:t("Leadership","Uongozi")})[p]}</button>)}
        {session&&<button onClick={()=>go("dashboard")}>{t("My Portal","Akaunti Yangu")}</button>}
        {isAdministratorRole(profile?.role)&&<button onClick={()=>go("admin")} className="admin-link">{profile?.role==="super_admin"?"Super Admin":"Admin"}</button>}
      </nav>
      <div className="head-actions"><button className="lang" onClick={()=>setLang(sw?"en":"sw")}><Globe size={15}/>{sw?"EN":"SW"}</button>{session?<button className="btn small outline" onClick={signOut}><LogOut size={15}/>{t("Sign out","Toka")}</button>:<button className="btn small gold" onClick={()=>go("auth")}><LogIn size={15}/>{t("Member login","Ingia")}</button>}<button className="icon-btn mobile-toggle" onClick={()=>setMobile(!mobile)}>{mobile?<X/>:<Menu/>}</button></div>
    </header>
    {notice&&<div className="notice" onClick={()=>setNotice("")}>{notice}<button>×</button></div>}
    {page==="home"&&<Home t={t} go={go} announcements={announcements} social={social} events={events}/>}
    {page==="units"&&<Units t={t}/>}
    {page==="leadership"&&<Leadership t={t} leaders={leadership}/>}
    {page==="learning"&&<Learning t={t} resources={resources}/>}
    {page==="schedule"&&<Schedule t={t} schedule={schedule}/>}
    {page==="updates"&&<Updates t={t} announcements={announcements} social={social}/>}
    {page==="auth"&&<Auth t={t} setNotice={setNotice} go={go}/>}
    {page==="admin-login"&&<AdminLogin setNotice={setNotice} go={go}/>}
    {page==="admin-register"&&<AdminRegister session={session} setNotice={setNotice} go={go}/>}
    {page==="forgot-password"&&<ForgotPassword setNotice={setNotice} go={go}/>}
    {page==="reset-password"&&<ResetPassword setNotice={setNotice} go={go}/>}
    {page==="dashboard"&&session&&<MemberPortal t={t} session={session} profile={profile} reload={loadProfile} setNotice={setNotice}/>}
    {page==="admin"&&isAdministratorRole(profile?.role)&&<Admin t={t} applications={applications} adminApplications={adminApplications} members={members} resources={resources} reload={loadAdminData} leadership={leadership} reloadLeadership={loadPublicData} reloadPublic={loadPublicData} setNotice={setNotice} isSuperAdmin={profile?.role==="super_admin"}/> }
    {page==="admin"&&!isAdministratorRole(profile?.role)&&<section className="section"><h2>{t("Administrator access required","Unahitaji ruhusa ya msimamizi")}</h2></section>}
    <div className="section" style={{paddingTop:12,paddingBottom:12,textAlign:"center"}}><button className="text-button" onClick={()=>go("admin-login")}>Administrator login</button><button className="text-button" onClick={()=>go("admin-register")}>Apply for administrator access</button></div><Footer t={t}/>
  </div>;
}

function SetupScreen(){return <div className="setup"><div className="setup-card"><img src="/tag-sct-logo.webp"/><p className="eyebrow">TAG - SCT MEDIA DEPARTMENT</p><h1>Connect your Supabase project</h1><p>This production-ready application needs your Supabase project URL and public anon key before authentication and database features can run.</p><ol><li>Create a Supabase project.</li><li>Run <code>supabase/migrations/001_initial_schema.sql</code> in the SQL Editor.</li><li>Copy <code>.env.example</code> to <code>.env</code> and add your project URL and anon key.</li><li>Place your official logo at <code>public/tag-sct-logo.webp</code>.</li><li>Run <code>npm install</code> then <code>npm run dev</code>.</li></ol><p className="warning">Never put a Supabase service-role key in this frontend or commit it to source control.</p></div></div>}

function Home({t,go,announcements,social,events=[]}){return <>
<section className="hero"><div className="hero-inner"><div><p className="eyebrow">{t("FAITH · CREATIVITY · EXCELLENCE","IMANI · UBUNIFU · UBORA")}</p><h1>{t("Serving God through media, creativity & technology.","Kumtumikia Mungu kupitia habari, ubunifu na teknolojia.")}</h1><p>{t("Welcome to the TAG – SCT Media Department. Discover our five working units, grow your skills and become part of a team committed to serving with excellence.","Karibu katika Idara ya Habari ya TAG – SCT. Fahamu vitengo vyetu vitano, jenga ujuzi wako na uwe sehemu ya timu inayotumikia kwa ubora.")}</p><div className="actions"><button className="btn gold" onClick={()=>go("auth")}>{t("Join the media team","Jiunge na timu")} <ArrowRight size={17}/></button><button className="btn light" onClick={()=>go("learning")}>{t("Explore learning centre","Tembelea kituo cha mafunzo")}</button></div></div><div className="hero-emblem"><img src="/tag-sct-logo.webp"/><b>TAG - SCT</b><span>{BRAND}</span><strong>MEDIA DEPARTMENT</strong></div></div></section>
<div className="stats"><div><b>05</b><span>{t("Working units","Vitengo vya kazi")}</span></div><div><b>EN / SW</b><span>{t("Bilingual platform","Mfumo wa lugha mbili")}</span></div><div><b>ONE TEAM</b><span>{t("Serving with purpose","Kutumikia kwa kusudi")}</span></div></div>
<Units t={t} compact/>
<section className="section"><div className="section-title"><p className="eyebrow">LATEST</p><h2>{t("Latest news & announcements","Habari na matangazo ya hivi karibuni")}</h2></div><div className="cards">{announcements.length?announcements.slice(0,3).map(a=><article className="card" key={a.id}><span className="tag">{a.category||"UPDATE"}</span><h3>{a.title}</h3><p>{a.event_name&&<><b>{t("Event / Service:","Tukio / Ibada:")} </b>{a.event_name}<br/></>}{a.body}</p><AnnouncementMedia announcement={a}/></article>):<Empty text={t("Department news and Sunday service recaps will appear here when published.","Habari za idara na muhtasari wa ibada vitaonekana hapa vitakapochapishwa.")}/>}</div></section>
<EventsSection t={t} events={events}/>
<section className="social-band"><div><p className="eyebrow">TAG - SCT MEDIA</p><h2>{t("Stay connected with our ministry.","Endelea kuunganishwa nasi.")}</h2></div><div className="social-list">{social.length?social.map(x=><a key={x.id} href={x.url} target="_blank" rel="noreferrer">{x.platform} <ExternalLink size={14}/></a>):<span>{t("Official social links will be published here.","Viungo rasmi vitawekwa hapa.")}</span>}</div></section>
</>}

function EventsSection({t,events=[]}){
  const today=new Date().toISOString().slice(0,10);
  const upcoming=events.filter(e=>e.event_date>=today).sort((a,b)=>a.event_date.localeCompare(b.event_date));
  const past=events.filter(e=>e.event_date<today).sort((a,b)=>b.event_date.localeCompare(a.event_date));
  const formatDate=(value)=>new Date(`${value}T00:00:00`).toLocaleDateString(undefined,{day:"numeric",month:"long",year:"numeric"});
  const renderEvent=(event,isPast=false)=><article className="card event-card" key={event.id}>
    {event.cover_image_url&&( /\.(mp4|webm|mov|m4v)(\?|$)/i.test(event.cover_image_url)
      ? <video src={event.cover_image_url} controls playsInline preload="metadata" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",objectFit:"contain",borderRadius:12,marginBottom:14}}/>
      : <img src={event.cover_image_url} alt={event.title} loading="lazy" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",objectFit:"contain",borderRadius:12,marginBottom:14}}/>)}
    <span className="tag">{isPast?t("PAST EVENT","TUKIO LILILOPITA"):t("UPCOMING EVENT","TUKIO LIJALO")}</span>
    <h3>{event.title}</h3>
    <p>{event.description}</p>
    <p><b>{t("Date","Tarehe")}:</b> {formatDate(event.event_date)}</p>
    {event.start_time&&<p><b>{t("Time","Muda")}:</b> {event.start_time.slice(0,5)}{event.end_time?` – ${event.end_time.slice(0,5)}`:""}</p>}
    {event.venue&&<p><b>{t("Venue","Mahali")}:</b> {event.venue}</p>}
    {!!event.gallery_image_urls?.length&&<div style={{display:"flex",flexDirection:"column",gap:14,marginTop:12}}>
      {event.gallery_image_urls.map((url,index)=>{
        const isVideo=/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
        return <div key={`${event.id}-${index}`} style={{width:"100%"}}>
          {isVideo
            ? <video src={url} controls preload="metadata" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",objectFit:"contain",borderRadius:8}}/>
            : <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={`${event.title} ${index+1}`} loading="lazy" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",objectFit:"contain",borderRadius:8}}/></a>}
        </div>;
      })}
    </div>}
  </article>;
  return <section className="section">
    <div className="section-title"><p className="eyebrow">GATHER · SERVE · CELEBRATE</p><h2>{t("Department Events","Matukio ya Idara")}</h2><p>{t("Discover upcoming gatherings and revisit moments from our past events.","Fahamu matukio yajayo na kumbukumbu za matukio yaliyopita.")}</p></div>
    <h3 className="subheading">{t("Upcoming Events","Matukio Yanayokuja")}</h3>
    <div className="cards">{upcoming.length?upcoming.map(e=>renderEvent(e)): <Empty text={t("There are no upcoming events published yet.","Hakuna matukio yajayo yaliyochapishwa kwa sasa.")}/>}</div>
    <h3 className="subheading" style={{marginTop:32}}>{t("Past Events","Matukio Yaliyopita")}</h3>
    <div className="cards">{past.length?past.map(e=>renderEvent(e,true)): <Empty text={t("Published past events will appear here.","Matukio yaliyopita yataonekana hapa yakichapishwa.")}/>}</div>
  </section>;
}

function Units({t,compact=false}){return <section className="section" id="units"><div className="section-title"><p className="eyebrow">{t("OUR WORK","KAZI ZETU")}</p><h2>{t("Choose your area of service.","Chagua eneo lako la huduma.")}</h2><p>{t("Members can select more than one unit and report a different experience level in each.","Mwanachama anaweza kuchagua vitengo zaidi ya kimoja na kueleza uzoefu kwa kila kimoja.")}</p></div><div className="unit-grid">{UNITS.map((u,i)=>{const Icon=u.icon;return <article className="unit-card" key={u.id}><div className="unit-icon"><Icon/></div><small>UNIT 0{i+1}</small><h3>{u.name}</h3><p>{u.sw}</p></article>})}</div></section>}
function Learning({t,resources}){return <section className="section"><div className="section-title"><p className="eyebrow">LEARN & GROW</p><h2>{t("Media Learning Centre","Kituo cha Mafunzo ya Habari")}</h2><p>{t("Training videos, Photoshop tutorials, colour grading lessons, LUTs and practical guides shared by the department.","Video za mafunzo, Photoshop, color grading, LUTs na miongozo ya vitendo kutoka idarani.")}</p></div><div className="cards">{resources.length?resources.map(r=><ResourceCard key={r.id} r={r}/>):<Empty text={t("No learning resources have been published yet. Approved members will be able to access shared resources here.","Bado hakuna mafunzo yaliyochapishwa. Wanachama walioidhinishwa wataweza kupata rasilimali hapa.")}/>}</div></section>}
function ResourceCard({r}){return <article className="card"><span className="tag">{r.resource_type}</span><h3>{r.title}</h3><p>{r.description}</p>{r.file_url&&<a className="text-link" href={r.file_url} target="_blank" rel="noreferrer">Open resource <ExternalLink size={14}/></a>}</article>}
function Schedule({t,schedule}){return <section className="section"><div className="section-title"><p className="eyebrow">SERVE TOGETHER</p><h2>{t("Weekly Media Schedule","Ratiba ya Wiki ya Idara ya Habari")}</h2></div>{schedule.length?<div className="table-wrap"><table><thead><tr><th>Date</th><th>Member</th><th>Unit</th><th>Duty</th><th>Time</th></tr></thead><tbody>{schedule.map(x=><tr key={x.id}><td>{x.service_date}</td><td>{x.profiles?.full_name||"Media member"}</td><td>{x.units?.name||"—"}</td><td>{x.duty_title}</td><td>{x.start_time||"—"}</td></tr>)}</tbody></table></div>:<Empty text={t("The administrator has not published a schedule yet.","Msimamizi bado hajachapisha ratiba.")}/>}</section>}
function AnnouncementMedia({announcement}){
  const urls=announcement.media_urls?.length?announcement.media_urls:(announcement.media_url?[announcement.media_url]:[]);
  return urls.length?<div className="announcement-media" style={{display:"flex",flexDirection:"column",alignItems:"flex-start",gap:12,marginTop:14,maxWidth:"100%"}}>
    {urls.map((url,i)=>{
      const video=/\.(mp4|webm|mov|m4v)(\?|$)/i.test(url);
      return <div key={`${announcement.id}-${i}`} style={{maxWidth:"100%"}}>
        {video
          ? <video src={url} controls playsInline preload="metadata" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",borderRadius:10,background:"#111"}}/>
          : <a href={url} target="_blank" rel="noreferrer" style={{display:"inline-block",maxWidth:"100%"}}><img src={url} alt={`${announcement.title} media ${i+1}`} loading="lazy" style={{display:"block",width:"auto",height:"auto",maxWidth:"100%",objectFit:"contain",borderRadius:10}}/></a>}
      </div>;
    })}
  </div>:null;
}
function Updates({t,announcements,social}){return <section className="section"><div className="section-title"><p className="eyebrow">NEWSROOM</p><h2>{t("Sunday services, events & recaps","Ibada za Jumapili, matukio na muhtasari")}</h2></div><div className="cards">{announcements.length?announcements.map(a=><article className="card" key={a.id}><span className="tag">{a.category}</span><h3>{a.title}</h3>{a.event_name&&<p><b>{t("Event / Service:","Tukio / Ibada:")} </b>{a.event_name}</p>}<p>{a.body}</p><AnnouncementMedia announcement={a}/></article>):<Empty text={t("No updates have been published yet.","Bado hakuna taarifa zilizochapishwa.")}/>}</div><h3 className="subheading">{t("Official social platforms","Mitandao rasmi")}</h3><div className="social-list">{social.map(x=><a key={x.id} href={x.url} target="_blank" rel="noreferrer">{x.platform}<ExternalLink size={14}/></a>)}</div></section>}
function Empty({text}){return <div className="empty"><FileText/><p>{text}</p></div>}


async function uploadMemberPhoto(userId,file){
  if(!file.type.startsWith("image/")||file.size>5*1024*1024)throw new Error("Choose an image under 5 MB.");
  const ext=(file.name.split(".").pop()||"jpg").toLowerCase();
  const path=`member-photos/${userId}/${Date.now()}.${ext}`;
  const {error}=await supabase.storage.from("public-media").upload(path,file,{upsert:true,contentType:file.type});
  if(error)throw error;
  const {data}=supabase.storage.from("public-media").getPublicUrl(path);
  const {error:profileError}=await supabase.from("profiles").update({avatar_url:data.publicUrl}).eq("id",userId);
  if(profileError)throw profileError;
  return data.publicUrl;
}

function Leadership({t,leaders=[]}){
 const [selected,setSelected]=useState(null);
 useEffect(()=>{if(leaders.length&&!leaders.some(x=>x.id===selected))setSelected(leaders[0].id)},[leaders]);
 const current=leaders.find(x=>x.id===selected);
 const branch=(parentId=null)=>leaders.filter(x=>(x.parent_position_id||null)===parentId).map(x=><div className="org-branch" key={x.id}><button className={`leader-node ${selected===x.id?"chosen":""}`} onClick={()=>setSelected(x.id)}><img src={x.profiles?.avatar_url||"/tag-sct-logo.webp"} alt=""/><b>{x.position_title}</b><small>{x.profiles?.full_name||t("Position vacant","Nafasi wazi")}</small></button>{leaders.some(y=>y.parent_position_id===x.id)&&<div className="org-children">{branch(x.id)}</div>}</div>);
 return <section className="section leadership-page"><div className="section-title"><h2>TAG - SCT MEDIA &amp; IT LEADERSHIP</h2></div>
 {!leaders.length?<Empty text={t("Leadership positions will appear here once published by an administrator.","Nafasi za uongozi zitaonekana hapa baada ya kuchapishwa na msimamizi.")}/>:<>
 <div className="org-chart">{branch(null)}</div>
 {current&&<article className="leader-detail"><img src={current.profiles?.avatar_url||"/tag-sct-logo.webp"} alt={current.profiles?.full_name||"Leader"}/><div><p className="eyebrow">{t("SELECTED LEADER","KIONGOZI ALIYEUCHAGUA")}</p><h3>{current.profiles?.full_name||t("Position vacant","Nafasi wazi")}</h3><b>{current.position_title}</b>{current.description&&<p>{current.description}</p>}{current.term&&<small>{t("Tenure","Muda")}: {current.term}</small>}</div></article>}
 </>}
 </section>
}

function Auth({t,setNotice,go}){const [mode,setMode]=useState("signup"),[name,setName]=useState(""),[email,setEmail]=useState(""),[phone,setPhone]=useState(""),[password,setPassword]=useState(""),[via,setVia]=useState("email"),[otp,setOtp]=useState(""),[photo,setPhoto]=useState(null),[pending,setPending]=useState(false),[busy,setBusy]=useState(false);
async function submit(e){e.preventDefault();setBusy(true);setNotice("");try{
 if(mode==="signup"){
  const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name,phone}}});if(error)throw error;
  if(data.user){await supabase.from("profiles").upsert({id:data.user.id,full_name:name,email,phone,role:"member"});if(data.session&&photo)await uploadMemberPhoto(data.user.id,photo);}
  setPending(true);setNotice(t("Check your email for the verification code. If your project sends a confirmation link, follow that link instead.","Angalia barua pepe yako kwa namba ya uthibitisho. Ikiwa umetumiwa kiungo, kifungue kuthibitisha.")); 
 }else if(mode==="login"){const {error}=await supabase.auth.signInWithPassword({email,password});if(error)throw error;go("dashboard");}
 else if(mode==="verify"){const {error}=await supabase.auth.verifyOtp({email,token:otp,type:"signup"});if(error)throw error;const {data:{user}}=await supabase.auth.getUser();if(user&&photo)await uploadMemberPhoto(user.id,photo);setPending(false);go("dashboard");}
 }catch(err){setNotice(err.message||"Authentication failed.");}finally{setBusy(false)}}
async function sendPhoneCode(){setBusy(true);try{const {error}=await supabase.auth.signInWithOtp({phone});if(error)throw error;setPending(true);setNotice(t("A phone OTP request was sent. Complete phone authentication using the code.","Ombi la OTP limetumwa. Thibitisha kwa kutumia namba uliyopokea."));}catch(e){setNotice(e.message)}finally{setBusy(false)}}
return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp"/><p className="eyebrow">TAG - SCT MEDIA</p><h2>{mode==="signup"?t("Create your member account","Fungua akaunti ya mwanachama"):mode==="login"?t("Member login","Ingia kwenye akaunti"):t("Verify your email","Thibitisha barua pepe")}</h2><form onSubmit={submit}>
{mode==="signup"&&<><label>{t("Full name","Jina kamili")}<input required value={name} onChange={e=>setName(e.target.value)} /></label><label>{t("Phone number","Namba ya simu")}<input required value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+255..." /></label><label>{t("Profile photograph (optional)","Picha ya mwanachama (si lazima)")}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/><small className="muted">JPG, PNG or WebP. You can add it later.</small></label></>}
{mode!=="verify"&&<><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>{t("Password","Nenosiri")}<input type="password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)}/></label></>}
{mode==="verify"&&<label>{t("6-digit email code","Namba ya tarakimu 6")}<input inputMode="numeric" required value={otp} onChange={e=>setOtp(e.target.value)}/></label>}
<button className="btn gold full" disabled={busy}>{busy?t("Please wait…","Subiri…"):mode==="signup"?t("Create account","Fungua akaunti"):mode==="login"?t("Sign in","Ingia"):t("Verify account","Thibitisha akaunti")}</button></form>
{mode==="signup"&&<button className="text-button" onClick={()=>{setVia("phone");sendPhoneCode()}}>{t("Use phone OTP instead","Tumia OTP ya simu badala yake")}</button>}
{mode==="signup"&&<button className="text-button" onClick={()=>setMode("verify")}>{t("I received an email code","Nimepokea namba ya barua pepe")}</button>}
{mode==="login"&&<button type="button" className="text-button" onClick={()=>go("forgot-password")}>Forgot password?</button>}
{mode==="login"?<button className="text-button" onClick={()=>setMode("signup")}>{t("New here? Create an account","Huna akaunti? Fungua hapa")}</button>:<button className="text-button" onClick={()=>setMode("login")}>{t("Already registered? Sign in","Una akaunti? Ingia")}</button>}
<p className="fineprint">{t("After email verification, your member account must be approved by an administrator before you can access the Member Portal. Do not share your password or verification code.","Baada ya kuthibitisha barua pepe, akaunti yako lazima iidhinishwe na msimamizi kabla ya kutumia Member Portal. Usimpe mtu nenosiri au namba yako ya uthibitisho.")}</p></div></section>}


function AdminRegister({session,setNotice,go}){
 const [name,setName]=useState(""),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false),[status,setStatus]=useState(null);
 async function ensureApplication(user){
   if(!user?.email_confirmed_at) { setStatus("Your email is not verified yet. Open the confirmation email first."); return; }
   const {data:existing,error:readError}=await supabase.from("admin_applications").select("id,status").eq("user_id",user.id).maybeSingle();
   if(readError) throw readError;
   if(existing){setStatus(`Your administrator application is ${existing.status}.`);return;}
   const fullName=user.user_metadata?.full_name||name||user.email;
   const {error:profileError}=await supabase.from("profiles").insert({id:user.id,full_name:fullName,email:user.email,role:"member"});
   if(profileError && !/duplicate|already exists/i.test(profileError.message)) throw profileError;
   const {error}=await supabase.from("admin_applications").insert({user_id:user.id,full_name:fullName,email:user.email,status:"pending"});
   if(error) throw error;
   setStatus("Email verified. Your application is now pending administrator approval.");
 }
 useEffect(()=>{let active=true;(async()=>{if(session?.user){try{await ensureApplication(session.user);}catch(e){if(active)setStatus(e.message);}}})();return()=>{active=false};},[session?.user?.id]);
 async function submit(e){e.preventDefault();setBusy(true);setNotice("");try{
   const {data,error}=await supabase.auth.signUp({email,password,options:{data:{full_name:name,admin_applicant:true},emailRedirectTo:`${window.location.origin}/admin-register`}});
   if(error)throw error;
   if(data.session?.user){await ensureApplication(data.session.user);}else{setSent(true);setStatus("TAG-SCT Admin System: Please check your Gmail inbox and click the confirmation link to activate your email address. Thank you for choosing TAG-SCT IT & Media Department.");}
 }catch(e){setNotice(e.message||"Unable to register.");}finally{setBusy(false)}}
 return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp" alt="TAG-SCT logo"/><p className="eyebrow">ADMINISTRATOR APPLICATION</p><h2>Apply for admin access</h2>
 {status&&<div className="portal-status">{status}</div>}
 {!session?.user&&!sent&&<form onSubmit={submit}><label>Full name<input required autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label><label>Email address<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" required minLength="8" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn gold full" disabled={busy}>{busy?"Submitting…":"Register and verify email"}</button></form>}
 {session?.user&&<p className="muted">Signed in as {session.user.email}. Your email verification and application status are checked here.</p>}
 <p className="fineprint">Email verification does not grant administrator privileges. An existing administrator must approve your application. A maximum of five administrators can be active.</p>
 <button className="text-button" onClick={()=>go("admin-login")}>Administrator login</button><button className="text-button" onClick={()=>go("home")}>Return to website</button></div></section>;
}

function AdminLogin({setNotice,go}){
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[busy,setBusy]=useState(false);
 async function submit(e){
  e.preventDefault();setBusy(true);setNotice("");
  try{
   const {data,error}=await supabase.auth.signInWithPassword({email,password});
   if(error)throw error;
   const {data:profile,error:profileError}=await supabase.from("profiles").select("role").eq("id",data.user.id).maybeSingle();
   if(profileError)throw profileError;
   if(!isAdministratorRole(profile?.role)){await supabase.auth.signOut();throw new Error("This account does not have administrator access.");}
   go("admin");
  }catch(err){setNotice(err.message||"Unable to sign in.");}
  finally{setBusy(false);}
 }
 return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp" alt="TAG-SCT logo"/><p className="eyebrow">PRIVATE ADMIN ACCESS</p><h2>Administrator Login</h2><p className="muted">Sign in with your own authorized administrator account.</p><form onSubmit={submit}><label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="btn gold full" disabled={busy}>{busy?"Please wait…":"Sign in as administrator"}</button></form><button className="text-button" onClick={()=>go("forgot-password")}>Forgot password?</button><button className="text-button" onClick={()=>go("home")}>Return to website</button></div></section>;
}

function ForgotPassword({setNotice,go}){
 const [email,setEmail]=useState(""),[busy,setBusy]=useState(false),[sent,setSent]=useState(false);
 async function submit(e){
  e.preventDefault();setBusy(true);setNotice("");
  try{
   const redirectTo=`${window.location.origin}/reset-password`;
   const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo});
   if(error)throw error;
   setSent(true);
  }catch(err){setNotice(err.message||"Unable to send the reset email.");}
  finally{setBusy(false);}
 }
 return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp" alt="TAG-SCT logo"/><p className="eyebrow">ACCOUNT RECOVERY</p><h2>Forgot your password?</h2>{sent?<><p>Dear member, if an account exists for that email address, a password-reset link has been sent. Please check your inbox and spam folder.</p><button className="btn gold full" onClick={()=>go("reset-password")}>Open password reset</button></>:<><p>Enter the email address registered to your account. We will email you a secure link to reset your password.</p><form onSubmit={submit}><label>Email address<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><button className="btn gold full" disabled={busy}>{busy?"Sending…":"Send password reset email"}</button></form></>}<button className="text-button" onClick={()=>go("auth")}>Return to member login</button><button className="text-button" onClick={()=>go("admin-login")}>Administrator login</button></div></section>;
}

function ResetPassword({setNotice,go}){
 const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false);
 async function submit(e){
  e.preventDefault();setNotice("");
  if(password.length<6){setNotice("Password must contain at least 6 characters.");return;}
  if(password!==confirm){setNotice("The passwords do not match.");return;}
  setBusy(true);
  try{
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   setSaved(true);setNotice("Your password has been updated successfully.");
   await supabase.auth.signOut();
  }catch(err){setNotice(err.message||"Unable to update password. Please request a new reset link.");}
  finally{setBusy(false);}
 }
 return <section className="auth-section"><div className="auth-card"><img src="/tag-sct-logo.webp" alt="TAG-SCT logo"/><p className="eyebrow">SECURE ACCOUNT RECOVERY</p><h2>Create a new password</h2>{saved?<><p>Your password has been changed. You can now sign in using your new password.</p><button className="btn gold full" onClick={()=>go("auth")}>Member login</button><button className="btn outline full" onClick={()=>go("admin-login")}>Administrator login</button></>:<form onSubmit={submit}><p className="muted">Use at least 6 characters. You can include letters, numbers and symbols.</p><label>New password<input type="password" autoComplete="new-password" minLength="6" required value={password} onChange={e=>setPassword(e.target.value)}/></label><label>Confirm new password<input type="password" autoComplete="new-password" minLength="6" required value={confirm} onChange={e=>setConfirm(e.target.value)}/></label><button className="btn gold full" disabled={busy}>{busy?"Updating…":"Save new password"}</button></form>}<button className="text-button" onClick={()=>go("home")}>Return to website</button></div></section>;
}

function MemberPortal({t,session,profile,reload,setNotice}){const [units,setUnits]=useState([]),[chosen,setChosen]=useState({}),[skills,setSkills]=useState(""),[consent,setConsent]=useState(false),[application,setApplication]=useState(null),[saving,setSaving]=useState(false);
useEffect(()=>{(async()=>{const [u,a]=await Promise.all([supabase.from("units").select("*").order("sort_order"),supabase.from("applications").select("*").eq("user_id",session.user.id).maybeSingle()]);setUnits(u.data||[]);setApplication(a.data);if(a.data){const {data}=await supabase.from("application_units").select("unit_id,level").eq("application_id",a.data.id);const o={};(data||[]).forEach(x=>o[x.unit_id]=x.level);setChosen(o)}})()},[]);
async function apply(e){e.preventDefault();if(!Object.keys(chosen).length){setNotice("Select at least one unit.");return}if(!consent){setNotice("Please confirm your consent.");return}setSaving(true);try{let appId=application?.id;const payload={user_id:session.user.id,status:"pending",skills,consent_text:"I confirm that this is my own voluntary consent to join the TAG – SCT Media Department.",consented_at:new Date().toISOString()};if(appId){const {error}=await supabase.from("applications").update(payload).eq("id",appId);if(error)throw error;await supabase.from("application_units").delete().eq("application_id",appId)}else{const {data,error}=await supabase.from("applications").insert(payload).select().single();if(error)throw error;appId=data.id}const rows=Object.entries(chosen).map(([unit_id,level])=>({application_id:appId,unit_id,level}));const {error}=await supabase.from("application_units").insert(rows);if(error)throw error;setApplication({...application,...payload,id:appId});setNotice("Application submitted for administrator review.");}catch(e){setNotice(e.message)}finally{setSaving(false)}}
if(profile?.role==="member"&&profile?.member_status!=="approved"){const rejected=profile?.member_status==="rejected";return <section className="section"><div className="section-title"><p className="eyebrow">MEMBER REGISTRATION</p><h2>{t("Welcome","Karibu")}, {profile?.full_name||session.user.email}</h2><p>{rejected?t("Your registration was not approved. Please contact the department administrator for guidance.","Usajili wako haujaidhinishwa. Tafadhali wasiliana na msimamizi wa idara."):t("Your email is verified, but your member account is still waiting for approval by an administrator. You will be able to access the Member Portal after approval.","Barua pepe yako imethibitishwa, lakini akaunti yako inasubiri idhini ya msimamizi. Utaweza kutumia Member Portal baada ya kuidhinishwa.")}</p></div><div className="portal-status"><b>{t("Account status","Hali ya akaunti")}: </b><span className={"status "+(profile?.member_status||"pending")}>{profile?.member_status||"pending"}</span></div></section>}
return <section className="section"><div className="section-title"><p className="eyebrow">MEMBER PORTAL</p><h2>{t("Welcome","Karibu")}, {profile?.full_name||session.user.email}</h2><p>{t("Your account is active. Complete your media team application below.","Akaunti yako iko tayari. Kamilisha ombi lako la kujiunga na timu ya habari hapa chini.")}</p></div><div className="portal-status"><b>{t("Application status","Hali ya ombi")}: </b><span className={"status "+(application?.status||"not-submitted")}>{application?.status||"Not submitted"}</span></div><div className="form-panel profile-photo-panel"><h3>Profile photograph (optional)</h3>{profile?.avatar_url&&<div className="member-photo-preview"><img className="member-avatar" src={profile.avatar_url} alt="Member passport-style profile photograph"/></div>}<label className="field-label">Upload or update your passport-size profile photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;try{await uploadMemberPhoto(session.user.id,f);await reload();setNotice("Profile photograph updated.");}catch(err){setNotice(err.message)}}}/><small className="muted">Choose a clear, front-facing portrait with your face fully visible.</small></label></div><form className="form-panel" onSubmit={apply}><h3>{t("Select your working units","Chagua vitengo vyako")}</h3><p className="muted">{t("You may select multiple units. Choose your experience level for each selected unit.","Unaweza kuchagua vitengo zaidi ya kimoja. Chagua kiwango cha uzoefu kwa kila kitengo.")}</p>{units.map(u=><div className="choice-row" key={u.id}><label><input type="checkbox" checked={!!chosen[u.id]} onChange={e=>setChosen(v=>{const n={...v};if(e.target.checked)n[u.id]="Medium";else delete n[u.id];return n})}/><b>{u.name}</b></label><select disabled={!chosen[u.id]} value={chosen[u.id]||""} onChange={e=>setChosen(v=>({...v,[u.id]:e.target.value}))}>{LEVELS.map(l=><option key={l}>{l}</option>)}</select></div>)}<label className="field-label">{t("Skills and experience notes","Maelezo ya ujuzi na uzoefu")}<textarea rows="3" value={skills} onChange={e=>setSkills(e.target.value)} placeholder="Software, tools, experience, interests…"/></label><label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{t("I confirm that this is my own voluntary consent to join the TAG – SCT Media Department. I agree to serve responsibly and follow departmental guidelines.","Ninathibitisha kuwa huu ni uamuzi wangu wa hiari kujiunga na Idara ya Habari ya TAG – SCT. Nakubali kutumikia kwa uwajibikaji na kufuata miongozo ya idara.")}</span></label><button className="btn gold" disabled={saving}>{saving?t("Submitting…","Inatuma…"):t("Submit application","Tuma ombi")}</button></form></section>}

function Admin({t,applications,adminApplications=[],members,resources,reload,reloadPublic,setNotice,leadership=[],reloadLeadership,isSuperAdmin=false}){
 const [tab,setTab]=useState("member registrations"),[title,setTitle]=useState(""),[description,setDescription]=useState(""),[url,setUrl]=useState(""),[type,setType]=useState("video"),[category,setCategory]=useState("Sunday Service"),[body,setBody]=useState("");
 const [adminEvents,setAdminEvents]=useState([]),[editingEvent,setEditingEvent]=useState(null);
 const [eventTitle,setEventTitle]=useState(""),[eventDescription,setEventDescription]=useState(""),[eventVenue,setEventVenue]=useState(""),[eventDate,setEventDate]=useState(""),[eventStart,setEventStart]=useState(""),[eventEnd,setEventEnd]=useState(""),[eventPublished,setEventPublished]=useState(true);
 const [eventCover,setEventCover]=useState(null),[eventGallery,setEventGallery]=useState([]),[savingEvent,setSavingEvent]=useState(false);
 useEffect(()=>{loadAdminEvents()},[]);
 async function loadAdminEvents(){const {data,error}=await supabase.from("events").select("*").order("event_date",{ascending:false});if(error){setNotice(error.message);return}setAdminEvents(data||[])}
 function resetEventForm(){setEditingEvent(null);setEventTitle("");setEventDescription("");setEventVenue("");setEventDate("");setEventStart("");setEventEnd("");setEventPublished(true);setEventCover(null);setEventGallery([]);const cover=document.getElementById("event-cover-file"),gallery=document.getElementById("event-gallery-files");if(cover)cover.value="";if(gallery)gallery.value=""}
 function beginEditEvent(event){setEditingEvent(event.id);setEventTitle(event.title||"");setEventDescription(event.description||"");setEventVenue(event.venue||"");setEventDate(event.event_date||"");setEventStart(event.start_time||"");setEventEnd(event.end_time||"");setEventPublished(!!event.published);setEventCover(null);setEventGallery([]);setTab("events")}
 async function uploadEventFile(file,folder,userId){const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-");const path=`${folder}/${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;const {error}=await supabase.storage.from("public-media").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(error)throw error;return supabase.storage.from("public-media").getPublicUrl(path).data.publicUrl}
 async function saveEvent(e){e.preventDefault();setSavingEvent(true);try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError||!user)throw new Error(userError?.message||"Please sign in again.");let coverUrl=editingEvent?adminEvents.find(x=>x.id===editingEvent)?.cover_image_url||null:null;let galleryUrls=editingEvent?[...(adminEvents.find(x=>x.id===editingEvent)?.gallery_image_urls||[])]:[];if(eventCover)coverUrl=await uploadEventFile(eventCover,"events/covers",user.id);for(const file of eventGallery)galleryUrls.push(await uploadEventFile(file,"events/gallery",user.id));const payload={title:eventTitle.trim(),description:eventDescription.trim(),venue:eventVenue.trim()||null,event_date:eventDate,start_time:eventStart||null,end_time:eventEnd||null,cover_image_url:coverUrl,gallery_image_urls:galleryUrls,published:eventPublished,created_by:user.id,updated_at:new Date().toISOString()};const result=editingEvent?await supabase.from("events").update(payload).eq("id",editingEvent):await supabase.from("events").insert(payload);if(result.error)throw result.error;setNotice(editingEvent?"Event updated successfully.":"Event published successfully.");resetEventForm();await loadAdminEvents();reloadPublic?.()}catch(error){setNotice(error.message||"Unable to save event.")}finally{setSavingEvent(false)}}
 async function deleteEvent(id){if(!window.confirm("Delete this event? This will remove the event record from the website."))return;const {error}=await supabase.from("events").delete().eq("id",id);if(error){setNotice(error.message);return}setNotice("Event deleted.");await loadAdminEvents();reloadPublic?.()}
 const [eventName,setEventName]=useState(""),[mediaFiles,setMediaFiles]=useState([]),[uploadingNews,setUploadingNews]=useState(false);
 const [position,setPosition]=useState(""),[leaderId,setLeaderId]=useState(""),[parentId,setParentId]=useState(""),[leaderDescription,setLeaderDescription]=useState(""),[term,setTerm]=useState(""),[editingLeader,setEditingLeader]=useState(null),[sortOrder,setSortOrder]=useState(1);
 async function approve(id,status){const {error}=await supabase.from("applications").update({status,reviewed_at:new Date().toISOString()}).eq("id",id);setNotice(error?.message||`Application ${status}.`);reload()}
 async function reviewAdminApplication(id,decision){const fn=decision==="approved"?"approve_admin_application":"reject_admin_application";const {data,error}=await supabase.rpc(fn,{application_id:id});setNotice(error?.message||data||`Application ${decision}.`);if(!error)reload()}
 async function reviewMemberRegistration(id,decision){const {data,error}=await supabase.rpc("review_member_registration",{target_user_id:id,decision});setNotice(error?.message||data||`Member registration ${decision}.`);if(!error)reload()}
 async function addResource(e){e.preventDefault();const {error}=await supabase.from("resources").insert({title,description,resource_type:type,file_url:url,published:true,created_by:(await supabase.auth.getUser()).data.user.id});setNotice(error?.message||"Resource published.");if(!error){setTitle("");setDescription("");setUrl("");reloadPublic()}}
 async function addNews(e){e.preventDefault();setUploadingNews(true);try{const {data:{user},error:userError}=await supabase.auth.getUser();if(userError||!user)throw new Error(userError?.message||"Please sign in again.");const mediaUrls=[];for(const file of mediaFiles){const safeName=file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g,"-");const path=`announcements/${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;const {error:uploadError}=await supabase.storage.from("public-media").upload(path,file,{cacheControl:"3600",upsert:false,contentType:file.type});if(uploadError)throw uploadError;const {data}=supabase.storage.from("public-media").getPublicUrl(path);mediaUrls.push(data.publicUrl)}const {error}=await supabase.from("announcements").insert({title, event_name:eventName||null, body, category, media_urls:mediaUrls, media_url:mediaUrls[0]||null, published:true,created_by:user.id});if(error)throw error;setNotice("News / service recap published successfully.");setTitle("");setEventName("");setBody("");setMediaFiles([]);const picker=document.getElementById("announcement-media-files");if(picker)picker.value="";reloadPublic()}catch(error){setNotice(error.message||"Unable to publish. Please try again.")}finally{setUploadingNews(false)}}
 function editLeader(x){setEditingLeader(x.id);setPosition(x.position_title);setLeaderId(x.profile_id||"");setParentId(x.parent_position_id||"");setLeaderDescription(x.description||"");setTerm(x.term||"");setSortOrder(x.sort_order||1)}
 async function saveLeader(e){e.preventDefault();const payload={position_title:position,profile_id:leaderId||null,parent_position_id:parentId||null,description:leaderDescription,term,sort_order:Number(sortOrder),active:true};const result=editingLeader?await supabase.from("leadership_positions").update(payload).eq("id",editingLeader):await supabase.from("leadership_positions").insert(payload);if(result.error){setNotice(result.error.message);return}setNotice("Leadership position saved.");setEditingLeader(null);setPosition("");setLeaderId("");setParentId("");setLeaderDescription("");setTerm("");setSortOrder(leadership.length+1);reloadLeadership?.()}
 async function removeLeader(id){if(!window.confirm("Remove this leadership position?"))return;const {error}=await supabase.from("leadership_positions").delete().eq("id",id);setNotice(error?.message||"Position removed.");reloadLeadership?.()}
 return <section className="section"><div className="section-title"><p className="eyebrow">CONTROL PANEL</p><h2>{isSuperAdmin?"Super Admin Dashboard":"Administrator Dashboard"}</h2><p>{isSuperAdmin?"Owner access: manage the department platform and administrator approvals.":"Manage membership, leadership, learning resources and department announcements."}</p></div><div className="admin-tabs">{["member registrations","applications","admin applicants","members","leadership","resources","news","events"].map(x=><button key={x} className={tab===x?"selected":""} onClick={()=>setTab(x)}>{x}{x==="member registrations"?` (${members.filter(m=>m.role==="member"&&m.member_status==="pending").length})`:""}</button>)}</div>
 {tab==="member registrations"&&<div className="admin-list"><div className="section-title" style={{textAlign:"left",marginBottom:18}}><h3>Member account registrations</h3><p>Review new member accounts here. Approving a registration does not grant administrator privileges.</p></div>{members.filter(m=>m.role==="member"&&m.member_status==="pending").map(m=><article className="admin-item" key={m.id}><div><span className="status pending">Pending approval</span><h3>{m.full_name||"New member"}</h3><p>{m.email||"No email"} · {m.phone||"No phone"}</p><small>Registered {new Date(m.created_at).toLocaleString()}</small></div><div className="actions"><button className="btn small gold" onClick={()=>reviewMemberRegistration(m.id,"approved")}>Approve member</button><button className="btn small outline" onClick={()=>reviewMemberRegistration(m.id,"rejected")}>Reject</button></div></article>)}{!members.some(m=>m.role==="member"&&m.member_status==="pending")&&<Empty text="There are no member registrations waiting for approval."/>}</div>}
 {tab==="applications"&&<div className="admin-list">{applications.map(a=><article className="admin-item" key={a.id}><div><span className={"status "+a.status}>{a.status}</span><h3>{a.profiles?.full_name||a.profiles?.email}</h3><p>{a.profiles?.email} · {a.profiles?.phone}</p><p>{(a.application_units||[]).map(u=>`${u.units?.name}: ${u.level}`).join(" · ")}</p><small>Submitted {new Date(a.created_at).toLocaleString()}</small></div><div className="actions"><button className="btn small gold" onClick={()=>approve(a.id,"approved")}>Approve</button><button className="btn small outline" onClick={()=>approve(a.id,"rejected")}>Reject</button></div></article>)}{!applications.length&&<Empty text="No applications yet."/ >}</div>}
 {tab==="admin applicants"&&<div className="admin-list">{adminApplications.map(a=><article className="admin-item" key={a.id}><div><span className={`status ${a.status}`}>{a.status}</span><h3>{a.full_name||a.applicant?.full_name||"Applicant"}</h3><p>{a.email||a.applicant?.email||""}</p><small>Submitted {new Date(a.created_at).toLocaleString()}</small></div>{a.status==="pending"&&<div className="actions"><button className="btn small gold" onClick={()=>reviewAdminApplication(a.id,"approved")}>Approve</button><button className="btn small outline" onClick={()=>reviewAdminApplication(a.id,"rejected")}>Reject</button></div>}</article>)}{!adminApplications.length&&<Empty text="No administrator applications yet."/>}<p className="fineprint">Approvals require verified email and an available administrator slot. The database enforces the maximum of five administrators.</p></div>}
 {tab==="members"&&<div className="table-wrap"><table><thead><tr><th>Photo</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Registration</th></tr></thead><tbody>{members.map(m=><tr key={m.id}><td>{m.avatar_url?<img className="table-avatar" src={m.avatar_url}/>:<UserCircle/>}</td><td>{m.full_name}</td><td>{m.email}</td><td>{m.phone}</td><td>{m.role}</td><td><span className={"status "+(m.member_status||"pending")}>{m.member_status||"pending"}</span></td></tr>)}</tbody></table></div>}
 {tab==="leadership"&&<div className="leadership-admin"><form className="form-panel" onSubmit={saveLeader}><h3>{editingLeader?"Edit leadership position":"Add leadership position"}</h3><label className="field-label">Position title<input required value={position} onChange={e=>setPosition(e.target.value)} placeholder="e.g. IT & Media Leader"/></label><label className="field-label">Assign registered member<select value={leaderId} onChange={e=>setLeaderId(e.target.value)}><option value="">Vacant / not assigned</option>{members.map(m=><option key={m.id} value={m.id}>{m.full_name||m.email}</option>)}</select></label><label className="field-label">Reports to / parent position<select value={parentId} onChange={e=>setParentId(e.target.value)}><option value="">Top-level position</option>{leadership.filter(x=>x.id!==editingLeader).map(x=><option key={x.id} value={x.id}>{x.position_title}</option>)}</select></label><label className="field-label">Responsibilities / description<textarea rows="3" value={leaderDescription} onChange={e=>setLeaderDescription(e.target.value)}/></label><label className="field-label">Tenure / term<input value={term} onChange={e=>setTerm(e.target.value)} placeholder="e.g. 2026–2027"/></label><label className="field-label">Display order<input type="number" min="1" value={sortOrder} onChange={e=>setSortOrder(e.target.value)}/></label><div className="actions"><button className="btn gold"><Save size={15}/>Save position</button>{editingLeader&&<button type="button" className="btn outline" onClick={()=>{setEditingLeader(null);setPosition("");setLeaderId("");setParentId("");setLeaderDescription("");setTerm("")}}>Cancel</button>}</div></form><div className="admin-list">{leadership.map(x=><article className="admin-item" key={x.id}><div className="leader-admin-person">{x.profiles?.avatar_url?<img src={x.profiles.avatar_url}/>:<UserCircle/>}<div><b>{x.position_title}</b><p>{x.profiles?.full_name||"Vacant"}</p><small>{x.term||"No term specified"}</small></div></div><div className="actions"><button className="btn small outline" onClick={()=>editLeader(x)}>Edit</button><button className="btn small outline" onClick={()=>removeLeader(x.id)}>Remove</button></div></article>)}</div></div>}
 {tab==="resources"&&<><form className="form-panel" onSubmit={addResource}><h3>Publish a learning resource</h3><label className="field-label">Title<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label className="field-label">Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label><label className="field-label">Type<select value={type} onChange={e=>setType(e.target.value)}><option value="video">Video tutorial</option><option value="document">Document</option><option value="lut">LUT / Preset</option><option value="link">External link</option></select></label><label className="field-label">Resource URL<input required type="url" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://..."/></label><button className="btn gold">Publish resource</button></form><div className="admin-list">{resources.map(r=><div className="admin-item" key={r.id}><div><b>{r.title}</b><p>{r.resource_type} · {r.file_url}</p></div></div>)}</div></>}

 {tab==="events"&&<div className="leadership-admin"><form className="form-panel" onSubmit={saveEvent}><h3>{editingEvent?"Edit event":"Publish a department event"}</h3><label className="field-label">Event title<input required value={eventTitle} onChange={e=>setEventTitle(e.target.value)} placeholder="e.g. Media Department Training"/></label><label className="field-label">Description<textarea required rows="5" value={eventDescription} onChange={e=>setEventDescription(e.target.value)} placeholder="Describe the event, activities and important details..."/></label><label className="field-label">Venue<input value={eventVenue} onChange={e=>setEventVenue(e.target.value)} placeholder="e.g. Shekinah Calvary Temple"/></label><label className="field-label">Event date<input required type="date" value={eventDate} onChange={e=>setEventDate(e.target.value)}/></label><div className="form-grid"><label className="field-label">Start time<input type="time" value={eventStart} onChange={e=>setEventStart(e.target.value)}/></label><label className="field-label">End time<input type="time" value={eventEnd} onChange={e=>setEventEnd(e.target.value)}/></label></div><label className="field-label">Cover photo or video<input id="event-cover-file" type="file" accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v" onChange={e=>setEventCover(e.target.files?.[0]||null)}/></label><label className="field-label">Gallery photos and videos<input id="event-gallery-files" type="file" accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v" multiple onChange={e=>setEventGallery(Array.from(e.target.files||[]))}/></label><label className="field-label" style={{display:"flex",alignItems:"center",gap:10}}><input type="checkbox" checked={eventPublished} onChange={e=>setEventPublished(e.target.checked)}/> Publish this event</label><div className="actions"><button className="btn gold" disabled={savingEvent}>{savingEvent?(editingEvent?"Saving changes…":"Publishing event…"):(editingEvent?"Save event changes":"Publish event")}</button>{editingEvent&&<button type="button" className="btn outline" onClick={resetEventForm}>Cancel edit</button>}</div></form><div className="admin-list"><h3>Manage published and draft events</h3>{adminEvents.map(event=><article className="admin-item" key={event.id}><div>{event.cover_image_url&&<img src={event.cover_image_url} alt="" style={{width:110,height:75,objectFit:"cover",borderRadius:8}}/>}<b>{event.title}</b><p>{event.event_date} · {event.venue||"Venue not specified"}</p><small>{event.published?"Published":"Draft"} · {(event.gallery_image_urls||[]).length} gallery photos</small></div><div className="actions"><button type="button" className="btn small outline" onClick={()=>beginEditEvent(event)}>Edit</button><button type="button" className="btn small outline" onClick={()=>deleteEvent(event.id)}>Delete</button></div></article>)}{!adminEvents.length&&<Empty text="No events have been created yet."/>}</div></div>}
 {tab==="news"&&<form className="form-panel" onSubmit={addNews}><h3>Publish news or service recap</h3><label className="field-label">Event / Service name<input required value={eventName} onChange={e=>setEventName(e.target.value)} placeholder="e.g. Sunday Service, Youth Conference, Inreach"/></label><label className="field-label">Recap / News title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Powerful Sunday Worship and Ministry"/></label><label className="field-label">Category<select value={category} onChange={e=>setCategory(e.target.value)}><option>Sunday Service</option><option>Church Event</option><option>Conference</option><option>Mission / Outreach</option><option>Training</option><option>Department News</option><option>Other</option></select></label><label className="field-label">Recap / Content<textarea required rows="6" value={body} onChange={e=>setBody(e.target.value)} placeholder="Write what happened, key moments, highlights and acknowledgements..."/></label><label className="field-label">Upload photos and videos<input id="announcement-media-files" type="file" accept="image/*,video/mp4,video/webm,video/quicktime,video/x-m4v" multiple onChange={e=>{setMediaFiles(Array.from(e.target.files||[]));}}/></label><p className="fineprint"><strong>You can select multiple photos and videos.</strong></p>{mediaFiles.length>0&&<div className="fineprint">{mediaFiles.map((f,i)=><div key={`${f.name}-${i}`}>{f.name} · {(f.size/1024/1024).toFixed(1)} MB</div>)}</div>}<button className="btn gold" disabled={uploadingNews}>{uploadingNews?"Uploading media and publishing…":"Publish announcement"}</button></form>}
 </section>}
function Footer({t}){return <footer><div><b>TAG - SCT MEDIA DEPARTMENT</b><span>{BRAND}</span></div><p>© {new Date().getFullYear()} TAG - SCT. {t("Creativity · Technology · Service","Ubunifu · Teknolojia · Huduma")}</p></footer>}
