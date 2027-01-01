import type { Session } from "@supabase/supabase-js";
import {
  Check,
  ChevronRight,
  Cloud,
  Info,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { configured, redirectUrl, supabase } from "./supabase";
import { OfflinePanel } from "./OfflinePanel";
import { OpportunityPlaza } from "./OpportunityPlaza";
import { flushOfflineProgress, mergeOfflineProgress } from "./offlineProgress";

type ProgressRow = {
  module_id: string;
  xp: number;
  is_complete: boolean;
  journey_state: Record<string, unknown> | null;
  updated_at: string;
};

type DistrictKey = "discovery" | "resume" | "interview" | "firstday" | "money" | "career" | "plaza";
type JourneyState = "locked" | "current" | "complete" | "started";
type Cue = { start: number; end: number; text: string };
type District = {
  key: DistrictKey;
  moduleId?: string;
  title: string;
  kicker: string;
  what: string;
  practice: string;
  leave: string;
  special?: string;
  audio: string;
  href?: string;
};

const BASE = import.meta.env.BASE_URL;
// Only the Cloudflare youth-entry proxy adds this marker to its HTML.
// The existing Level Up host never receives it and retains its normal flow.
const YOUTH_ENTRY = Boolean(document.querySelector('meta[name="level-up-youth-entry"][content="1"]'));
const YOUTH_LAUNCH_KEY = "level-up-youth-entry-launch-v1";
const ASSET = `${BASE}opportunity-city/`;

const CORE_SEQUENCE = [
  "discovery",
  "resume-district",
  "confidence-checkpoint",
  "interview-arena",
  "first-day-challenge",
  "shadow-passage",
  "money-moves",
] as const;

const HREFS: Record<string, string> = {
  discovery: "https://pinalworkforce1-del.github.io/LU_Discovery/",
  "resume-district": "https://pinalworkforce1-del.github.io/Resume_District/",
  "confidence-checkpoint": "https://pinalworkforce1-del.github.io/Confidence_Checkpoint/",
  "interview-arena": "https://pinalworkforce1-del.github.io/Interview_Arena/",
  "first-day-challenge": `${BASE}first-day-challenge/`,
  "shadow-passage": `${BASE}shadow-passage/`,
  "money-moves": `${BASE}money-moves/`,
};

const DISTRICTS: Record<DistrictKey, District> = {
  discovery: {
    key: "discovery",
    moduleId: "discovery",
    title: "Discovery",
    kicker: "Discover what you already bring.",
    what: "Discovery is where your Level Up journey begins. You’ll explore your interests, strengths, experiences, and the skills you may already be using without even realizing it.",
    practice: "Interests • strengths • experiences • self-awareness",
    leave: "A clearer sense of your strengths and career direction.",
    special: "Nova introduces you to Aria, your guide inside Discovery.",
    audio: "nova-discovery.mp3",
    href: HREFS.discovery,
  },
  resume: {
    key: "resume",
    moduleId: "resume-district",
    title: "Resume District",
    kicker: "Turn your experience into your story.",
    what: "Take the strengths, skills, and experiences you’ve started uncovering and turn them into something an employer can understand.",
    practice: "Identifying skills • describing experience • communicating strengths",
    leave: "A stronger résumé and a clearer employment story.",
    audio: "nova-resume.mp3",
    href: HREFS["resume-district"],
  },
  interview: {
    key: "interview",
    moduleId: "interview-arena",
    title: "Interview Arena",
    kicker: "Prepare to show what you can do.",
    what: "Practice answering questions, listening carefully, talking about your strengths, and handling the moments that can make an interview feel stressful.",
    practice: "Listening • responding • communicating strengths",
    leave: "More interview confidence and readiness.",
    audio: "nova-interview.mp3",
    href: HREFS["interview-arena"],
  },
  firstday: {
    key: "firstday",
    moduleId: "first-day-challenge",
    title: "First Day Challenge",
    kicker: "Getting hired is only the beginning.",
    what: "Work through situations involving communication, reliability, instructions, feedback, teamwork, and the unexpected things that can happen at work.",
    practice: "Reliability • communication • teamwork • responding to feedback",
    leave: "Stronger workplace readiness and professional habits.",
    audio: "nova-first-day.mp3",
    href: HREFS["first-day-challenge"],
  },
  money: {
    key: "money",
    moduleId: "money-moves",
    title: "Money Moves",
    kicker: "Make your paycheck work for you.",
    what: "Explore spending, saving, credit, emergencies, and the habits that can shape what your paycheck allows you to do later.",
    practice: "Saving • spending decisions • credit awareness • planning",
    leave: "A personal Money Move and a simple savings plan.",
    audio: "nova-money.mp3",
    href: HREFS["money-moves"],
  },
  career: {
    key: "career",
    title: "Career Skill Tree",
    kicker: "Your first job doesn’t have to be your last stop.",
    what: "Explore career areas, see how your interests might connect, and learn how entry-level experience can grow into new skills and bigger opportunities.",
    practice: "Career exploration • interest alignment • skill growth",
    leave: "A broader view of career possibilities and new leadership habits.",
    special: "Leadership Peak is optional and does not block your Level Up core progression.",
    audio: "nova-career.mp3",
    href: `${BASE}career-tree-next/`,
  },
  plaza: {
    key: "plaza",
    title: "Opportunity Plaza",
    kicker: "The center of your Level Up journey.",
    what: "Visit the ARCADE for workforce-themed games or explore career options in Career Lab. More destinations are coming soon.",
    practice: "Workforce vocabulary • career exploration • work and life planning",
    leave: "New ways to practice and explore outside your core journey.",
    special: "Opportunity Plaza is your hub — not another assignment.",
    audio: "nova-plaza.mp3",
  },
};

const EXPLORE_POSITIONS: Record<DistrictKey, { left: string; top: string }> = {
  discovery: { left: "29%", top: "76%" },
  resume: { left: "48%", top: "24%" },
  interview: { left: "82%", top: "24%" },
  firstday: { left: "91%", top: "52%" },
  money: { left: "36%", top: "51%" },
  career: { left: "82%", top: "73%" },
  plaza: { left: "57.4%", top: "43.4%" },
};

const JOURNEY_POSITIONS: Partial<Record<DistrictKey, { left: string; top: string }>> = {
  discovery: { left: "24.3%", top: "74%" },
  resume: { left: "43.3%", top: "27.6%" },
  interview: { left: "75.3%", top: "30.1%" },
  firstday: { left: "83.6%", top: "54.8%" },
  money: { left: "33.2%", top: "53.4%" },
};

const PLAZA_ENTRANCE = { left: "63.1%", top: "39.7%" };
const ALT_PLAZA_ENTRANCE = { left: "50%", top: "36.7%" };

const ALT_WORLD_ASSET = BASE + "opportunity-city/alternate-city.webp";
const WORLD_KEY = "level-up-home-world-v1";
const ALT_EXPLORE: typeof EXPLORE_POSITIONS = {
  discovery: { left: "36%", top: "70%" },
  resume: { left: "43%", top: "20%" },
  interview: { left: "82%", top: "20%" },
  firstday: { left: "96%", top: "44%" },
  money: { left: "28%", top: "43%" },
  career: { left: "90%", top: "70%" },
  plaza: { left: "58.7%", top: "45%" },
};
const ALT_JOURNEY: typeof JOURNEY_POSITIONS = {
  discovery: { left: "16%", top: "79%" },
  resume: { left: "27%", top: "31%" },
  interview: { left: "65%", top: "31%" },
  firstday: { left: "79%", top: "54%" },
  money: { left: "10%", top: "54%" },
};

function parseVttTime(value: string) {
  const parts = value.trim().split(":").map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return parts[0] * 60 + parts[1];
}

function parseVtt(text: string): Cue[] {
  const lines = text.replace(/\r/g, "").split("\n");
  const cues: Cue[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].includes("-->")) continue;
    const [startText, endText] = lines[i].split("-->").map((part) => part.trim().split(" ")[0]);
    const body: string[] = [];
    i += 1;
    while (i < lines.length && lines[i].trim()) {
      body.push(lines[i].replace(/<[^>]+>/g, "").trim());
      i += 1;
    }
    if (body.length) cues.push({ start: parseVttTime(startText), end: parseVttTime(endText), text: body.join(" ") });
  }
  return cues;
}

function profileNameKey(userId: string) {
  return `level-up-profile-name-v1:${userId}`;
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [authReady, setAuthReady] = useState(false);
  // Recover a pending employer/staff Expo destination when a shared magic-link
  // email lands on the main Level Up app. Restrict navigation to trusted local paths.
  useEffect(() => {
    if (!authReady || !session?.user?.email) return;
    const key = "level-up-expo-auth-return-v1";
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const intent = JSON.parse(raw) as { path?: string; email?: string; at?: number };
      const safePath = typeof intent.path === "string" && /^\/(?:Level_Up_Portal\/)?expo\/(?:employer|studio|review)\.html$/.test(intent.path);
      const fresh = typeof intent.at === "number" && intent.at <= Date.now() && Date.now() - intent.at < 30 * 60 * 1000;
      const sameUser = typeof intent.email === "string" && intent.email.toLowerCase() === session.user.email.toLowerCase();
      window.localStorage.removeItem(key);
      if (safePath && fresh && sameUser) window.location.assign(window.location.origin + intent.path);
    } catch {
      try { window.localStorage.removeItem(key); } catch { /* storage disabled */ }
    }
  }, [authReady, session?.user?.email]);
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ProgressRow[]>([]);
  const [altAvailable, setAltAvailable] = useState(false);
  const [altSelected, setAltSelected] = useState(false);
  useEffect(() => {
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      setAltAvailable(true);
      try { setAltSelected(localStorage.getItem(WORLD_KEY) === "alternate"); } catch { /* optional preference */ }
    };
    image.onerror = () => { if (active) setAltAvailable(false); };
    image.src = ALT_WORLD_ASSET;
    return () => { active = false; image.onload = null; image.onerror = null; };
  }, []);
  const alternateWorld = altAvailable && altSelected;
  function switchWorld() {
    if (!altAvailable) return;
    const next = !alternateWorld;
    setAltSelected(next);
    try { localStorage.setItem(WORLD_KEY, next ? "alternate" : "original"); } catch { /* optional preference */ }
  }
  const explorePositions = alternateWorld ? ALT_EXPLORE : EXPLORE_POSITIONS;
  const journeyPositions = alternateWorld ? ALT_JOURNEY : JOURNEY_POSITIONS;
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [needsArea, setNeedsArea] = useState(true);
  const [areaChoice, setAreaChoice] = useState("");
  const [areaMessage, setAreaMessage] = useState("");
  const [savingArea, setSavingArea] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [optionalEmail, setOptionalEmail] = useState("");
  const [optionalEmailBusy, setOptionalEmailBusy] = useState(false);
  const [optionalEmailNotice, setOptionalEmailNotice] = useState("");
  const [optionalEmailSkipped, setOptionalEmailSkipped] = useState(false);
  const [email, setEmail] = useState("");
  const [linkPhone,setLinkPhone]=useState("");
  const [linkCode,setLinkCode]=useState("");
  const [linkStage,setLinkStage]=useState<"entry"|"code">("entry");
  const [linkBusy,setLinkBusy]=useState(false);
  const [linkNotice,setLinkNotice]=useState("");
  const [phoneSettingsOpen, setPhoneSettingsOpen] = useState(false);

  const [county, setCounty] = useState<"Pinal" | "Northern" | "UFO - Eastern New Mexico" | "">(() => (localStorage.getItem("level-up-pending-county") as "Pinal" | "Northern" | "UFO - Eastern New Mexico" | "") || "");
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [activeKey, setActiveKey] = useState<DistrictKey | null>(null);
  const [plazaOpen, setPlazaOpen] = useState(() => ["career-lab", "arcade"].includes(new URLSearchParams(window.location.search).get("plaza") || ""));
  const [plazaEntry, setPlazaEntry] = useState<"map" | "lab" | "arcade">(() => { const plaza = new URLSearchParams(window.location.search).get("plaza"); return plaza === "career-lab" ? "lab" : plaza === "arcade" ? "arcade" : "map"; });
  const plazaLaunchRef = useRef<HTMLButtonElement>(null);
  const plazaEntryTrigger = useRef<HTMLButtonElement | null>(null);
  const [districtPlaying, setDistrictPlaying] = useState(false);
  const [welcomeGate, setWelcomeGate] = useState(false);
  const [welcomePlaying, setWelcomePlaying] = useState(false);
  const [welcomeMuted, setWelcomeMuted] = useState(false);
  const [welcomeTime, setWelcomeTime] = useState(0);
  const [cues, setCues] = useState<Cue[]>([]);
  const welcomeVideoRef = useRef<HTMLVideoElement>(null);
  const districtAudioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (!supabase) { setAuthReady(true); setLoading(false); return; }
    const client = supabase;
    let active = true;

    const restoreSession = async () => {
      const { data } = await client.auth.getSession();
      const cached = data.session;

      if (!cached) {
        if (active) { setSession(null); setAuthReady(true); }
        return;
      }

      if (!navigator.onLine) {
        if (active) { setSession(cached); setAuthReady(true); }
        return;
      }

      const { data: verified, error } = await client.auth.getUser();
      if (!active) return;

      if (error || !verified.user || verified.user.id !== cached.user.id) {
        await client.auth.signOut({ scope: "local" }).catch(() => {});
        setSession(null);
      } else {
        setSession(cached);
      }
      setAuthReady(true);
    };

    void restoreSession();
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setAuthReady(true);
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    fetch(`${ASSET}nova-welcome.vtt`).then((response) => response.text()).then((text) => setCues(parseVtt(text))).catch(() => setCues([]));
  }, []);

  useEffect(() => {
    if (!session || !supabase) { if (authReady) setLoading(false); return; }
    let active = true;
    setLoading(true);
    Promise.all([
      supabase.from("profiles").select("display_name,county").eq("user_id", session.user.id).maybeSingle(),
      supabase.from("module_progress").select("module_id,xp,is_complete,journey_state,updated_at").eq("user_id", session.user.id),
    ]).then(async ([profile, progress]) => {
      if (!active) return;
      const cloudName = (profile.data?.display_name || "").trim();
      const cachedName = (localStorage.getItem(profileNameKey(session.user.id)) || "").trim();
      const canonicalName = cloudName || cachedName;
      if (cloudName) localStorage.setItem(profileNameKey(session.user.id), cloudName);
      setName(canonicalName);
      setNameDraft(canonicalName);
      setNeedsName(!canonicalName && navigator.onLine);
      try {
        const linkRes = await fetch("https://dnijrzotfyvmmnmueknk.supabase.co/functions/v1/levelup-facilitated", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + session.access_token },
          body: JSON.stringify({ action: "link_authenticated" }),
        });
        const linkData = await linkRes.json().catch(() => null);
        if (!linkRes.ok && linkRes.status !== 409) console.warn("Facilitated identity link deferred", linkData);
        if (linkRes.status === 409 && linkData?.reason === "location_conflict") {
          setMessage("Your self-paced and facilitated records use different locations. Ask a Level Up administrator to reconcile them before they are combined.");
        }
      } catch (err) {
        console.warn("Facilitated identity link deferred", err);
      }
      // Linking a facilitated account can populate the profile's area. Read it
      // again instead of writing a browser-local choice over an existing value.
      const areaProfile = await supabase!.from("profiles").select("county").eq("user_id", session.user.id).maybeSingle();
      if (!active) return;
      const savedArea = areaProfile.data?.county?.trim() || "";
      const areaCacheKey = `level-up-confirmed-area:${session.user.id}`;
      const confirmedArea = areaProfile.error ? localStorage.getItem(areaCacheKey) || "" : savedArea;
      if (confirmedArea) {
        if (!areaProfile.error) localStorage.setItem(areaCacheKey, confirmedArea);
        setCounty(confirmedArea as "Pinal" | "Northern" | "UFO - Eastern New Mexico");
        setNeedsArea(false);
        setAreaMessage("");
      } else {
        let suggestedArea = "";
        try {
          const pending = JSON.parse(sessionStorage.getItem("level-up-area-signin") || "null");
          if (pending && pending.email === session.user.email?.toLowerCase() && Date.now() - pending.time < 60 * 60 * 1000 && ["Pinal", "Northern", "UFO - Eastern New Mexico"].includes(pending.area)) suggestedArea = pending.area;
        } catch { /* Ask for the area if the temporary selection is unavailable. */ }
        setAreaChoice(suggestedArea);
        setNeedsArea(true);
        setAreaMessage(areaProfile.error ? "We couldn't check your area. Connect to the internet and try again." : "");
      }
      let cloudProgress = (progress.data as ProgressRow[] | null) ?? [];
      if (navigator.onLine) {
        const refreshedAfterLink = await supabase!.from("module_progress")
          .select("module_id,xp,is_complete,journey_state,updated_at")
          .eq("user_id", session.user.id);
        if (!refreshedAfterLink.error && refreshedAfterLink.data) cloudProgress = refreshedAfterLink.data as ProgressRow[];
      }
      const mergedProgress = mergeOfflineProgress(cloudProgress, session.user.id);
      setRows(mergedProgress);
      setMessage(progress.error ? (mergedProgress.length ? "Offline mode • showing progress saved on this device." : "Your journey could not be refreshed. Try again shortly.") : "");
      if (navigator.onLine) {
        const refreshed = await flushOfflineProgress(supabase, session.user.id);
        if (active && refreshed) setRows(mergeOfflineProgress(refreshed as ProgressRow[], session.user.id));
      }
      const welcomeKey = `level-up-opportunity-city-welcome-seen:${session.user.id}`;
      setWelcomeGate(localStorage.getItem(welcomeKey) !== "1");
      setLoading(false);
    });
    return () => { active = false; };
  }, [session?.user.id, authReady]);

  useEffect(() => {
    if (!session || !supabase) return;
    const syncPending = async () => {
      const refreshed = await flushOfflineProgress(supabase, session.user.id);
      if (refreshed) setRows(mergeOfflineProgress(refreshed as ProgressRow[], session.user.id));
    };
    window.addEventListener("online", syncPending);
    return () => window.removeEventListener("online", syncPending);
  }, [session?.user.id]);

  const progressById = useMemo(() => new Map(rows.map((row) => [row.module_id, row])), [rows]);
  const complete = (id: string) => Boolean(progressById.get(id)?.is_complete);
  const totalXp = rows.reduce((sum, row) => sum + (row.xp || 0), 0);
  const completedCount = CORE_SEQUENCE.filter((id) => complete(id)).length;
  const currentModuleId = CORE_SEQUENCE.find((id) => !complete(id)) ?? null;
  const seriesComplete = currentModuleId === null;

  const currentPath = useMemo(() => {
    switch (currentModuleId) {
      case "discovery": return "Begin with Discovery";
      case "resume-district": return "Resume District unlocked";
      case "confidence-checkpoint": return "Confidence Checkpoint revealed";
      case "interview-arena": return "Interview Arena unlocked";
      case "first-day-challenge": return "First Day Challenge unlocked";
      case "shadow-passage": return "Something changed in Opportunity Plaza";
      case "money-moves": return "Money Moves unlocked";
      default: return "Level Up Work Ready Series complete";
    }
  }, [currentModuleId]);

  function districtState(district: District): JourneyState {
    if (!district.moduleId) return "locked";
    if (complete(district.moduleId)) return "complete";
    if (currentModuleId === district.moduleId) return "current";
    if (progressById.has(district.moduleId)) return "started";
    return "locked";
  }

  async function signIn() {
    if (!supabase || !email.trim() || !county) {
      if (!county) setMessage("Choose Pinal or Northern before signing in.");
      return;
    }
    localStorage.setItem("level-up-pending-county", county);
    sessionStorage.setItem("level-up-area-signin", JSON.stringify({ email: email.trim().toLowerCase(), area: county, time: Date.now() }));
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { emailRedirectTo: redirectUrl() } });
    if (error) return setMessage(error.message);
    setSent(true);
  }

  async function saveProfileName() {
    if (!session || !supabase) return;
    const clean = nameDraft.trim().replace(/\s+/g, " ");
    if (clean.length < 2 || clean.length > 60) {
      setMessage("Enter the professional name you want coaches to see (2–60 characters).");
      return;
    }
    setSavingName(true);
    setMessage("");
    const { data, error } = await supabase.from("profiles")
      .update({
        display_name: clean,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", session.user.id)
      .select("display_name")
      .maybeSingle();
    setSavingName(false);
    if (error || !data?.display_name) {
      setMessage("We couldn't save your name yet. Please try again.");
      return;
    }
    const savedName = data.display_name.trim();
    localStorage.setItem(profileNameKey(session.user.id), savedName);
    setName(savedName);
    setNameDraft(savedName);
    setNeedsName(false);
  }

  async function saveProfileArea() {
    if (!session || !supabase || savingArea) return;
    if (!["Pinal", "Northern", "UFO - Eastern New Mexico"].includes(areaChoice)) {
      setAreaMessage("Please choose your workforce area.");
      return;
    }
    setSavingArea(true);
    setAreaMessage("");
    // Another session or a staff member may have set the area in the meantime.
    const update = { county: areaChoice, updated_at: new Date().toISOString() };
    const first = await supabase.from("profiles").update(update)
      .eq("user_id", session.user.id).is("county", null).select("county").maybeSingle();
    const second = !first.error && !first.data
      ? await supabase.from("profiles").update(update).eq("user_id", session.user.id).eq("county", "").select("county").maybeSingle()
      : null;
    const { data, error: readError } = await supabase.from("profiles").select("county").eq("user_id", session.user.id).maybeSingle();
    setSavingArea(false);
    const savedArea = data?.county?.trim() || "";
    if (first.error || second?.error || readError || !savedArea) {
      setAreaMessage("We couldn't save your area. Check your connection and try again.");
      return;
    }
    localStorage.setItem(`level-up-confirmed-area:${session.user.id}`, savedArea);
    setCounty(savedArea as "Pinal" | "Northern" | "UFO - Eastern New Mexico");
    setNeedsArea(false);
  }

  async function addOptionalEmail() {
    if (!supabase || !session || session.user.email) return;
    const value = optionalEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setOptionalEmailNotice("Enter a valid email address.");
      return;
    }
    setOptionalEmailBusy(true);
    setOptionalEmailNotice("");
    const { error } = await supabase.auth.updateUser(
      { email: value },
      { emailRedirectTo: redirectUrl() }
    );
    setOptionalEmailBusy(false);
    if (error) {
      setOptionalEmailNotice(error.message.includes("already") ? "That email may belong to another Level Up account. Continue with SMS and contact staff for account recovery; do not create another account." : error.message);
      return;
    }
    setOptionalEmailNotice("Check your inbox to verify this email. You can continue using SMS while verification is pending.");
    setOptionalEmailSkipped(true);
  }

  function skipOptionalEmail() {
    if (session) localStorage.setItem("level-up-optional-email-skip:" + session.user.id, "1");
    setOptionalEmailSkipped(true);
  }

  async function requestPhoneLink() {
    if (!PINAL_SMS_PILOT_ACTIVE || county !== "Pinal" || !session || !supabase) return;
    const digits=linkPhone.replace(/\D/g,"");
    if(digits.length!==10){setLinkNotice("Enter a 10-digit US mobile phone number.");return}
    setLinkBusy(true);setLinkNotice("");
    const {error}=await supabase.auth.updateUser({phone:"+1"+digits});
    setLinkBusy(false);
    if(error){setLinkNotice(error.message);return}
    setLinkStage("code");
    setLinkNotice("Enter the code sent to your phone to finish linking.");
  }
  async function confirmPhoneLink() {
    if (!PINAL_SMS_PILOT_ACTIVE || county !== "Pinal" || !session || !supabase) return;
    const digits=linkPhone.replace(/\D/g,"");
    if(!/^\d{6}$/.test(linkCode.trim())){setLinkNotice("Enter the six-digit code.");return}
    setLinkBusy(true);setLinkNotice("");
    const {error}=await supabase.auth.verifyOtp({phone:"+1"+digits,token:linkCode.trim(),type:"phone_change"});
    setLinkBusy(false);
    if(error){setLinkNotice(error.message);return}
    setLinkStage("entry");setLinkPhone("");setLinkCode("");
    setLinkNotice("Phone verified. You can now sign in using either email or text message; both use this Level Up account.");
  }

  async function signOut() {
    stopWelcome();
    stopDistrictAudio();
    await supabase?.auth.signOut();
    setSession(null);
    setRows([]);
    setMessage("");
    setSent(false);
    setNeedsName(false);
    setName("");
    setNameDraft("");
  }

  function markWelcomeSeen() {
    if (!session) return;
    localStorage.setItem(`level-up-opportunity-city-welcome-seen:${session.user.id}`, "1");
    setWelcomeGate(false);
  }

  function playWelcome() {
    stopDistrictAudio();
    setActiveKey(null);
    markWelcomeSeen();
    setWelcomePlaying(true);
    const video = welcomeVideoRef.current;
    if (!video) return;
    video.currentTime = 0;
    video.muted = welcomeMuted;
    video.play().catch(() => {
      setWelcomeMuted(true);
      video.muted = true;
      video.play().catch(() => setWelcomePlaying(false));
    });
  }

  function stopWelcome() {
    const video = welcomeVideoRef.current;
    if (video) video.pause();
    setWelcomePlaying(false);
    setWelcomeTime(0);
  }

  function skipWelcome() {
    markWelcomeSeen();
    stopWelcome();
  }

  function toggleWelcomeAudio() {
    const next = !welcomeMuted;
    setWelcomeMuted(next);
    if (welcomeVideoRef.current) welcomeVideoRef.current.muted = next;
  }

  function stopDistrictAudio() {
    const audio = districtAudioRef.current;
    if (audio) { audio.pause(); audio.currentTime = 0; }
    setDistrictPlaying(false);
  }

  function openDistrict(key: DistrictKey) {
    stopWelcome();
    stopDistrictAudio();
    setActiveKey(key);
  }

  function closeDistrict() {
    stopDistrictAudio();
    setActiveKey(null);
  }

  function openPlaza(event?: { currentTarget: HTMLButtonElement }) {
    plazaEntryTrigger.current = event?.currentTarget ?? null;
    stopWelcome();
    closeDistrict();
    setPlazaEntry("map");
    setPlazaOpen(true);
  }

  function closePlaza() {
    setPlazaOpen(false);
    setPlazaEntry("map");
    const url = new URL(window.location.href);
    if (["career-lab", "arcade"].includes(url.searchParams.get("plaza") || "")) {
      url.searchParams.delete("plaza");
      window.history.replaceState(window.history.state, "", url.href);
    }
    requestAnimationFrame(() => {
      const trigger = plazaEntryTrigger.current;
      (trigger?.isConnected ? trigger : plazaLaunchRef.current)?.focus();
      plazaEntryTrigger.current = null;
    });
  }

  function toggleDistrictAudio() {
    const audio = districtAudioRef.current;
    if (!audio || !activeKey) return;
    const src = `${ASSET}${DISTRICTS[activeKey].audio}`;
    if (!audio.src.endsWith(DISTRICTS[activeKey].audio)) audio.src = src;
    if (audio.paused) {
      audio.play().then(() => setDistrictPlaying(true)).catch(() => setDistrictPlaying(false));
    } else {
      audio.pause();
      setDistrictPlaying(false);
    }
  }

  function navigate(href?: string) {
    if (href) window.location.assign(href);
  }

  function enterDistrict(district: District) {
    const state = districtState(district);
    if (!district.href || !district.moduleId) return;
    if (state === "locked") return;
    navigate(district.href);
  }

  // After authenticated sign-in (and any existing first-time name/email gates),
  // open the full illustrated Career Tree map on the youth hostname, NOT the
  // O*NET assessment. Participants select a destination inside Career Tree.
  // A session-scoped flag preserves navigation back to Opportunity City.
  useEffect(() => {
    if (!YOUTH_ENTRY || !authReady || loading || !session || needsName || needsArea) return;
    if (!session.user.email && !optionalEmailSkipped && localStorage.getItem("level-up-optional-email-skip:" + session.user.id) !== "1") return;
    const path = window.location.pathname;
    if (path !== "/" && path !== BASE && path !== BASE.replace(/\/$/, "")) return;
    if (new URLSearchParams(window.location.search).get("view") === "city") return;
    if (sessionStorage.getItem(YOUTH_LAUNCH_KEY) === session.user.id) return;
    sessionStorage.setItem(YOUTH_LAUNCH_KEY, session.user.id);
    window.location.replace(new URL(`${BASE}career-tree-next/`, window.location.origin).href);
  }, [authReady, loading, session, needsName, needsArea, optionalEmailSkipped]);

  const activeDistrict = activeKey ? DISTRICTS[activeKey] : null;
  const activeState = activeDistrict ? districtState(activeDistrict) : "locked";
  const currentCaption = cues.find((cue) => welcomeTime >= cue.start && welcomeTime < cue.end)?.text ?? "";
  const confidenceVisible = complete("resume-district") || progressById.has("confidence-checkpoint");
  const confidenceComplete = complete("confidence-checkpoint");
  const shadowVisible = complete("first-day-challenge") || progressById.has("shadow-passage");
  const shadowComplete = complete("shadow-passage");

  if (!authReady || loading) return <main className="loading"><span className="brand-mark">LU</span><p>{YOUTH_ENTRY ? "Getting your Career Tree ready…" : "Loading Opportunity City…"}</p></main>;
  if (configured && !session) return <SignIn email={email} setEmail={setEmail} county={county} setCounty={setCounty} sent={sent} message={message} onSubmit={signIn} youthEntry={YOUTH_ENTRY} />;
  if (configured && session && needsName) return <NameGate value={nameDraft} setValue={setNameDraft} saving={savingName} message={message} onSave={saveProfileName} onSignOut={signOut} />;
  if (configured && session && needsArea) return <AreaGate value={areaChoice} setValue={setAreaChoice} saving={savingArea} message={areaMessage} onSave={saveProfileArea} onSignOut={signOut} />;
  if (configured && session && !session.user.email && !optionalEmailSkipped && localStorage.getItem("level-up-optional-email-skip:" + session.user.id) !== "1") return <OptionalEmailGate value={optionalEmail} setValue={setOptionalEmail} busy={optionalEmailBusy} notice={optionalEmailNotice} onAdd={addOptionalEmail} onSkip={skipOptionalEmail} />;

  return (
    <main className="portal-shell opportunity-shell">
      <header className="portal-header city-header polished-hud">
        <div className="brand"><span className="brand-mark">LU</span><div><strong>LEVEL UP</strong><span>OPPORTUNITY CITY</span></div></div>
        <div className="header-stats">
          <span><Trophy /> <b>{totalXp}</b> XP</span>
          <span><Check /> <b>{completedCount}/{CORE_SEQUENCE.length}</b> complete</span>
          <span className="cloud"><Cloud /> Cloud synced</span>
        </div>
        <div className="account-actions">
          {altAvailable && <div className="world-choice" role="group" aria-label="Choose your environment"><button type="button" aria-pressed={!alternateWorld} onClick={() => { if (alternateWorld) switchWorld(); }}>Immersive</button><button type="button" aria-pressed={alternateWorld} onClick={() => { if (!alternateWorld) switchWorld(); }}>Classic</button></div>}
          {session && <>
          {PINAL_SMS_PILOT_ACTIVE && county === "Pinal" && !session.user.phone ? (
            <button type="button" className="icon-button" onClick={() => setPhoneSettingsOpen((open) => !open)}
              aria-label="Text-message sign-in settings" title="Text-message sign-in settings"
              aria-controls="phone-sign-in-settings" aria-expanded={phoneSettingsOpen}>
              <Smartphone />
            </button>
          ) : null}
          <button className="icon-button" onClick={signOut} aria-label="Sign out"><LogOut /></button>
          </>}
        </div>
      </header>

      <section className="city-intro" aria-label="Level Up journey status">
        <div><p className="eyebrow">WELCOME, {name.toUpperCase()}</p><h1>Opportunity City</h1><p>Explore your world. Continue your journey.</p></div>
        <div className="journey-meter"><span>{seriesComplete ? "WORK READY SERIES COMPLETE" : "CURRENT PATH"}</span><strong>{currentPath}</strong><div><i style={{ width: `${Math.min(100, (completedCount / CORE_SEQUENCE.length) * 100)}%` }} /></div><b>{completedCount} OF {CORE_SEQUENCE.length} EXPERIENCES COMPLETE</b></div>
      </section>

      {message ? <div className="notice">{message}</div> : null}
      {PINAL_SMS_PILOT_ACTIVE && county==="Pinal" && session && !session.user.phone && phoneSettingsOpen ? <section id="phone-sign-in-settings" className="phone-link-panel" aria-label="Link mobile phone">
        <strong>Add text-message sign-in</strong>
        <p>Verify your mobile number while signed in with email to keep all your Level Up progress together.</p>
        <label htmlFor="linkPhone">Mobile number</label>
        <input id="linkPhone" type="tel" autoComplete="tel-national" value={linkPhone} disabled={linkBusy || linkStage==="code"} onChange={e=>setLinkPhone(e.target.value)} placeholder="(555) 123-4567" />
        {linkStage==="code" ? <>
          <label htmlFor="linkCode">Verification code</label>
          <input id="linkCode" inputMode="numeric" autoComplete="one-time-code" value={linkCode} onChange={e=>setLinkCode(e.target.value)} placeholder="6-digit code" />
          <button type="button" disabled={linkBusy} onClick={confirmPhoneLink}>Verify and link phone</button>
          <button type="button" disabled={linkBusy} onClick={()=>{setLinkStage("entry");setLinkCode("");setLinkNotice("")}}>Change number</button>
        </> : <button type="button" disabled={linkBusy} onClick={requestPhoneLink}>Send phone verification code</button>}
        {linkNotice ? <p role="status">{linkNotice}</p> : null}
      </section> : null}
      <div className="city-utility-row">
        <OfflinePanel currentModuleId={currentModuleId} />
        <div className="map-controls city-utility-controls" aria-label="City navigation and audio controls">
          <button type="button" className="lu-plaza-launch" ref={plazaLaunchRef} onClick={openPlaza}><MapPin /> Opportunity Plaza <ChevronRight /></button>
          <button type="button" onClick={playWelcome} aria-label="Replay welcome"><RotateCcw /> Replay Welcome</button>
          {welcomePlaying && <button type="button" onClick={skipWelcome} aria-label="Skip welcome">Skip</button>}
          <button type="button" onClick={toggleWelcomeAudio} aria-label={welcomeMuted ? "Unmute audio" : "Mute audio"} aria-pressed={!welcomeMuted}>{welcomeMuted ? <VolumeX /> : <Volume2 />} Audio</button>
        </div>
      </div>

      <style>{`
        .polished-hud .world-choice {display:flex;gap:3px;padding:3px;border:1px solid #5ceaff55;border-radius:.7rem;background:#050b1d}
        .polished-hud .world-choice button {min-height:34px;padding:.35rem .65rem;border:1px solid transparent;border-radius:.45rem;background:transparent;color:#aebfdf;font:inherit;font-size:.7rem;font-weight:800;white-space:nowrap;cursor:pointer}
        .polished-hud .world-choice button[aria-pressed="true"] {color:#eaffff;background:#123a50;border-color:#5ceaff88}
        .polished-hud .world-choice button:focus-visible {outline:2px solid #ffe477;outline-offset:2px}
        .opportunity-shell .city-intro {margin:.65rem auto .55rem;align-items:center}
        .opportunity-shell .city-intro h1 {font-size:clamp(1.5rem,2.5vw,2.25rem);line-height:1.1}
        .opportunity-shell .city-intro>div>p:last-child {margin:.25rem 0 0;font-size:.8rem}
        .opportunity-shell .journey-meter {padding:.55rem .75rem}
        .opportunity-shell .journey-meter strong {margin:.15rem 0 .35rem}
        .opportunity-shell .journey-meter b {margin-top:.25rem}
        .city-utility-row {width:min(1600px,calc(100% - 1.5rem));margin:0 auto .55rem;display:flex;align-items:flex-start;gap:.6rem;justify-content:space-between}
        .city-utility-row .offline-access {width:auto;flex:1;min-width:0;margin:0}
        .city-utility-row .offline-launch {min-height:40px;padding:.4rem .65rem}
        .city-utility-row .city-utility-controls {position:static;flex-shrink:0;padding:0;border:0;background:transparent;backdrop-filter:none;z-index:auto}
        .city-utility-row .city-utility-controls button {min-height:40px;font-size:.72rem;width:auto;padding:.35rem .65rem}
        @media(max-width:1100px) {.polished-hud .account-actions {justify-content:flex-end}.polished-hud .world-choice button {padding:.3rem .45rem}}
        @media(max-width:760px) {.city-utility-row {width:calc(100% - .6rem);flex-wrap:wrap}.city-utility-row .offline-access {flex:1 1 100%}.city-utility-row .city-utility-controls {margin-left:auto}.city-utility-row .city-utility-controls button:nth-child(2) {display:inline-flex}.polished-hud .brand-mark {width:32px;height:32px;flex-shrink:0}.polished-hud .brand {gap:.35rem}.polished-hud .brand strong {font-size:.8rem}.polished-hud .brand div span {font-size:.52rem;letter-spacing:.04em}.polished-hud .account-actions {flex-wrap:wrap}.polished-hud .world-choice button {font-size:.65rem;min-height:36px}}
        @media(max-width:520px) {.polished-hud {grid-template-columns:1fr auto;gap:.35rem}.polished-hud .account-actions {display:contents}.polished-hud .world-choice {grid-column:1/-1;grid-row:3;justify-content:center}.polished-hud .world-choice button {flex:1}.polished-hud .account-actions>.icon-button {grid-row:1;grid-column:2}.polished-hud .account-actions>.icon-button:not(:last-child) {grid-column:1;justify-self:end}.polished-hud .header-stats {grid-row:2}.city-utility-row .city-utility-controls button {min-height:36px;font-size:.7rem}}

        .opportunity-stage .explore-icon.plaza-info {transition:transform .16s,box-shadow .16s}
        .opportunity-stage .journey-marker.plaza-destination {border-color:#ffe477;color:#fff7d4;background:#4b2b08ed;box-shadow:0 0 14px #ffc629a6,0 0 24px #ff9c2d66}
        .opportunity-stage .journey-marker.plaza-destination:hover,.opportunity-stage .journey-marker.plaza-destination:focus-visible {transform:translate(-50%,-50%) scale(1.1);box-shadow:0 0 22px #ffd467;outline:2px solid #fff5ca;outline-offset:2px}
        .opportunity-stage .journey-marker.plaza-destination::after {border-color:#ffe47788;color:#fff3bd}
        @media(max-width:1000px) {
          .opportunity-stage .journey-marker.plaza-destination {top:calc(42.5% - 44px)!important}
          .alternate-world .journey-marker.plaza-destination {top:calc(36% - 44px)!important}
          .alternate-world .explore-icon.plaza-info {top:calc(36% + 44px)!important}
        }
        @media(max-width:760px) {
          .opportunity-stage .explore-icon.plaza-info {left:53.5%!important;top:48%!important}
          .alternate-world .explore-icon.plaza-info {left:59%!important;top:calc(36% + 44px)!important}
        }
        @media(max-width:480px) {
          .alternate-world .journey-marker.plaza-destination {left:54%!important}
        }
        @media(max-width:350px) {
          .opportunity-stage:not(.alternate-world) .explore-icon.plaza-info {left:47.5%!important;top:43.5%!important}
          .alternate-world .explore-icon.plaza-info {left:40%!important;top:48%!important}
        }
        .alternate-world .checkpoint-marker {left:59%;top:36%}
        .alternate-world .secret-marker,.alternate-world .shadow-complete {left:50%;top:65%}
        .alternate-world .opportunity-map {object-fit:fill}
      `}</style>
      <section className={`opportunity-stage${alternateWorld ? " alternate-world" : ""}`} aria-label={alternateWorld ? "Interactive Opportunity City map — Classic environment" : "Interactive Opportunity City map — Immersive environment"}>
        <img className="opportunity-map" src={alternateWorld ? ALT_WORLD_ASSET : `${ASSET}opportunity-city.png`} alt="Opportunity City with Discovery, Resume District, Interview Arena, First Day Challenge, Money Moves, Career Skill Tree, and Opportunity Plaza." />
        <div className="map-shade" aria-hidden="true" />


        {welcomeGate ? <div className="welcome-gate"><span className="nova-chip"><Sparkles /> NOVA • CITY GUIDE</span><h2>Welcome to Opportunity City</h2><p>Nova will show you how Level Up works, how progress unlocks your route, and why your career coach remains part of the journey.</p><div><button className="primary-action" onClick={playWelcome}><Play /> Meet Nova</button><button onClick={skipWelcome}>Skip for now</button></div></div> : null}

        <div className={`nova-video-panel ${welcomePlaying ? "show" : ""}`} aria-hidden={!welcomePlaying}>
          <video
            ref={welcomeVideoRef}
            playsInline
            preload="metadata"
            onTimeUpdate={(event) => setWelcomeTime(event.currentTarget.currentTime)}
            onEnded={stopWelcome}
          >
            <source src={`${ASSET}nova-welcome-clean.mp4`} type="video/mp4" />
            <track kind="captions" srcLang="en" label="English" src={`${ASSET}nova-welcome.vtt`} />
          </video>
          <div className="nova-video-tag">NOVA • GUIDE</div>
        </div>
        {welcomePlaying && currentCaption ? <div className="welcome-caption" aria-live="polite">{currentCaption}</div> : null}

        {(Object.keys(EXPLORE_POSITIONS) as DistrictKey[]).map((key) => (
          <button
            key={`explore-${key}`}
            className={`explore-icon${key === "plaza" ? " plaza-info" : ""}`}
            style={explorePositions[key]}
            onClick={() => openDistrict(key)}
            aria-label={`Explore ${DISTRICTS[key].title}`}
            data-label="Explore"
          ><Info /></button>
        ))}

        {(["discovery", "resume", "interview", "firstday", "money"] as DistrictKey[]).map((key) => {
          const district = DISTRICTS[key];
          const state = districtState(district);
          const position = journeyPositions[key]!;
          const label = state === "complete" ? `${district.title} complete` : state === "current" ? `Enter ${district.title}` : state === "started" ? `Continue ${district.title}` : `${district.title} locked`;
          return <button
            key={`journey-${key}`}
            className={`journey-marker ${state}`}
            style={position}
            onClick={() => state !== "locked" && navigate(district.href)}
            disabled={state === "locked"}
            aria-label={label}
            data-label={state === "complete" ? "Complete" : state === "current" ? "Enter" : state === "started" ? "Continue" : "Locked"}
          >{state === "complete" ? <Check /> : state === "locked" ? <LockKeyhole /> : <MapPin />}</button>;
        })}

        <button type="button" className="journey-marker plaza-destination"
          style={alternateWorld ? ALT_PLAZA_ENTRANCE : PLAZA_ENTRANCE}
          onClick={openPlaza} aria-label="Enter Opportunity Plaza" data-label="Enter Plaza"><MapPin /></button>

        {confidenceVisible ? <button
          className={`checkpoint-marker ${confidenceComplete ? "complete" : currentModuleId === "confidence-checkpoint" ? "current" : "started"}`}
          onClick={() => navigate(HREFS["confidence-checkpoint"])}
          aria-label={confidenceComplete ? "Confidence Checkpoint complete" : "Enter Confidence Checkpoint"}
        >
          {confidenceComplete ? <Check /> : <Sparkles />}
          <span>{confidenceComplete ? "Confidence ✓" : "Confidence Checkpoint"}</span>
        </button> : null}

        {shadowVisible ? shadowComplete ? <button type="button" className="shadow-complete" onClick={() => navigate(HREFS["shadow-passage"])} aria-label="Revisit Shadow Passage"><Check /><span>Passage complete</span></button> : <button
          className="secret-marker"
          onClick={() => navigate(HREFS["shadow-passage"])}
          aria-label="A mysterious path has appeared in Opportunity Plaza"
          data-label="Something changed…"
        ><Sparkles /></button> : null}

        <div className="explore-legend"><Info /> Explore is information only • it never changes your progress</div>

        {activeDistrict ? <div className="district-modal" role="dialog" aria-modal="true" aria-labelledby="district-title" onMouseDown={(event) => event.target === event.currentTarget && closeDistrict()}>
          <div className="district-card">
            <div className="district-card-top">
              <img src={`${ASSET}nova-card.jpg`} alt="Nova, Level Up guide" />
              <div><p className="eyebrow">NOVA’S CITY GUIDE</p><h2 id="district-title">{activeDistrict.title}</h2><p className="district-kicker">{activeDistrict.kicker}</p></div>
              <button className="close-card" onClick={closeDistrict} aria-label="Close"><X /></button>
            </div>
            <div className="district-sections">
              <div className="district-section wide"><b>What happens here</b><span>{activeDistrict.what}</span></div>
              <div className="district-section"><b>What you’ll practice</b><span>{activeDistrict.practice}</span></div>
              <div className="district-section"><b>What you’ll leave with</b><span>{activeDistrict.leave}</span></div>
            </div>
            {activeDistrict.special ? <div className="district-special">{activeDistrict.special}</div> : null}
            <div className="district-actions">
              <button className={districtPlaying ? "audio-playing" : ""} onClick={toggleDistrictAudio}>{districtPlaying ? <Pause /> : <Volume2 />} {districtPlaying ? "Pause Nova" : "Hear Nova"}</button>
              {activeDistrict.key === "plaza" ? <button type="button" className="primary-action" onClick={openPlaza}>Enter Opportunity Plaza <ChevronRight /></button> : activeDistrict.key === "career" ? <button className="primary-action" onClick={() => navigate(activeDistrict.href)}>Open Career Tree <ChevronRight /></button> : <button className={activeState === "locked" ? "locked-action" : "primary-action"} disabled={activeState === "locked"} onClick={() => enterDistrict(activeDistrict)}>{activeState === "complete" ? "Revisit District" : activeState === "started" ? "Continue District" : activeState === "current" ? "Enter District" : "Locked — complete the previous step"}<ChevronRight /></button>}
            </div>
            <p className="progress-note">Exploring this card does not write to Supabase, award XP, mark completion, or unlock a district.</p>
            <audio ref={districtAudioRef} preload="none" onEnded={() => setDistrictPlaying(false)} />
          </div>
        </div> : null}
      </section>
      {plazaOpen && <OpportunityPlaza alternateWorld={alternateWorld} initialScreen={plazaEntry} onClose={closePlaza} />}
    </main>
  );
}

function OptionalEmailGate({ value, setValue, busy, notice, onAdd, onSkip }: { value: string; setValue: (v: string) => void; busy: boolean; notice: string; onAdd: () => void; onSkip: () => void }) {
  return <main className="signin-shell city-signin">
    <img src={`${ASSET}opportunity-city.png`} alt="" aria-hidden="true" />
    <div className="signin-shade" />
    <section className="signin-card">
      <div className="brand"><span className="brand-mark">LU</span><div><strong>LEVEL UP</strong><span>OPPORTUNITY CITY</span></div></div>
      <p className="eyebrow">OPTIONAL ACCOUNT ACCESS</p>
      <h1>Add an email sign-in?</h1>
      <p>You are already signed in with your phone. Adding and verifying an email gives you a second way to access this same Level Up account. You do not need an email to continue.</p>
      <label htmlFor="optional-email">Email address (optional)</label>
      <input id="optional-email" type="email" autoComplete="email" value={value} onChange={e=>setValue(e.target.value)} placeholder="you@example.com" />
      <button type="button" disabled={busy} onClick={onAdd}>{busy ? "Sending…" : "Send email verification"}</button>
      {notice ? <div className="notice" role="status">{notice}</div> : null}
      <button className="text-button" type="button" onClick={onSkip}>Skip for now — enter Opportunity City</button>
      <small>If you previously used a different email account with saved progress, skip this step and ask staff for account recovery. Adding an email does not merge two existing accounts.</small>
    </section>
  </main>;
}

function AreaGate({ value, setValue, saving, message, onSave, onSignOut }: { value: string; setValue: (value: string) => void; saving: boolean; message: string; onSave: () => void; onSignOut: () => void }) {
  return <main className="signin-shell city-signin">
    <img src={`${ASSET}opportunity-city.png`} alt="" aria-hidden="true" />
    <div className="signin-shade" />
    <section className="signin-card">
      <div className="brand"><span className="brand-mark">LU</span><div><strong>LEVEL UP</strong><span>OPPORTUNITY CITY</span></div></div>
      <h1>Choose your workforce area</h1>
      <p>Your area helps your career coach find your progress. If you're unsure which to choose, ask your coach.</p>
      <label htmlFor="profile-area">Workforce area</label>
      <select id="profile-area" value={value} onChange={(event) => setValue(event.target.value)}>
        <option value="">Choose your area</option>
        <option value="Pinal">Pinal</option>
        <option value="Northern">Northern</option>
        <option value="UFO - Eastern New Mexico">UFO - Eastern New Mexico</option>
      </select>
      <button type="button" onClick={onSave} disabled={saving}>{saving ? "Saving…" : <>Continue <ChevronRight /></>}</button>
      {message ? <div className="error" role="alert">{message}</div> : null}
      <button className="text-button" type="button" onClick={onSignOut}>Use a different account</button>
    </section>
  </main>;
}

function NameGate({ value, setValue, saving, message, onSave, onSignOut }: { value: string; setValue: (value: string) => void; saving: boolean; message: string; onSave: () => void; onSignOut: () => void }) {
  return <main className="signin-shell city-signin">
    <img src={`${ASSET}opportunity-city.png`} alt="" aria-hidden="true" />
    <div className="signin-shade" />
    <section className="signin-card">
      <div className="brand"><span className="brand-mark">LU</span><div><strong>LEVEL UP</strong><span>OPPORTUNITY CITY</span></div></div>
      <p className="eyebrow">FIRST TIME IN OPPORTUNITY CITY</p>
      <h1>What should we call you?</h1>
      <p>Use the professional name you want your coach to see. Level Up will use this name across your modules, progress, and certificates.</p>
      <label htmlFor="display-name">Professional name</label>
      <input id="display-name" type="text" value={value} onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => event.key === "Enter" && onSave()} placeholder="First and last name" autoComplete="name" maxLength={60} autoFocus />
      <button onClick={onSave} disabled={saving}>{saving ? "Saving…" : <>Continue to Opportunity City <ChevronRight /></>}</button>
      {message ? <div className="error">{message}</div> : null}
      <small>This name is tied to your Level Up account on this device and in your saved progress.</small>
      <button className="text-button" onClick={onSignOut}>Use a different account</button>
    </section>
  </main>;
}

// SMS is restricted to the Pinal pilot. Keep disabled until a server-side
// authorization gateway and linked-account flow have passed verification.
const PINAL_SMS_PILOT_ACTIVE = true;

function SignIn({ email, setEmail, county, setCounty, sent, message, onSubmit, youthEntry = false }: { email: string; setEmail: (value: string) => void; county: "Pinal" | "Northern" | "UFO - Eastern New Mexico" | ""; setCounty: (value: "Pinal" | "Northern" | "UFO - Eastern New Mexico" | "") => void; sent: boolean; message: string; onSubmit: () => void; youthEntry?: boolean }) {
  const [method,setMethod]=useState<"email"|"sms">("email");
  const [phone,setPhone]=useState("");
  const [otp,setOtp]=useState("");
  const [smsStage,setSmsStage]=useState<"entry"|"code">("entry");
  const [smsBusy,setSmsBusy]=useState(false);
  const [smsMessage,setSmsMessage]=useState("");
  const [understandsNewAccount,setUnderstandsNewAccount]=useState(false);
  const smsAvailable=county==="Pinal"&&PINAL_SMS_PILOT_ACTIVE;
  async function sendSms(){
    if(!smsAvailable||!supabase)return;
    const normalized=phone.replace(/[^0-9]/g,"");
    if(normalized.length!==10){setSmsMessage("Enter a 10-digit US mobile phone number.");return}
    if(!understandsNewAccount){setSmsMessage("Please confirm you understand that an unlinked number may start a separate Level Up account.");return}
    setSmsBusy(true);setSmsMessage("");
    localStorage.setItem("level-up-pending-county","Pinal");
    const {error}=await supabase.auth.signInWithOtp({phone:"+1"+normalized,options:{shouldCreateUser:true}});
    setSmsBusy(false);
    if(error){setSmsMessage(error.message);return}
    setSmsStage("code");
    setSmsMessage("A one-time code was sent to your phone.");
  }
  async function confirmSms(){
    if(!smsAvailable||!supabase||!/^\d{6}$/.test(otp.trim())){setSmsMessage("Enter the six-digit verification code.");return}
    const normalized=phone.replace(/[^0-9]/g,"");
    setSmsBusy(true);setSmsMessage("");
    const {error}=await supabase.auth.verifyOtp({phone:"+1"+normalized,token:otp.trim(),type:"sms"});
    setSmsBusy(false);
    if(error)setSmsMessage(error.message);
  }
  return <main className="signin-shell city-signin">
    <img src={`${ASSET}opportunity-city.png`} alt="" aria-hidden="true" />
    <div className="signin-shade" />
    <section className="signin-card">
      <div className="brand"><span className="brand-mark">LU</span><div><strong>LEVEL UP</strong><span>OPPORTUNITY CITY</span></div></div>
      <p className="eyebrow">{youthEntry ? "WELCOME TO YOUR CAREER JOURNEY" : "ONE ACCOUNT. EVERY LEVEL."}</p>
      <h1>{youthEntry ? "Your Career Tree Starts Here" : "Enter Opportunity City"}</h1>
      <p>{youthEntry ? "Sign in or create your Level Up account to enter Career Tree. Explore the world, choose your own direction, and visit Discover Me when you're ready." : "Sign in to restore your completed experiences, XP, and next unlocked destination."}</p>
      {sent ? <div className="sent"><Mail /><div><strong>Check your email</strong><span>{youthEntry ? "Open the secure link to enter Career Tree." : "Open the secure link to return to Opportunity City."}</span></div></div> : <>
        <label htmlFor="county">County</label>
        <select id="county" value={county} onChange={(event) => setCounty(event.target.value as "Pinal" | "Northern" | "UFO - Eastern New Mexico" | "")}>
          <option value="">Choose county</option>
          <option value="Pinal">Pinal</option>
          <option value="Northern">Northern</option>
          <option value="UFO - Eastern New Mexico">UFO - Eastern New Mexico</option>
        </select>
        {county === "Pinal" ? <div className="notice" style={{marginTop:12,marginBottom:12}}>
          <strong>Pinal County sign-in</strong>
          <p style={{margin:"6px 0 0"}}>Choose Email or Text Message to sign in. New participants can begin with either method.</p>
        </div> : null}
        {county==="Pinal" ? <div style={{display:"flex",gap:8,margin:"12px 0"}}>
          <button type="button" className="text-button" aria-pressed={method==="email"} onClick={()=>{setMethod("email");setSmsMessage("")}}>Email</button>
          <button type="button" className="text-button" aria-pressed={method==="sms"} onClick={()=>{setMethod("sms");setSmsMessage("")}}>Text message</button>
        </div> : null}
        {method==="sms"&&county==="Pinal" ? <>
          {!smsAvailable ? <div className="notice">SMS sign-in is being prepared for the Pinal pilot. Please select Email to continue today.</div> : <>
            <label htmlFor="smsPhone">Mobile phone number</label>
            <input id="smsPhone" type="tel" value={phone} disabled={smsStage==="code"||smsBusy} onChange={e=>setPhone(e.target.value)} placeholder="(555) 123-4567" autoComplete="tel-national" />
            {smsStage==="code" ? <>
              <label htmlFor="smsCode">Text verification code</label>
              <input id="smsCode" inputMode="numeric" autoComplete="one-time-code" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="6-digit code" />
              <button type="button" disabled={smsBusy} onClick={confirmSms}>Verify and enter Opportunity City</button>
              <button type="button" className="text-button" onClick={()=>{setSmsStage("entry");setOtp("");setSmsMessage("")}}>Use another phone number</button>
            </> : <><label style={{display:"flex",alignItems:"flex-start",gap:8,margin:"12px 0"}}><input type="checkbox" checked={understandsNewAccount} onChange={e=>setUnderstandsNewAccount(e.target.checked)} style={{width:"auto",marginTop:3}} /><span>If I used Level Up before with email, I understand that using an unlinked phone number may start a separate account with no previous progress.</span></label><button type="button" disabled={smsBusy || !understandsNewAccount} onClick={sendSms}>Text my sign-in code</button></>}
            {smsMessage ? <div className="notice" role="status">{smsMessage}</div> : null}
            <small>New to Level Up? You can begin with text messages alone. Already used email? Sign in with email and link your phone to preserve your existing XP and completed modules. Staff-assisted account recovery is planned but is not available yet.</small>
          </>}
        </> : <>
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} onKeyDown={(event) => event.key === "Enter" && onSubmit()} placeholder="you@example.com" autoComplete="email" />
          <button onClick={onSubmit}>Email my sign-in link <ChevronRight /></button>
        </>}
      </>}
      {message ? <div className="error">{message}</div> : null}
      <small>Your Level Up account securely connects your progress across the Opportunity City experiences.</small>
    </section>
  </main>;
}

