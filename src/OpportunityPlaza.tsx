import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, Compass, FlaskConical, Gamepad2, MapPin, Trophy, Wallet, X } from "lucide-react";
import "./opportunity-plaza.css";

const GAME_URL = "https://skill-swipe-arcade-test-aaronmoonjr-3945.vercel.app/";
const BASE = import.meta.env.BASE_URL + "opportunity-plaza/";
const CAREER_BASE = import.meta.env.BASE_URL + "career-tree-next/";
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
  { id: "resource", title: "Resource Hub", immersive: [84, 78], relaxed: [82, 77] },
] as const;
const RANKINGS = {
  week: [["MayaQuest", 2480], ["AlexMoves", 2310], ["JordanStar", 2155], ["SkillScout", 1890], ["TaylorPlays", 1760]],
  all: [["JordanStar", 12850], ["MayaQuest", 11940], ["TaylorPlays", 10420], ["AlexMoves", 9850], ["SkillScout", 8720]],
} as const;

export function OpportunityPlaza({ alternateWorld, initialScreen = "map", onClose }: {
  alternateWorld: boolean; initialScreen?: "map" | "lab"; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const arcadeEntry = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const labEntry = useRef<HTMLButtonElement>(null);
  const [screen, setScreen] = useState<"map" | "arcade" | "renegade" | "lab">(initialScreen);
  const inDestination = screen !== "map";
  const arcade = screen === "arcade" || screen === "renegade";
  const playingRenegade = screen === "renegade";
  const lab = screen === "lab";
  const [period, setPeriod] = useState<"week" | "all">("week");
  const [failedArtwork, setFailedArtwork] = useState<string[]>([]);
  const artwork = BASE + (alternateWorld ? "relaxed.webp" : "immersive.webp");
  const missingArtwork = failedArtwork.includes(artwork);
  useEffect(() => {
    const el = dialog.current;
    const previous = document.activeElement as HTMLElement | null;
    if (el && !el.open) el.showModal();
    return () => { if (el?.open) el.close(); previous?.focus(); };
  }, []);
  useEffect(() => { if (screen !== "map") back.current?.focus(); }, [screen]);
  function leaveDestination() {
    if (playingRenegade) {
      setScreen("arcade");
      return;
    }
    const entry = lab ? labEntry : arcadeEntry;
    setScreen("map");
    requestAnimationFrame(() => entry.current?.focus());
  }

  return <dialog className="lu-plaza" ref={dialog} aria-labelledby="lu-plaza-title"
    onCancel={event => { event.preventDefault(); if (inDestination) leaveDestination(); else onClose(); }}>
    <div className="lu-plaza-header">
      <button type="button" className="lu-plaza-back" ref={back} onClick={inDestination ? leaveDestination : onClose}>
        <ArrowLeft size={18} /> {playingRenegade ? "Return to Arcade" : inDestination ? "Return to Plaza" : "Return to Opportunity City"}
      </button>
      <button type="button" className="lu-plaza-close" aria-label="Return to Opportunity City" onClick={onClose}><X size={22} /></button>
    </div>
    <div className="lu-plaza-content">
      <p className="lu-plaza-kicker">LEVEL UP · OPPORTUNITY CITY</p>
      <h1 id="lu-plaza-title">{playingRenegade ? "Resume Renegade" : arcade ? "ARCADE" : lab ? "Career Lab" : "Opportunity Plaza"}</h1>
      <p>{arcade ? "Play. Practice. Compete." : lab ? "Explore career possibilities and see how they could fit your life." : "Explore at your own pace. Play, practice and discover new opportunities."}</p>
      {screen === "map" ? <>
        <div className="lu-plaza-map" data-artwork-missing={missingArtwork}>
          {!missingArtwork && <img key={artwork} src={artwork} alt={alternateWorld ? "Illustrated plaza with golden paths, five buildings and a central fountain" : "Neon pedestrian plaza at twilight with an open arcade and Career Lab"} onError={() => setFailedArtwork(old => [...old, artwork])} />}
          {missingArtwork && <p className="lu-plaza-missing" role="status">Plaza artwork is unavailable. You can still enter ARCADE and Career Lab.</p>}
          {DESTINATIONS.map(destination => {
            const [x,y] = alternateWorld ? destination.relaxed : destination.immersive;
            const style = { left: x + "%", top: y + "%" };
            return destination.id === "arcade" || destination.id === "lab" ?
              <button type="button" key={destination.id} ref={destination.id === "arcade" ? arcadeEntry : labEntry} className={`lu-plaza-spot lu-plaza-open lu-plaza-spot-${destination.id}`} style={style} onClick={() => setScreen(destination.id === "arcade" ? "arcade" : "lab")} aria-label={`Enter ${destination.title}`}>
                {destination.id === "arcade" ? <Gamepad2 size={18} /> : <FlaskConical size={18} />} <strong>{destination.title}</strong><small>OPEN NOW</small>
              </button> :
              <div key={destination.id} className="lu-plaza-spot lu-plaza-soon" style={style}>
                <strong>{destination.title}</strong><small>COMING SOON</small>
              </div>;
          })}
        </div>
        <p className="lu-plaza-note">Optional destinations · Explore at your own pace.</p>
      </> : lab ? <section className="lu-plaza-lab" aria-label="Career Lab activities">
        {CAREER_ACTIVITIES.map(({ title, description, href, Icon }) => <a key={href} className="lu-plaza-activity" href={CAREER_BASE + href + "?careerFrom=plaza"}>
          <Icon size={32} aria-hidden="true" />
          <h2>{title}</h2>
          <p>{description}</p>
          <span>Open activity <ArrowUpRight size={16} aria-hidden="true" /></span>
        </a>)}
        <p className="lu-plaza-note">Explore any activity and return directly to Career Lab. Your existing activity progress is preserved.</p>
      </section> : playingRenegade ? <iframe className="lu-arcade-game" title="Resume Renegade" src={import.meta.env.BASE_URL + "arcade/resume-renegade.html"} /> : <>
      <section className="lu-arcade-interior" aria-label="Arcade machines">
        <p>Choose a machine to play. More games are coming soon.</p>
        <div className="lu-arcade-scene">
          <img src={import.meta.env.BASE_URL + (alternateWorld ? "arcade/classic.webp" : "arcade/immersive.webp")} alt="Nova welcomes you to an arcade with seven game machines." />
          <a className="lu-arcade-machine lu-arcade-skill" href={GAME_URL} target="_blank" rel="noopener noreferrer" aria-label="Play Skill Swipe, opens in a new tab"><span>Skill Swipe</span></a>
          <button type="button" className="lu-arcade-machine lu-arcade-resume" onClick={() => setScreen("renegade")} aria-label="Play Resume Renegade"><span>Resume Renegade</span></button>
          {[12, 47, 58, 69, 80].map((x, i) => <div className="lu-arcade-machine lu-arcade-soon" style={{ left: `${x}%` }} key={x} aria-label={`Game machine ${i + 3}: coming soon`}><span>Coming soon</span></div>)}
        </div>
        <div className="lu-arcade-options">
          <a className="lu-plaza-play" href={GAME_URL} target="_blank" rel="noopener noreferrer">Play Skill Swipe ↗</a>
          <button type="button" className="lu-plaza-play" onClick={() => setScreen("renegade")}>Play Resume Renegade</button>
        </div>
        <p className="lu-plaza-note">Five more machines coming soon · Arcade Points are separate from Learning Points.</p>
      </section>
      <div className="lu-plaza-lobby">
        <section className="lu-plaza-panel">
          <p className="lu-plaza-kicker">DISCOVERY DISTRICT · 6 CHALLENGES</p>
          <h2>Skill Swipe ⚡</h2>
          <p>Connect letters, discover lesson vocabulary and earn Arcade Points.</p>
          <a className="lu-plaza-play" href={GAME_URL} target="_blank" rel="noopener noreferrer">Play Skill Swipe</a>
          <div className="lu-plaza-mobile">
            <svg className="lu-plaza-qr" role="img" aria-label="QR code for Skill Swipe mobile game" viewBox="0 0 41 41" shapeRendering="crispEdges"><rect width="41" height="41" fill="white"/><path fill="#101827" d="M4 4h1v1h-1zM5 4h1v1h-1zM6 4h1v1h-1zM7 4h1v1h-1zM8 4h1v1h-1zM9 4h1v1h-1zM10 4h1v1h-1zM12 4h1v1h-1zM13 4h1v1h-1zM16 4h1v1h-1zM17 4h1v1h-1zM18 4h1v1h-1zM20 4h1v1h-1zM23 4h1v1h-1zM24 4h1v1h-1zM25 4h1v1h-1zM27 4h1v1h-1zM28 4h1v1h-1zM30 4h1v1h-1zM31 4h1v1h-1zM32 4h1v1h-1zM33 4h1v1h-1zM34 4h1v1h-1zM35 4h1v1h-1zM36 4h1v1h-1zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM13 5h1v1h-1zM14 5h1v1h-1zM16 5h1v1h-1zM17 5h1v1h-1zM20 5h1v1h-1zM25 5h1v1h-1zM27 5h1v1h-1zM30 5h1v1h-1zM36 5h1v1h-1zM4 6h1v1h-1zM6 6h1v1h-1zM7 6h1v1h-1zM8 6h1v1h-1zM10 6h1v1h-1zM13 6h1v1h-1zM14 6h1v1h-1zM15 6h1v1h-1zM22 6h1v1h-1zM23 6h1v1h-1zM28 6h1v1h-1zM30 6h1v1h-1zM32 6h1v1h-1zM33 6h1v1h-1zM34 6h1v1h-1zM36 6h1v1h-1zM4 7h1v1h-1zM6 7h1v1h-1zM7 7h1v1h-1zM8 7h1v1h-1zM10 7h1v1h-1zM12 7h1v1h-1zM14 7h1v1h-1zM15 7h1v1h-1zM16 7h1v1h-1zM18 7h1v1h-1zM19 7h1v1h-1zM21 7h1v1h-1zM27 7h1v1h-1zM30 7h1v1h-1zM32 7h1v1h-1zM33 7h1v1h-1zM34 7h1v1h-1zM36 7h1v1h-1zM4 8h1v1h-1zM6 8h1v1h-1zM7 8h1v1h-1zM8 8h1v1h-1zM10 8h1v1h-1zM13 8h1v1h-1zM14 8h1v1h-1zM15 8h1v1h-1zM18 8h1v1h-1zM21 8h1v1h-1zM23 8h1v1h-1zM25 8h1v1h-1zM26 8h1v1h-1zM30 8h1v1h-1zM32 8h1v1h-1zM33 8h1v1h-1zM34 8h1v1h-1zM36 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM21 9h1v1h-1zM23 9h1v1h-1zM28 9h1v1h-1zM30 9h1v1h-1zM36 9h1v1h-1zM4 10h1v1h-1zM5 10h1v1h-1zM6 10h1v1h-1zM7 10h1v1h-1zM8 10h1v1h-1zM9 10h1v1h-1zM10 10h1v1h-1zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h1v1h-1zM28 10h1v1h-1zM30 10h1v1h-1zM31 10h1v1h-1zM32 10h1v1h-1zM33 10h1v1h-1zM34 10h1v1h-1zM35 10h1v1h-1zM36 10h1v1h-1zM12 11h1v1h-1zM19 11h1v1h-1zM20 11h1v1h-1zM21 11h1v1h-1zM23 11h1v1h-1zM24 11h1v1h-1zM26 11h1v1h-1zM27 11h1v1h-1zM28 11h1v1h-1zM4 12h1v1h-1zM6 12h1v1h-1zM7 12h1v1h-1zM9 12h1v1h-1zM10 12h1v1h-1zM11 12h1v1h-1zM14 12h1v1h-1zM15 12h1v1h-1zM16 12h1v1h-1zM18 12h1v1h-1zM19 12h1v1h-1zM20 12h1v1h-1zM21 12h1v1h-1zM22 12h1v1h-1zM23 12h1v1h-1zM25 12h1v1h-1zM27 12h1v1h-1zM30 12h1v1h-1zM33 12h1v1h-1zM35 12h1v1h-1zM36 12h1v1h-1zM5 13h1v1h-1zM8 13h1v1h-1zM15 13h1v1h-1zM16 13h1v1h-1zM18 13h1v1h-1zM20 13h1v1h-1zM22 13h1v1h-1zM23 13h1v1h-1zM24 13h1v1h-1zM26 13h1v1h-1zM27 13h1v1h-1zM30 13h1v1h-1zM31 13h1v1h-1zM33 13h1v1h-1zM34 13h1v1h-1zM36 13h1v1h-1zM5 14h1v1h-1zM6 14h1v1h-1zM10 14h1v1h-1zM12 14h1v1h-1zM16 14h1v1h-1zM18 14h1v1h-1zM21 14h1v1h-1zM22 14h1v1h-1zM27 14h1v1h-1zM29 14h1v1h-1zM31 14h1v1h-1zM32 14h1v1h-1zM33 14h1v1h-1zM35 14h1v1h-1zM36 14h1v1h-1zM8 15h1v1h-1zM9 15h1v1h-1zM11 15h1v1h-1zM14 15h1v1h-1zM16 15h1v1h-1zM17 15h1v1h-1zM18 15h1v1h-1zM22 15h1v1h-1zM23 15h1v1h-1zM24 15h1v1h-1zM28 15h1v1h-1zM30 15h1v1h-1zM31 15h1v1h-1zM33 15h1v1h-1zM5 16h1v1h-1zM7 16h1v1h-1zM8 16h1v1h-1zM9 16h1v1h-1zM10 16h1v1h-1zM11 16h1v1h-1zM13 16h1v1h-1zM14 16h1v1h-1zM16 16h1v1h-1zM19 16h1v1h-1zM21 16h1v1h-1zM23 16h1v1h-1zM24 16h1v1h-1zM27 16h1v1h-1zM28 16h1v1h-1zM29 16h1v1h-1zM31 16h1v1h-1zM32 16h1v1h-1zM33 16h1v1h-1zM6 17h1v1h-1zM9 17h1v1h-1zM11 17h1v1h-1zM12 17h1v1h-1zM14 17h1v1h-1zM16 17h1v1h-1zM17 17h1v1h-1zM19 17h1v1h-1zM21 17h1v1h-1zM23 17h1v1h-1zM26 17h1v1h-1zM31 17h1v1h-1zM33 17h1v1h-1zM35 17h1v1h-1zM5 18h1v1h-1zM6 18h1v1h-1zM8 18h1v1h-1zM9 18h1v1h-1zM10 18h1v1h-1zM11 18h1v1h-1zM12 18h1v1h-1zM15 18h1v1h-1zM17 18h1v1h-1zM20 18h1v1h-1zM21 18h1v1h-1zM23 18h1v1h-1zM24 18h1v1h-1zM25 18h1v1h-1zM26 18h1v1h-1zM30 18h1v1h-1zM31 18h1v1h-1zM32 18h1v1h-1zM33 18h1v1h-1zM5 19h1v1h-1zM7 19h1v1h-1zM9 19h1v1h-1zM13 19h1v1h-1zM14 19h1v1h-1zM15 19h1v1h-1zM16 19h1v1h-1zM18 19h1v1h-1zM19 19h1v1h-1zM24 19h1v1h-1zM25 19h1v1h-1zM26 19h1v1h-1zM27 19h1v1h-1zM28 19h1v1h-1zM29 19h1v1h-1zM30 19h1v1h-1zM32 19h1v1h-1zM33 19h1v1h-1zM34 19h1v1h-1zM5 20h1v1h-1zM10 20h1v1h-1zM14 20h1v1h-1zM20 20h1v1h-1zM22 20h1v1h-1zM24 20h1v1h-1zM25 20h1v1h-1zM26 20h1v1h-1zM27 20h1v1h-1zM29 20h1v1h-1zM30 20h1v1h-1zM32 20h1v1h-1zM34 20h1v1h-1zM4 21h1v1h-1zM5 21h1v1h-1zM6 21h1v1h-1zM8 21h1v1h-1zM9 21h1v1h-1zM11 21h1v1h-1zM13 21h1v1h-1zM15 21h1v1h-1zM19 21h1v1h-1zM21 21h1v1h-1zM27 21h1v1h-1zM28 21h1v1h-1zM30 21h1v1h-1zM32 21h1v1h-1zM33 21h1v1h-1zM35 21h1v1h-1zM36 21h1v1h-1zM5 22h1v1h-1zM6 22h1v1h-1zM8 22h1v1h-1zM9 22h1v1h-1zM10 22h1v1h-1zM12 22h1v1h-1zM13 22h1v1h-1zM14 22h1v1h-1zM15 22h1v1h-1zM16 22h1v1h-1zM19 22h1v1h-1zM20 22h1v1h-1zM24 22h1v1h-1zM25 22h1v1h-1zM26 22h1v1h-1zM29 22h1v1h-1zM30 22h1v1h-1zM31 22h1v1h-1zM32 22h1v1h-1zM34 22h1v1h-1zM35 22h1v1h-1zM4 23h1v1h-1zM8 23h1v1h-1zM9 23h1v1h-1zM14 23h1v1h-1zM15 23h1v1h-1zM20 23h1v1h-1zM21 23h1v1h-1zM27 23h1v1h-1zM29 23h1v1h-1zM32 23h1v1h-1zM35 23h1v1h-1zM36 23h1v1h-1zM6 24h1v1h-1zM7 24h1v1h-1zM10 24h1v1h-1zM13 24h1v1h-1zM14 24h1v1h-1zM16 24h1v1h-1zM18 24h1v1h-1zM19 24h1v1h-1zM21 24h1v1h-1zM23 24h1v1h-1zM25 24h1v1h-1zM26 24h1v1h-1zM27 24h1v1h-1zM28 24h1v1h-1zM33 24h1v1h-1zM34 24h1v1h-1zM36 24h1v1h-1zM4 25h1v1h-1zM5 25h1v1h-1zM9 25h1v1h-1zM16 25h1v1h-1zM18 25h1v1h-1zM20 25h1v1h-1zM22 25h1v1h-1zM23 25h1v1h-1zM24 25h1v1h-1zM25 25h1v1h-1zM26 25h1v1h-1zM27 25h1v1h-1zM30 25h1v1h-1zM34 25h1v1h-1zM36 25h1v1h-1zM8 26h1v1h-1zM10 26h1v1h-1zM12 26h1v1h-1zM13 26h1v1h-1zM14 26h1v1h-1zM15 26h1v1h-1zM16 26h1v1h-1zM17 26h1v1h-1zM18 26h1v1h-1zM21 26h1v1h-1zM24 26h1v1h-1zM25 26h1v1h-1zM26 26h1v1h-1zM27 26h1v1h-1zM30 26h1v1h-1zM32 26h1v1h-1zM33 26h1v1h-1zM34 26h1v1h-1zM35 26h1v1h-1zM36 26h1v1h-1zM5 27h1v1h-1zM11 27h1v1h-1zM13 27h1v1h-1zM15 27h1v1h-1zM17 27h1v1h-1zM18 27h1v1h-1zM20 27h1v1h-1zM22 27h1v1h-1zM24 27h1v1h-1zM27 27h1v1h-1zM30 27h1v1h-1zM31 27h1v1h-1zM33 27h1v1h-1zM35 27h1v1h-1zM4 28h1v1h-1zM6 28h1v1h-1zM7 28h1v1h-1zM9 28h1v1h-1zM10 28h1v1h-1zM11 28h1v1h-1zM13 28h1v1h-1zM15 28h1v1h-1zM17 28h1v1h-1zM18 28h1v1h-1zM19 28h1v1h-1zM21 28h1v1h-1zM26 28h1v1h-1zM27 28h1v1h-1zM28 28h1v1h-1zM29 28h1v1h-1zM30 28h1v1h-1zM31 28h1v1h-1zM32 28h1v1h-1zM35 28h1v1h-1zM36 28h1v1h-1zM12 29h1v1h-1zM15 29h1v1h-1zM18 29h1v1h-1zM19 29h1v1h-1zM23 29h1v1h-1zM27 29h1v1h-1zM28 29h1v1h-1zM32 29h1v1h-1zM33 29h1v1h-1zM4 30h1v1h-1zM5 30h1v1h-1zM6 30h1v1h-1zM7 30h1v1h-1zM8 30h1v1h-1zM9 30h1v1h-1zM10 30h1v1h-1zM12 30h1v1h-1zM13 30h1v1h-1zM16 30h1v1h-1zM17 30h1v1h-1zM18 30h1v1h-1zM21 30h1v1h-1zM22 30h1v1h-1zM23 30h1v1h-1zM27 30h1v1h-1zM28 30h1v1h-1zM30 30h1v1h-1zM32 30h1v1h-1zM35 30h1v1h-1zM4 31h1v1h-1zM10 31h1v1h-1zM12 31h1v1h-1zM13 31h1v1h-1zM14 31h1v1h-1zM16 31h1v1h-1zM17 31h1v1h-1zM18 31h1v1h-1zM19 31h1v1h-1zM20 31h1v1h-1zM22 31h1v1h-1zM25 31h1v1h-1zM26 31h1v1h-1zM27 31h1v1h-1zM28 31h1v1h-1zM32 31h1v1h-1zM33 31h1v1h-1zM34 31h1v1h-1zM4 32h1v1h-1zM6 32h1v1h-1zM7 32h1v1h-1zM8 32h1v1h-1zM10 32h1v1h-1zM13 32h1v1h-1zM15 32h1v1h-1zM18 32h1v1h-1zM20 32h1v1h-1zM22 32h1v1h-1zM25 32h1v1h-1zM27 32h1v1h-1zM28 32h1v1h-1zM29 32h1v1h-1zM30 32h1v1h-1zM31 32h1v1h-1zM32 32h1v1h-1zM34 32h1v1h-1zM35 32h1v1h-1zM36 32h1v1h-1zM4 33h1v1h-1zM6 33h1v1h-1zM7 33h1v1h-1zM8 33h1v1h-1zM10 33h1v1h-1zM12 33h1v1h-1zM14 33h1v1h-1zM16 33h1v1h-1zM17 33h1v1h-1zM19 33h1v1h-1zM24 33h1v1h-1zM25 33h1v1h-1zM26 33h1v1h-1zM27 33h1v1h-1zM28 33h1v1h-1zM31 33h1v1h-1zM33 33h1v1h-1zM34 33h1v1h-1zM36 33h1v1h-1zM4 34h1v1h-1zM6 34h1v1h-1zM7 34h1v1h-1zM8 34h1v1h-1zM10 34h1v1h-1zM12 34h1v1h-1zM13 34h1v1h-1zM14 34h1v1h-1zM18 34h1v1h-1zM19 34h1v1h-1zM20 34h1v1h-1zM25 34h1v1h-1zM30 34h1v1h-1zM31 34h1v1h-1zM33 34h1v1h-1zM4 35h1v1h-1zM10 35h1v1h-1zM13 35h1v1h-1zM14 35h1v1h-1zM16 35h1v1h-1zM21 35h1v1h-1zM23 35h1v1h-1zM26 35h1v1h-1zM27 35h1v1h-1zM28 35h1v1h-1zM29 35h1v1h-1zM31 35h1v1h-1zM32 35h1v1h-1zM36 35h1v1h-1zM4 36h1v1h-1zM5 36h1v1h-1zM6 36h1v1h-1zM7 36h1v1h-1zM8 36h1v1h-1zM9 36h1v1h-1zM10 36h1v1h-1zM12 36h1v1h-1zM13 36h1v1h-1zM14 36h1v1h-1zM15 36h1v1h-1zM20 36h1v1h-1zM21 36h1v1h-1zM22 36h1v1h-1zM24 36h1v1h-1zM25 36h1v1h-1zM27 36h1v1h-1zM29 36h1v1h-1zM30 36h1v1h-1zM32 36h1v1h-1zM34 36h1v1h-1z"/></svg>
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
