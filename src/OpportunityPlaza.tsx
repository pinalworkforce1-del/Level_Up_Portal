import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, Compass, FlaskConical, Gamepad2, GraduationCap, MapPin, MessagesSquare, Trophy, Video, Wallet, X } from "lucide-react";
import "./opportunity-plaza.css";
import { workshopCatalog, assignmentStatus, dateLabel, visitedCount, type WorkshopAssignment, type WorkshopScreen } from "./workshopAssignments";

const GAME_URL = import.meta.env.BASE_URL + "arcade/skill-swipe.html";
const BASE = import.meta.env.BASE_URL + "opportunity-plaza/";
const CAREER_BASE = import.meta.env.BASE_URL + "career-tree-next/";
const WORKSHOP_BASE = import.meta.env.BASE_URL + "virtual-career-center/";
const JACQUELINE_URL = CAREER_BASE + "ready-2-work/live-interview-pilot.html?source=virtual-career-center";
const WORKSHOPS = [
  { id: "resume101", title: "Resume 101", description: "Build a focused résumé, highlight transferable skills and prepare a targeted action plan.", href: "resume-101.html", image: "assets/resume101/hero.png" },
  { id: "interview101", title: "Interview 101", description: "Prepare for interviews, practice STAR answers and work through six recorded questions.", href: "interviews-101.html", image: "assets/interview101/hero.png" },
  { id: "softskills101", title: "Soft Skills 101", description: "Explore 15 workplace skills, match real behaviors and create a personal growth plan.", href: "soft-skills-101.html", image: "soft-skills-hero.webp" },
] as const;

const VCC_STATIONS = [
  { id: "workshops", title: "Workshops", Icon: GraduationCap, immersive: [16, 24], classic: [17, 18] },
  { id: "coach", title: "AI Career Coach", Icon: MessagesSquare, immersive: [16, 75], classic: [17, 70] },
  { id: "interview", title: "Mock Interview", Icon: Video, immersive: [86, 24], classic: [86, 18] },
  { id: "exploration", title: "Career Exploration", Icon: Compass, immersive: [84, 80], classic: [84, 77] },
] as const;
const CAREER_ACTIVITIES = [
  { title: "Discover Me", description: "Explore your interests with the O*NET Mini Interest Profiler.", href: "discover-me/", Icon: Compass },
  { title: "Explore Careers", description: "Compare occupations, work preferences, preparation and local labor-market information.", href: "explore-careers/", Icon: MapPin },
  { title: "Work + Life Plan", description: "Compare earnings and everyday expenses to see how a career could support the life you want.", href: "work-life-plan/", Icon: Wallet },
] as const;
const DESTINATIONS = [
  { id: "arcade", title: "ARCADE", immersive: [20, 77], relaxed: [20, 77] },
  { id: "expo", title: "Opportunity EXPO", immersive: [22, 33], relaxed: [22, 34] },
  { id: "nova", title: "Nova's Studio", immersive: [50, 30], relaxed: [50, 25] },
  { id: "lab", title: "Career Lab", immersive: [79, 37], relaxed: [80, 40] },
  { id: "resource", title: "Virtual Career Center", immersive: [84, 78], relaxed: [82, 77] },
] as const;
const RANKINGS = {
  week: [["MayaQuest", 2480], ["AlexMoves", 2310], ["JordanStar", 2155], ["SkillScout", 1890], ["TaylorPlays", 1760]],
  all: [["JordanStar", 12850], ["MayaQuest", 11940], ["TaylorPlays", 10420], ["AlexMoves", 9850], ["SkillScout", 8720]],
} as const;

export function OpportunityPlaza({ alternateWorld, initialScreen = "map", onClose, assignments = [], saveAssignment }: {
  alternateWorld: boolean; initialScreen?: "map" | "lab" | "arcade" | "resource" | WorkshopScreen; onClose: () => void;
  assignments?: WorkshopAssignment[]; saveAssignment?: (id:string,mask:number,complete:boolean)=>Promise<WorkshopAssignment>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const arcadeEntry = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const resourceEntry = useRef<HTMLButtonElement>(null);
  const workshopEntry = useRef<HTMLButtonElement>(null);
  const explorationEntry = useRef<HTMLButtonElement>(null);
  const workshopFrame = useRef<HTMLIFrameElement>(null);
  const skillFrame = useRef<HTMLIFrameElement>(null);
  const rushFrame = useRef<HTMLIFrameElement>(null);
  const paydayFrame = useRef<HTMLIFrameElement>(null);
  const ambientAudio = useRef<HTMLAudioElement>(null);
  const [screen, setScreen] = useState<"map" | "arcade" | "renegade" | "skill" | "rush" | "payday" | "lab" | "resource" | "workshops" | WorkshopScreen>(initialScreen);
  const [ambientOn, setAmbientOn] = useState(() => { try { return localStorage.getItem("levelup-arcade-ambience") !== "off"; } catch { return true; } });
  const inDestination = screen !== "map";
  const arcade = screen === "arcade" || screen === "renegade" || screen === "skill" || screen === "rush" || screen === "payday";
  const playingRenegade = screen === "renegade";
  const playingSkill = screen === "skill";
  const playingRush = screen === "rush";
  const playingPayday = screen === "payday";
  const playingGame = playingRenegade || playingSkill || playingRush || playingPayday;
  const lab = screen === "lab";
  const resource = screen === "resource";
  const workshopList = screen === "workshops";
  const workshop = WORKSHOPS.find(item => item.id === screen);
  const selectedAssignment = assignments.find(a => workshopCatalog[a.workshop].screen === workshop?.id);
  const assignmentRef = useRef(selectedAssignment); assignmentRef.current=selectedAssignment;
  const saveRef = useRef(saveAssignment); saveRef.current=saveAssignment;
  useEffect(()=>{
    if(!workshop)return;
    let active=true;
    const send=(target:Window,data:unknown)=>{if(active&&workshopFrame.current?.contentWindow===target)target.postMessage(data,window.location.origin)};
    const onProgress=(event:MessageEvent)=>{
      const frame=workshopFrame.current?.contentWindow;
      if(!frame||event.origin!==window.location.origin||event.source!==frame)return;
      const a=assignmentRef.current,d=event.data;
      if(d?.type==="levelup-vcc-ready"){
        if(a)send(frame,{type:"levelup-vcc-init",assignmentId:a.id,mask:a.section_mask,completed:!!a.completed_at});
        return;
      }
      if(d?.type!=="levelup-vcc-progress")return;
      if(!a||d.assignmentId!==a.id){send(frame,{type:"levelup-vcc-unavailable"});return}
      const max=(1<<workshopCatalog[a.workshop].total)-1;
      if(!Number.isInteger(d.mask)||d.mask<0||d.mask>max||typeof d.complete!=="boolean"||!saveRef.current)return;
      void saveRef.current(a.id,d.mask,d.complete).then(saved=>{
        send(frame,{type:"levelup-vcc-saved",assignmentId:a.id,mask:saved.section_mask,completed:!!saved.completed_at,completeRequest:d.complete});
      }).catch(error=>send(frame,{type:"levelup-vcc-error",assignmentId:a.id,message:error instanceof Error?error.message:"Could not save. Retry when connected.",completeRequest:d.complete}));
    };
    window.addEventListener("message",onProgress);
    return ()=>{active=false;window.removeEventListener("message",onProgress)};
  },[workshop?.id]);
  useEffect(()=>{
    if(workshop&&workshopFrame.current?.contentWindow){
      workshopFrame.current.contentWindow.postMessage(selectedAssignment?{type:"levelup-vcc-init",assignmentId:selectedAssignment.id,mask:selectedAssignment.section_mask,completed:!!selectedAssignment.completed_at}:{type:"levelup-vcc-unavailable"},window.location.origin);
    }
  },[workshop?.id,selectedAssignment?.id]);
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [failedArtwork, setFailedArtwork] = useState<string[]>([]);
  const artwork = BASE + (alternateWorld ? "relaxed.webp" : "immersive.webp");
  const missingArtwork = failedArtwork.includes(artwork);
  const lobbyArtwork = WORKSHOP_BASE + (alternateWorld ? "lobby-classic.webp" : "lobby-immersive.webp");
  const missingLobbyArtwork = failedArtwork.includes(lobbyArtwork);
  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    if (el && !el.open) el.showModal();
    return () => { if (el?.open) el.close(); previous?.focus(); };
  }, []);
  useEffect(() => { if (screen !== "map") back.current?.focus(); }, [screen]);
  useEffect(() => {
    const audio = ambientAudio.current;
    if (!audio || screen !== "arcade" || alternateWorld || !ambientOn) return;
    let active = true;
    audio.volume = 0.28;
    audio.play().catch(() => { if (active) setAmbientOn(false); });
    return () => { active = false; audio.pause(); audio.currentTime = 0; };
  }, [screen, alternateWorld, ambientOn]);
  function toggleAmbience() {
    const audio = ambientAudio.current;
    if (ambientOn) {
      setAmbientOn(false);
      try { localStorage.setItem("levelup-arcade-ambience", "off"); } catch { /* Settings remain available for this visit. */ }
    } else if (audio) {
      audio.volume = 0.28;
      audio.play().then(() => {
        setAmbientOn(true);
        try { localStorage.setItem("levelup-arcade-ambience", "on"); } catch { /* Settings remain available for this visit. */ }
      }).catch(() => setAmbientOn(false));
    }
  }
  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin === window.location.origin && (event.source === skillFrame.current?.contentWindow || event.source === rushFrame.current?.contentWindow || event.source === paydayFrame.current?.contentWindow) && event.data?.type === "levelup-arcade-return") setScreen("arcade");
      if (event.origin === window.location.origin && event.source === workshopFrame.current?.contentWindow && event.data?.type === "levelup-vcc-return") setScreen("workshops");
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  function leaveDestination() {
    if (playingGame) {
      setScreen("arcade");
      return;
    }
    if (workshop) { setScreen("workshops"); return; }
    if (workshopList) { setScreen("resource"); requestAnimationFrame(()=>workshopEntry.current?.focus()); return; }
    if (lab) { setScreen("resource"); requestAnimationFrame(()=>explorationEntry.current?.focus()); return; }
    const entry = resource ? resourceEntry : arcadeEntry;
    setScreen("map");
    requestAnimationFrame(() => entry.current?.focus());
  }

  return <dialog className="lu-plaza" ref={dialog} aria-labelledby="lu-plaza-title"
    onCancel={event => { event.preventDefault(); if (inDestination) leaveDestination(); else onClose(); }}>
    <div className="lu-plaza-header">
      <button type="button" className="lu-plaza-back" ref={back} onClick={inDestination ? leaveDestination : onClose}>
        <ArrowLeft size={18} /> {workshop ? "Return to Workshops" : (workshopList || lab) ? "Return to Virtual Career Center" : playingGame ? "Return to Arcade" : inDestination ? "Return to Plaza" : "Return to Opportunity City"}
      </button>
      <button type="button" className="lu-plaza-close" aria-label="Return to Opportunity City" onClick={onClose}><X size={22} /></button>
    </div>
    <div className="lu-plaza-content">
      <p className="lu-plaza-kicker">LEVEL UP · OPPORTUNITY CITY</p>
      <h1 id="lu-plaza-title">{workshop ? workshop.title : resource ? "Virtual Career Center" : workshopList ? "Workshops" : playingRenegade ? "Resume Renegade" : playingSkill ? "Skill Swipe" : playingRush ? "Interview Rush" : playingPayday ? "Payday Power-Up" : arcade ? "ARCADE" : lab ? "Career Exploration" : "Opportunity Plaza"}</h1>
      <p>{workshop ? "Practice at your own pace." : resource ? "Explore career services and practice your skills." : workshopList ? "Build practical career skills with self-paced workshops." : arcade ? "Play. Practice. Compete." : lab ? "Explore career possibilities and see how they could fit your life." : "Explore at your own pace. Play, practice and discover new opportunities."}</p>
      {screen === "map" ? <>
        <div className="lu-plaza-map" data-artwork-missing={missingArtwork}>
          {!missingArtwork && <img key={artwork} src={artwork} alt={alternateWorld ? "Illustrated plaza with golden paths, five buildings and a central fountain" : "Neon pedestrian plaza at twilight with an open arcade, Career Lab and Virtual Career Center"} onError={() => setFailedArtwork(old => [...old, artwork])} />}
          {missingArtwork && <p className="lu-plaza-missing" role="status">Plaza artwork is unavailable. You can still enter ARCADE, Career Lab and Virtual Career Center.</p>}
          {DESTINATIONS.map(destination => {
            const [x,y] = alternateWorld ? destination.relaxed : destination.immersive;
            const style = { left: x + "%", top: y + "%" };
            return destination.id === "arcade" || destination.id === "lab" || destination.id === "resource" ?
              <button type="button" key={destination.id} ref={destination.id === "arcade" ? arcadeEntry : destination.id === "resource" ? resourceEntry : undefined} className={`lu-plaza-spot lu-plaza-open lu-plaza-spot-${destination.id}`} style={style} onClick={() => setScreen(destination.id === "arcade" ? "arcade" : destination.id === "lab" ? "lab" : "resource")} aria-label={destination.id === "lab" ? "Open Virtual Career Center career exploration" : `Enter ${destination.title}`}>
                {destination.id === "arcade" ? <Gamepad2 size={18} /> : destination.id === "lab" ? <FlaskConical size={18} /> : <BriefcaseBusiness size={18} />} <strong>{destination.title}</strong><small>OPEN NOW</small>
              </button> :
              <div key={destination.id} className="lu-plaza-spot lu-plaza-soon" style={style}>
                <strong>{destination.title}</strong><small>COMING SOON</small>
              </div>;
          })}
        </div>
        <p className="lu-plaza-note">Optional destinations · Explore at your own pace.</p>
      </> : lab ? <section className="lu-plaza-lab" aria-label="Career Exploration activities">
        {CAREER_ACTIVITIES.map(({ title, description, href, Icon }) => <a key={href} className="lu-plaza-activity" href={CAREER_BASE + href + "?careerFrom=plaza"}>
          <Icon size={32} aria-hidden="true" />
          <h2>{title}</h2>
          <p>{description}</p>
          <span>Open activity <ArrowUpRight size={16} aria-hidden="true" /></span>
        </a>)}
        <p className="lu-plaza-note">Explore any activity and return directly to Career Exploration in the Virtual Career Center. Your existing activity progress is preserved.</p>
      </section> : resource ? <section className="lu-vcc-lobby" aria-label="Virtual Career Center destinations">
        <div className="lu-plaza-map lu-vcc-lobby-map" data-artwork-missing={missingLobbyArtwork}>
          {!missingLobbyArtwork && <img key={lobbyArtwork} src={lobbyArtwork} alt={alternateWorld ? "Classic Virtual Career Center lobby with a workshop classroom, career coach desk, mock interview station and career exploration displays." : "Immersive Virtual Career Center with a glowing workshop classroom, career coach desk, mock interview station, career exploration displays and waterfalls."} onError={() => setFailedArtwork(old => old.includes(lobbyArtwork) ? old : [...old, lobbyArtwork])} />}
          {missingLobbyArtwork && <p className="lu-plaza-missing" role="status">Career Center artwork is unavailable. You can still access workshops, mock interviews and career exploration.</p>}
          {VCC_STATIONS.map(station => {
            const [x,y] = alternateWorld ? station.classic : station.immersive;
            const style = { left: x + "%", top: y + "%" };
            const Icon = station.Icon;
            return station.id === "workshops" ?
              <button key={station.id} type="button" ref={workshopEntry} className="lu-plaza-spot lu-plaza-open lu-vcc-station lu-vcc-station-workshops" style={style} onClick={() => setScreen("workshops")} aria-label="Enter Workshop Center">
                <Icon size={18} aria-hidden="true" /><strong>{station.title}</strong><small>OPEN NOW</small>
              </button> : station.id === "interview" ?
              <button key={station.id} type="button" className="lu-plaza-spot lu-plaza-open lu-vcc-station lu-vcc-station-interview" style={style} onClick={() => window.location.assign(JACQUELINE_URL)} aria-label="Practice a mock interview with Jacqueline">
                <Icon size={18} aria-hidden="true" /><strong>{station.title}</strong><small>OPEN NOW</small>
              </button> : station.id === "exploration" ?
              <button key={station.id} type="button" ref={explorationEntry} className="lu-plaza-spot lu-plaza-open lu-vcc-station lu-vcc-station-exploration" style={style} onClick={() => setScreen("lab")} aria-label="Enter Career Exploration">
                <Icon size={18} aria-hidden="true" /><strong>{station.title}</strong><small>OPEN NOW</small>
              </button> :
              <div key={station.id} className="lu-plaza-spot lu-plaza-soon lu-vcc-station" style={style}>
                <Icon size={18} aria-hidden="true" /><strong>{station.title}</strong><small>COMING SOON</small>
              </div>;
          })}
        </div>
      </section> : workshopList ? <section className="lu-vcc-workshops" aria-label="Virtual Career Center workshops">
        {WORKSHOPS.map(item => { const assigned=assignments.find(a=>workshopCatalog[a.workshop].screen===item.id);return <button key={item.id} type="button" className="lu-vcc-workshop" onClick={() => setScreen(item.id)}>
          <img src={WORKSHOP_BASE + item.image} alt="" loading="lazy" />
          <span className="lu-vcc-workshop-copy"><strong>{item.title}</strong><span>{item.description}</span>{assigned&&<span className="lu-vcc-assigned-tag">{assignmentStatus(assigned)} · {visitedCount(assigned)}/{workshopCatalog[assigned.workshop].total} sections{assigned.completed_at ? "" : assigned.due_date ? " · due "+dateLabel(assigned.due_date) : ""}</span>}<span className="lu-vcc-open">{assigned?.completed_at?"Review workshop":assigned?.started_at?"Continue workshop":"Start workshop"} <ArrowUpRight size={16} aria-hidden="true" /></span></span>
        </button>})}
        <p className="lu-plaza-note">Explore on your own or complete workshops assigned by your coach. Workshops do not change your Opportunity City progress or Learning Points.</p>
      </section> : workshop ? <iframe key={workshop.id} ref={workshopFrame} className="lu-vcc-frame" title={workshop.title} src={WORKSHOP_BASE + workshop.href} allow="microphone 'self'" /> : playingGame ? <iframe ref={playingSkill ? skillFrame : playingRush ? rushFrame : playingPayday ? paydayFrame : undefined} className="lu-arcade-game" title={playingSkill ? "Skill Swipe" : playingRush ? "Interview Rush" : playingPayday ? "Payday Power-Up" : "Resume Renegade"} src={playingSkill ? GAME_URL : import.meta.env.BASE_URL + (playingRush ? "arcade/interview-rush.html" : playingPayday ? "arcade/payday-power-up.html" : "arcade/resume-renegade.html")} /> : <>
      <section className="lu-arcade-interior" aria-label="Arcade machines">
        <p>Choose a machine to play. More games are coming soon.</p>
        {!alternateWorld && <>
          <audio ref={ambientAudio} src={import.meta.env.BASE_URL + "arcade/immersive-ambience.mp3"} loop preload="none" />
          <button type="button" className="lu-arcade-ambience" aria-pressed={ambientOn} onClick={toggleAmbience}>{ambientOn ? "🔊 Arcade sounds on" : "🔇 Arcade sounds off"}</button>
        </>}
        <div className={`lu-arcade-scene${alternateWorld ? "" : " lu-arcade-immersive"}`}>
          <img src={import.meta.env.BASE_URL + (alternateWorld ? "arcade/classic.webp" : "arcade/immersive.webp")} alt="Nova welcomes you to an arcade with seven game machines." />
          {!alternateWorld && <>
            <img className="lu-arcade-nova" src={import.meta.env.BASE_URL + "arcade/immersive.webp"} alt="" aria-hidden="true" />
            <div className="lu-arcade-sparkles" aria-hidden="true"><i /><i /><i /><i /><i /><i /><span /><span /><span /><span /><span /><span /><span /><span /></div>
          </>}
          <button type="button" className="lu-arcade-machine lu-arcade-skill" onClick={() => setScreen("skill")} aria-label="Play Skill Swipe"><span>Skill Swipe</span></button>
          <button type="button" className="lu-arcade-machine lu-arcade-resume" onClick={() => setScreen("renegade")} aria-label="Play Resume Renegade"><span>Resume Renegade</span></button>
          <button type="button" className="lu-arcade-machine" style={{ left: "47%" }} onClick={() => setScreen("rush")} aria-label="Play Interview Rush"><span>Interview Rush</span></button>
          <button type="button" className="lu-arcade-machine" style={{ left: "69%" }} onClick={() => setScreen("payday")} aria-label="Play Payday Power-Up"><span>Payday Power-Up</span></button>
          {[12, 58, 80].map(x => <div className="lu-arcade-machine lu-arcade-soon" style={{ left: `${x}%` }} key={x} aria-label="Game machine: coming soon"><span>Coming soon</span></div>)}
        </div>
        <div className="lu-arcade-options">
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("skill")}>Play Skill Swipe</button>
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("renegade")}>Play Resume Renegade</button>
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("rush")}>Play Interview Rush</button>
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("payday")}>Play Payday Power-Up</button>
        </div>
        <p className="lu-plaza-note">Three more machines coming soon · Arcade Points are separate from Learning Points.</p>
      </section>
      <div className="lu-plaza-lobby">
        <section className="lu-plaza-panel">
          <p className="lu-plaza-kicker">DISCOVERY DISTRICT · 6 CHALLENGES</p>
          <h2>Skill Swipe ⚡</h2>
          <p>Connect letters, discover lesson vocabulary and earn Arcade Points.</p>
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("skill")}>Play Skill Swipe</button>
          <div className="lu-plaza-mobile">
            <img className="lu-plaza-qr" src={import.meta.env.BASE_URL + "arcade/skill-swipe-qr.svg"} alt="QR code for Skill Swipe mobile game" />
            <div><h3>Take the game with you</h3><p>Scan with your phone to open Skill Swipe and play on your own screen.</p><a href={GAME_URL} target="_blank" rel="noopener noreferrer">Open mobile game ↗</a></div>
          </div>
          <p className="lu-plaza-note">Mobile play is available through the prototype. Account pairing and cross-device progress sync are not connected yet.</p>
        </section>
        <section className="lu-plaza-panel">
          <div className="lu-plaza-rank-header"><h2><Trophy size={22} /> Leaderboard</h2><span>Sample rankings</span></div>
          <div className="lu-plaza-modes" role="group" aria-label="Leaderboard period">
            <button type="button" aria-pressed={period === "week"} onClick={() => setPeriod("week")}>This week</button>
            <button type="button" aria-pressed={period === "all"} onClick={() => setPeriod("all")}>All time</button>
          </div>
          <table><thead><tr><th scope="col">Rank</th><th scope="col">Player</th><th scope="col">AP</th></tr></thead><tbody>
            {RANKINGS[period].map(([player, points], i) => <tr key={player}><td>{i + 1}</td><td>{player}</td><td>{points.toLocaleString("en-US")}</td></tr>)}
          </tbody></table>
          <p className="lu-plaza-note">Fictional display names and scores. Arcade Points (AP) are separate from Learning Points. Live rankings are not connected yet.</p>
        </section>
      </div></>}
    </div>
  </dialog>;
}

