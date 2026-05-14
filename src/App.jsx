import { useState, useEffect, useCallback, useRef } from "react";
import { createClient } from '@supabase/supabase-js';

/* ─── SUPABASE ─────────────────────────────────────────────────────────────── */
const SUPA_URL = "https://hhqazaiownonqebuhibb.supabase.co";
const SUPA_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhocWF6YWlvd25vbnFlYnVoaWJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NTU1MjksImV4cCI6MjA5NDMzMTUyOX0.HmitdcZzimEb89yeQEhFyU--lUi1j4Ado3qfiywHhRc";
const sb = createClient(SUPA_URL, SUPA_KEY);

/* ─── FONTS ────────────────────────────────────────────────────────────────── */
(() => {
  const l = document.createElement("link");
  l.rel = "stylesheet";
  // Boogaloo = fat, wide, all-caps friendly party game font
  l.href = "https://fonts.googleapis.com/css2?family=Boogaloo&family=Lora:ital,wght@0,400;0,600;1,400;1,700&display=swap";
  document.head.appendChild(l);
})();

/* ─── TEAMS ────────────────────────────────────────────────────────────────── */
// Samus = Zero Suit blue-cobalt metallic (#1C6BA0) with cyan highlight
const TEAMS = {
  A: { label:"Mario",  bg:"#D93A2B", light:"#FAEAE8", text:"#8C1A10", accent:"#FF8070" },
  B: { label:"Link",   bg:"#3D7A3A", light:"#E6F2E6", text:"#1C4A1A", accent:"#72C86E" },
  C: { label:"Samus",  bg:"#1C6BA0", light:"#E0EEF8", text:"#0A3A60", accent:"#5BBFEA" },
  D: { label:"Pikachu",bg:"#C8A800", light:"#F5F2D8", text:"#6A5500", accent:"#FFD93D" },
};
const TEAM_KEYS = ["A","B","C","D"];

/* ─── CATEGORIES ───────────────────────────────────────────────────────────── */
const CATEGORIES = [
  { id:"films",     label:"Films"     },
  { id:"acteurs",   label:"Acteurs"   },
  { id:"chanteurs", label:"Chanteurs" },
  { id:"peintures", label:"Peintures" },
  { id:"jeuxvideo", label:"Jeux Vidéo"},
  { id:"random",    label:"Surprise"  },
];
const CARDS = {
  films:["Titanic","Le Parrain","Inception","Pulp Fiction","Avatar","Matrix","Interstellar","Le Roi Lion","Forrest Gump","Shrek","Star Wars","Jurassic Park","Les Dents de la Mer","E.T.","Retour vers le Futur","Gladiator","Braveheart","Le Seigneur des Anneaux","Harry Potter","Spider-Man"],
  acteurs:["Tom Hanks","Meryl Streep","Leonardo DiCaprio","Cate Blanchett","Morgan Freeman","Julia Roberts","Brad Pitt","Angelina Jolie","Denzel Washington","Scarlett Johansson","Robert De Niro","Al Pacino","Jack Nicholson","Marlon Brando","Anthony Hopkins","Audrey Hepburn","Marilyn Monroe","Humphrey Bogart","James Dean","Grace Kelly"],
  chanteurs:["Michael Jackson","Madonna","Elvis Presley","Freddie Mercury","David Bowie","Whitney Houston","Céline Dion","Beyoncé","Lady Gaga","Adele","Eminem","Bob Dylan","Bob Marley","Prince","Frank Sinatra","Edith Piaf","Serge Gainsbourg","Charles Aznavour","Johnny Hallyday","Dalida"],
  peintures:["La Joconde","La Nuit Étoilée","Le Cri","La Persistance de la Mémoire","Les Tournesols","La Création d'Adam","La Naissance de Vénus","Guernica","Le Déjeuner sur l'Herbe","La Grande Odalisque","Le Radeau de la Méduse","La Liberté guidant le peuple","Les Demoiselles d'Avignon","Impression Soleil Levant","La Jeune Fille à la Perle","Composition VIII","Le Baiser","Nighthawks","Campbell's Soup","Le Fils de l'Homme"],
  jeuxvideo:["Minecraft","Fortnite","The Legend of Zelda","Super Mario","Pokemon","Grand Theft Auto","The Witcher","Red Dead Redemption","God of War","Dark Souls","Tetris","Pac-Man","Space Invaders","Doom","Counter-Strike","League of Legends","World of Warcraft","Diablo","Overwatch","Among Us"],
  random:["Tour Eiffel","Napoléon Bonaparte","Albert Einstein","Cleopâtre","Shakespeare","Jules César","Moïse","Christophe Colomb","Isaac Newton","Charles Darwin","Léonard de Vinci","Michel-Ange","Mozart","Beethoven","Picasso","Marie Curie","Sigmund Freud","Karl Marx","Voltaire","Victor Hugo"],
};

/* ─── HELPERS ──────────────────────────────────────────────────────────────── */
const genCode = () => Math.random().toString(36).slice(2,7).toUpperCase();
const shuffle  = a => {
  const b=[...a];
  for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}
  return b;
};

/* ─── SUPABASE HOOK ────────────────────────────────────────────────────────── */
function useRoom(roomCode, playerId) {
  const [room, setRoom]   = useState(null);
  const [ready, setReady] = useState(false);
  const subRef = useRef(null);

  useEffect(() => {
    if (!roomCode) return;
    // Initial fetch
    sb.from("rooms").select("state").eq("code", roomCode).single()
      .then(({ data }) => { if (data) setRoom(data.state); setReady(true); });

    // Realtime subscription
    subRef.current = sb
      .channel(`room:${roomCode}`)
      .on("postgres_changes",
        { event:"UPDATE", schema:"public", table:"rooms", filter:`code=eq.${roomCode}` },
        payload => setRoom(payload.new.state)
      )
      .subscribe();

    return () => subRef.current?.unsubscribe();
  }, [roomCode]);

  const set = useCallback(fn => {
    setRoom(prev => {
      const next = typeof fn === "function" ? fn(prev) : fn;
      sb.from("rooms").update({ state: next }).eq("code", roomCode);
      return next;
    });
  }, [roomCode]);

  return { room, set, ready, isLeader: room?.leader === playerId };
}

/* ═══════════════════════════════════════════════════════════════════════════ */
export default function App() {
  const [pid]  = useState(() => "p" + Math.random().toString(36).slice(2,8));
  const [name, setName]     = useState("");
  const [code, setCode]     = useState("");
  const [join, setJoin]     = useState("");
  const [err,  setErr]      = useState("");
  const [busy, setBusy]     = useState(false);

  const { room, set, ready, isLeader } = useRoom(code, pid);
  const screen = !code ? "home" : (room?.phase || "lobby");

  const create = async () => {
    if (!name.trim()) return setErr("Ton prénom ?");
    setBusy(true); setErr("");
    const c = genCode();
    const state = {
      code:c, phase:"lobby", leader:pid,
      players:[{ id:pid, name:name.trim(), team:null }],
      teams:{A:[],B:[],C:[],D:[]}, votes:{},
      cards:[], hands:{}, discarded:{},
      deckIndex:0, turnIndex:0, turnOrder:[],
      scores:{A:0,B:0,C:0,D:0}, round:1, turnActive:false,
    };
    const { error } = await sb.from("rooms").insert({ code:c, state });
    setBusy(false);
    if (error) return setErr("Erreur réseau — réessaie.");
    setCode(c);
  };

  const doJoin = async () => {
    if (!name.trim()) return setErr("Ton prénom ?");
    const k = join.trim().toUpperCase();
    if (!k) return setErr("Entre le code.");
    setBusy(true); setErr("");
    const { data, error } = await sb.from("rooms").select("state").eq("code", k).single();
    if (error || !data) { setBusy(false); return setErr("Salle introuvable."); }
    if (data.state.phase !== "lobby") { setBusy(false); return setErr("Partie déjà commencée."); }
    const upd = { ...data.state, players:[...data.state.players, { id:pid, name:name.trim(), team:null }] };
    await sb.from("rooms").update({ state: upd }).eq("code", k);
    setBusy(false);
    setCode(k);
  };

  if (screen === "home") return (
    <Home name={name} setName={setName} join={join} setJoin={setJoin}
          err={err} onCreate={create} onJoin={doJoin} busy={busy}/>
  );
  if (!room || !ready) return <Splash/>;

  const me = room.players.find(p => p.id === pid);
  const p  = { room, set, me, isLeader };

  if (screen === "lobby")    return <Lobby    {...p}/>;
  if (screen === "category") return <Category {...p}/>;
  if (screen === "draft")    return <Draft    {...p}/>;
  if (screen === "game")     return <Game     {...p}/>;
  return <Splash/>;
}

/* ─── WORDMARK ─────────────────────────────────────────────────────────────── */
// TIME's UP! — TIME et UP en majuscules très grasses, 's en petit, ! incliné rouge
function Wordmark({ size=52, center=false }) {
  const s = size;
  return (
    <div style={{
      display:"inline-flex", alignItems:"flex-end", gap:0,
      fontFamily:"'Boogaloo',cursive",
      lineHeight:1, userSelect:"none",
      justifyContent: center ? "center" : "flex-start",
      width: center ? "100%" : "auto",
    }}>
      {/* TIME */}
      <span style={{ fontSize:s, color:"#2C2016", letterSpacing:2 }}>TIME</span>
      {/* 's — smaller, lowercase, vertically centered */}
      <span style={{
        fontSize: s * 0.48,
        color:"#2C2016",
        letterSpacing:0,
        marginBottom: s * 0.06,
        marginLeft: 1,
        fontStyle:"italic",
        fontFamily:"Lora,Georgia,serif",
        fontWeight:700,
      }}>'s</span>
      {/* space */}
      <span style={{ fontSize:s, color:"#2C2016" }}>&nbsp;</span>
      {/* UP */}
      <span style={{ fontSize:s, color:"#2C2016", letterSpacing:2 }}>UP</span>
      {/* ! — red, tilted, oversized */}
      <span style={{
        fontSize: s * 1.1,
        color:"#D93A2B",
        display:"inline-block",
        transform:"rotate(8deg)",
        marginLeft:2,
        marginBottom: -s * 0.04,
        lineHeight:1,
      }}>!</span>
    </div>
  );
}

/* ─── SPLASH ───────────────────────────────────────────────────────────────── */
function Splash() {
  return (
    <Page>
      <div style={{ flex:1, display:"flex", flexDirection:"column",
        alignItems:"center", justifyContent:"center", gap:20 }}>
        <Wordmark size={52} center/>
        <p style={{ color:"#9A8878", fontFamily:"Lora,serif", fontStyle:"italic", margin:0 }}>
          Connexion en cours…
        </p>
      </div>
    </Page>
  );
}

/* ─── HOME ─────────────────────────────────────────────────────────────────── */
function Home({ name, setName, join, setJoin, err, onCreate, onJoin, busy }) {
  return (
    <Page>
      <div style={{ paddingTop:52, paddingBottom:20, display:"flex", flexDirection:"column", alignItems:"center", gap:6 }}>
        <Wordmark size={58} center/>
        <p style={{ color:"#9A8878", fontSize:15, fontFamily:"Lora,Georgia,serif",
          fontStyle:"italic", margin:0 }}>Le jeu des célébrités</p>
      </div>

      <Card>
        <Label>Ton prénom</Label>
        <Input value={name} onChange={e=>setName(e.target.value)} placeholder="Ex : Marie"/>
        {err && <p style={{ color:"#D93A2B", fontSize:13, margin:"0 0 2px",
          fontFamily:"Lora,serif" }}>{err}</p>}
        <Btn onClick={onCreate} accent disabled={busy}>
          {busy ? "Création…" : "Créer une partie"}
        </Btn>
      </Card>

      <div style={{ display:"flex", alignItems:"center", gap:12 }}>
        <div style={{ flex:1, height:1, background:"#DDD5CA" }}/>
        <span style={{ color:"#B0A090", fontSize:13, fontFamily:"Lora,Georgia,serif",
          fontStyle:"italic" }}>ou rejoindre</span>
        <div style={{ flex:1, height:1, background:"#DDD5CA" }}/>
      </div>

      <Card>
        <Label>Code de la salle</Label>
        <Input value={join} onChange={e=>setJoin(e.target.value.toUpperCase())}
          placeholder="ABCDE" maxLength={5}
          style={{ textTransform:"uppercase", letterSpacing:8, textAlign:"center",
            fontSize:26, fontFamily:"'Boogaloo',cursive" }}/>
        <Btn onClick={onJoin} disabled={busy}>
          {busy ? "Connexion…" : "Rejoindre"}
        </Btn>
      </Card>
    </Page>
  );
}

/* ─── LOBBY ────────────────────────────────────────────────────────────────── */
function Lobby({ room, set, me, isLeader }) {
  const { players, teams, code } = room;

  const pick = team => {
    const alreadyIn = teams[team].includes(me.id);
    if (teams[team].length >= 2 && !alreadyIn) return;
    const t2 = { ...teams };
    TEAM_KEYS.forEach(k => { t2[k] = t2[k].filter(id => id !== me.id); });
    if (!alreadyIn) t2[team] = [...t2[team], me.id];
    set(s => ({
      ...s, teams:t2,
      players: s.players.map(p => p.id===me.id ? { ...p, team:alreadyIn?null:team } : p)
    }));
  };

  const canStart = TEAM_KEYS.filter(k => teams[k].length===2).length >= 2
    && players.every(p => p.team !== null);

  const go = () => {
    const votes = {};
    players.forEach(p => { votes[p.id] = []; });
    set(s => ({ ...s, phase:"category", votes }));
  };

  return (
    <Page>
      <div style={{ paddingTop:24 }}>
        <Wordmark size={38}/>
        <div style={{ marginTop:16, background:"#fff", borderRadius:14,
          padding:"12px 18px", display:"flex", alignItems:"center",
          justifyContent:"space-between", boxShadow:"0 2px 12px #2C201610" }}>
          <span style={{ color:"#9A8878", fontSize:10, letterSpacing:2.5,
            textTransform:"uppercase", fontFamily:"Lora,serif" }}>Code de la salle</span>
          <span style={{ fontSize:28, fontFamily:"'Boogaloo',cursive",
            letterSpacing:8, color:"#2C2016" }}>{code}</span>
        </div>
      </div>

      <SectionTitle>Choisis ton équipe</SectionTitle>

      {TEAM_KEYS.map(k => {
        const T = TEAMS[k];
        const members = teams[k].map(id => players.find(p => p.id===id)).filter(Boolean);
        const mine = teams[k].includes(me?.id);
        const full = teams[k].length >= 2 && !mine;
        return (
          <div key={k} onClick={() => !full && pick(k)} style={{
            background: mine ? T.light : "#fff",
            border:`2px solid ${mine ? T.bg : "#E8E0D5"}`,
            borderRadius:18, padding:"13px 15px",
            display:"flex", alignItems:"center", gap:12,
            cursor: full ? "not-allowed" : "pointer",
            opacity: full ? 0.42 : 1,
            transition:"all .18s",
            boxShadow: mine ? `0 4px 20px ${T.bg}28` : "0 2px 8px #2C201606",
          }}>
            {/* color strip */}
            <div style={{ width:5, height:52, borderRadius:4,
              background: mine ? T.bg : "#D4C8BC", flexShrink:0, transition:"background .2s" }}/>
            <div style={{ flex:1 }}>
              <div style={{ fontFamily:"'Boogaloo',cursive", fontSize:17, letterSpacing:1,
                color: mine ? T.text : "#5A4A3A", marginBottom:7 }}>
                Team {T.label}
              </div>
              <div style={{ display:"flex", gap:8 }}>
                {[0,1].map(i => (
                  <div key={i} style={{
                    flex:1, height:28, borderRadius:8,
                    background: members[i] ? T.bg : "transparent",
                    border:`1.5px solid ${members[i] ? T.bg : "#D4C8BC"}`,
                    display:"flex", alignItems:"center", justifyContent:"center",
                    transition:"all .2s",
                  }}>
                    {members[i]
                      ? <span style={{ fontSize:12, fontWeight:700, color:"#fff",
                          fontFamily:"Lora,serif" }}>
                          {members[i].name}{members[i].id===me?.id?" · moi":""}
                        </span>
                      : <span style={{ fontSize:11, color:"#B0A090",
                          fontFamily:"Lora,serif", fontStyle:"italic" }}>libre</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}

      {isLeader
        ? <Btn onClick={go} accent disabled={!canStart} style={{ marginTop:4 }}>
            {canStart ? "Choisir les catégories →" : "En attente des joueurs…"}
          </Btn>
        : <Wait>En attente du leader</Wait>}
    </Page>
  );
}

/* ─── CATEGORY ─────────────────────────────────────────────────────────────── */
function Category({ room, set, me, isLeader }) {
  const { votes, players, teams } = room;
  const mine   = votes[me?.id] || [];
  const teamOf = pid => TEAM_KEYS.find(k => teams[k].includes(pid));

  const toggle = id => {
    let next;
    if (mine.includes(id)) next = mine.filter(c => c !== id);
    else { if (mine.length >= 2) return; next = [...mine, id]; }
    set(s => ({ ...s, votes:{ ...s.votes, [me.id]:next } }));
  };

  const votesFor = id => {
    const res = [];
    players.forEach(p => { if ((votes[p.id]||[]).includes(id)) res.push({ p, team:teamOf(p.id) }); });
    return res;
  };

  const allReady = players.every(p => (votes[p.id]||[]).length === 2);

  const advance = () => {
    const total = {};
    CATEGORIES.forEach(c => { total[c.id] = 0; });
    Object.values(votes).forEach(v => v.forEach(id => { if (total[id]!==undefined) total[id]++; }));
    const pool = [];
    CATEGORIES.forEach(cat => {
      const n = total[cat.id];
      if (n > 0) {
        shuffle(CARDS[cat.id]).slice(0, Math.min(n*4, CARDS[cat.id].length))
          .forEach(name => pool.push({ name, cat:cat.id, id:Math.random().toString(36).slice(2) }));
      }
    });
    const shuffled = shuffle(pool);
    const hands = {}, disc = {};
    players.forEach((p,i) => {
      hands[p.id] = shuffled.slice(i*12,(i+1)*12).map(c=>c.id);
      disc[p.id]  = [];
    });
    set(s => ({ ...s, phase:"draft", cards:shuffled, hands, discarded:disc }));
  };

  return (
    <Page>
      <div style={{ paddingTop:24 }}>
        <Wordmark size={38}/>
        <p style={{ color:"#9A8878", fontSize:14, fontFamily:"Lora,Georgia,serif",
          fontStyle:"italic", marginTop:6 }}>Chacun choisit 2 catégories</p>
      </div>

      <SectionTitle>Les catégories</SectionTitle>

      {CATEGORIES.map(cat => {
        const voters = votesFor(cat.id);
        const picked = mine.includes(cat.id);
        const locked = mine.length >= 2 && !picked;
        return (
          <div key={cat.id} style={{
            background:"#fff", borderRadius:14, padding:"12px 14px",
            display:"flex", alignItems:"center", gap:10,
            border:`1.5px solid ${picked?"#D93A2B":"#E8E0D5"}`,
            boxShadow: picked?"0 3px 14px #D93A2B1A":"0 1px 4px #2C201606",
            transition:"all .18s",
          }}>
            <div style={{ flex:1 }}>
              <div style={{ fontFamily:"'Boogaloo',cursive", fontSize:16, letterSpacing:.6,
                color:"#2C2016", marginBottom:8 }}>{cat.label}</div>
              {/* Battery */}
              <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ display:"flex", alignItems:"center", gap:2,
                  background:"#F0EBE3", borderRadius:6, padding:"3px 4px",
                  border:"1.5px solid #DDD5CA" }}>
                  {players.map(p => {
                    const v = (votes[p.id]||[]).includes(cat.id);
                    const team = teamOf(p.id);
                    const col  = team ? TEAMS[team].bg : "#C8BAA8";
                    return (
                      <div key={p.id} style={{
                        width:13, height:19, borderRadius:3,
                        background: v ? col : "transparent",
                        border:`1.5px solid ${v ? col : "#C8BAA8"}`,
                        transition:"background .25s, border-color .25s",
                      }}/>
                    );
                  })}
                  <div style={{ width:5, height:10, background:"#C8BAA8",
                    borderRadius:"0 3px 3px 0", marginLeft:2 }}/>
                </div>
                <span style={{ fontSize:11, color:"#9A8878",
                  fontFamily:"Lora,serif" }}>{voters.length}/{players.length}</span>
              </div>
            </div>

            <button onClick={() => !locked && toggle(cat.id)} style={{
              width:36, height:36, borderRadius:10, flexShrink:0,
              border:`1.5px solid ${picked?"#D93A2B":locked?"#DDD5CA":"#C8BAA8"}`,
              background: picked ? "#D93A2B" : "transparent",
              color: picked ? "#fff" : locked ? "#C8BAA8" : "#7A5A42",
              fontSize:18, fontWeight:700, cursor: locked?"not-allowed":"pointer",
              display:"flex", alignItems:"center", justifyContent:"center",
              transition:"all .15s",
            }}>
              {picked ? "✓" : "+"}
            </button>
          </div>
        );
      })}

      <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
        {mine.map(id => {
          const cat = CATEGORIES.find(c => c.id===id);
          return (
            <span key={id} style={{ background:"#D93A2B", color:"#fff", borderRadius:20,
              padding:"4px 14px", fontSize:13, fontFamily:"'Boogaloo',cursive",
              letterSpacing:.6 }}>{cat?.label}</span>
          );
        })}
      </div>

      {isLeader
        ? <Btn onClick={advance} accent disabled={!allReady}>
            {allReady
              ? "Distribuer les cartes →"
              : `En attente… (${players.filter(p=>(votes[p.id]||[]).length===2).length}/${players.length})`}
          </Btn>
        : <Wait>{allReady?"Prêt — en attente du leader":"En attente des autres joueurs"}</Wait>}
    </Page>
  );
}

/* ─── DRAFT ────────────────────────────────────────────────────────────────── */
function Draft({ room, set, me }) {
  const { cards, hands, discarded } = room;
  const myHand  = (hands[me?.id]||[]).map(id=>cards.find(c=>c.id===id)).filter(Boolean);
  const myDisc  = discarded[me?.id] || [];
  const isLead  = room.leader === me?.id;

  const toggle = id => {
    let next;
    if (myDisc.includes(id)) next = myDisc.filter(x=>x!==id);
    else { if (myDisc.length>=2) return; next=[...myDisc,id]; }
    set(s => ({ ...s, discarded:{ ...s.discarded, [me.id]:next } }));
  };

  const allDone = Object.keys(discarded).every(pid => discarded[pid].length===2);

  const go = () => {
    const bad = new Set(Object.values(discarded).flat());
    const remaining = shuffle(cards.filter(c=>!bad.has(c.id)));
    const { teams, players } = room;
    const active = TEAM_KEYS.filter(k=>teams[k].length>0);
    const order  = [];
    for (let i=0;i<2;i++) active.forEach(k=>{ if(teams[k][i]) order.push({pid:teams[k][i],team:k}); });
    set(s => ({ ...s, phase:"game", cards:remaining, deckIndex:0, turnIndex:0,
      turnOrder:order, turnActive:false, scores:{A:0,B:0,C:0,D:0}, round:1 }));
  };

  return (
    <Page>
      <div style={{ paddingTop:24 }}>
        <Wordmark size={38}/>
        <p style={{ color:"#9A8878", fontSize:14, fontFamily:"Lora,Georgia,serif",
          fontStyle:"italic", marginTop:6 }}>Écarte 2 cartes de ta main</p>
      </div>

      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline" }}>
        <SectionTitle>Ta main</SectionTitle>
        <span style={{ fontSize:13, fontFamily:"Lora,serif", fontStyle:"italic",
          color: myDisc.length===2 ? "#3D7A3A" : "#9A8878" }}>
          {myDisc.length===2 ? "Prêt !" : `${myDisc.length}/2 écartées`}
        </span>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
        {myHand.map(card => {
          const disc = myDisc.includes(card.id);
          const done = myDisc.length>=2 && !disc;
          return (
            <div key={card.id} onClick={()=>!done&&toggle(card.id)} style={{
              background: disc?"#FAEAE8":"#fff",
              border:`2px solid ${disc?"#D93A2B":"#E8E0D5"}`,
              borderRadius:14, padding:"13px 12px",
              display:"flex", flexDirection:"column", alignItems:"center", gap:5,
              cursor: done?"not-allowed":"pointer",
              position:"relative", transition:"all .18s",
              opacity: disc?0.55:done?0.36:1,
              boxShadow: disc?"none":"0 2px 8px #2C201606",
            }}>
              <span style={{ fontSize:9, color:"#9A8878", textTransform:"uppercase",
                letterSpacing:1.8, fontWeight:600, fontFamily:"Lora,serif" }}>
                {CATEGORIES.find(c=>c.id===card.cat)?.label}
              </span>
              <span style={{ fontSize:14, fontWeight:600, color:"#2C2016",
                textAlign:"center", fontFamily:"Lora,Georgia,serif",
                fontStyle:"italic", lineHeight:1.3 }}>{card.name}</span>
              {disc && <div style={{ position:"absolute", top:7, right:9,
                width:18, height:18, background:"#D93A2B", borderRadius:"50%",
                display:"flex", alignItems:"center", justifyContent:"center",
                color:"#fff", fontSize:11, fontWeight:900 }}>×</div>}
            </div>
          );
        })}
      </div>

      <div style={{ textAlign:"right", fontSize:12, color:"#9A8878",
        fontFamily:"Lora,serif", fontStyle:"italic" }}>
        {Object.values(discarded).filter(d=>d.length===2).length}/{Object.keys(discarded).length} joueurs prêts
      </div>

      {isLead && (
        <Btn onClick={go} accent disabled={!allDone}>
          {allDone ? "Lancer la partie !" : "En attente des joueurs…"}
        </Btn>
      )}
    </Page>
  );
}

/* ─── GAME ─────────────────────────────────────────────────────────────────── */
function Game({ room, set, me, isLeader }) {
  const { cards, deckIndex, turnIndex, turnOrder, turnActive,
          scores, round, players, teams } = room;
  const [t, setT] = useState(30);
  const timerRef  = useRef(null);

  const cur       = turnOrder[turnIndex % turnOrder.length];
  const isMe      = cur?.pid === me?.id;
  const card      = deckIndex < cards.length ? cards[deckIndex] : null;
  const cat       = card ? CATEGORIES.find(c=>c.id===card.cat) : null;
  const deckEmpty = deckIndex >= cards.length;
  const active    = TEAM_KEYS.filter(k=>(teams[k]||[]).length>0);

  const startTurn = () => { setT(30); set(s=>({...s,turnActive:true})); };

  useEffect(() => {
    if (!turnActive || !isMe) return;
    timerRef.current = setInterval(() => {
      setT(p => { if(p<=1){clearInterval(timerRef.current);endTurn();return 0;} return p-1; });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [turnActive, isMe]);

  const endTurn = () => {
    clearInterval(timerRef.current);
    set(s=>({...s,turnActive:false,turnIndex:s.turnIndex+1}));
  };
  const correct = () => {
    set(s=>{
      const ni=s.deckIndex+1; const empty=ni>=s.cards.length;
      if(empty) clearInterval(timerRef.current);
      return{...s,deckIndex:ni,scores:{...s.scores,[cur.team]:s.scores[cur.team]+1},
        turnActive:empty?false:s.turnActive};
    });
  };
  const pass = () => {
    if(!card) return;
    set(s=>{const rest=s.cards.filter(c=>c.id!==card.id);return{...s,cards:[...rest,card]};});
  };
  const nextRound = () => {
    set(s=>({...s,deckIndex:0,cards:shuffle(s.cards),turnActive:false,round:s.round+1}));
  };

  /* ── End of deck ── */
  if (deckEmpty && !turnActive) {
    const maxS = Math.max(...active.map(k=>scores[k]));
    return (
      <Page>
        <div style={{ paddingTop:32, paddingBottom:8, textAlign:"center" }}>
          <Wordmark size={46} center/>
          <p style={{ fontFamily:"Lora,Georgia,serif", fontStyle:"italic",
            color:"#9A8878", marginTop:8, fontSize:15 }}>Manche {round} terminée</p>
        </div>
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {active.sort((a,b)=>scores[b]-scores[a]).map(k => {
            const T=TEAMS[k]; const win=scores[k]===maxS;
            return (
              <div key={k} style={{
                background:win?T.light:"#fff",
                border:`2px solid ${win?T.bg:"#E8E0D5"}`,
                borderRadius:18, padding:"15px 20px",
                display:"flex", alignItems:"center", gap:14,
                boxShadow:win?`0 4px 20px ${T.bg}28`:"0 2px 8px #2C201606",
              }}>
                <div style={{ width:6,height:44,borderRadius:4,background:T.bg,flexShrink:0 }}/>
                <div style={{ flex:1 }}>
                  <div style={{ fontFamily:"'Boogaloo',cursive",fontSize:17,
                    letterSpacing:1,color:T.text }}>Team {T.label}</div>
                  <div style={{ fontSize:11,color:"#9A8878",marginTop:2,fontFamily:"Lora,serif" }}>
                    {teams[k].map(id=>players.find(p=>p.id===id)?.name).filter(Boolean).join(" · ")}
                  </div>
                </div>
                <div style={{ fontSize:32,fontFamily:"'Boogaloo',cursive",color:T.text }}>{scores[k]}</div>
                {win && <div style={{ fontSize:20,color:T.accent }}>★</div>}
              </div>
            );
          })}
        </div>
        {isLeader&&round<3&&<Btn accent onClick={nextRound} style={{marginTop:8}}>Manche {round+1} →</Btn>}
        {round>=3&&<p style={{ textAlign:"center",color:"#9A8878",
          fontFamily:"'Boogaloo',cursive",fontSize:20,letterSpacing:.5,marginTop:12 }}>
          Partie terminée !
        </p>}
      </Page>
    );
  }

  const pct=t/30; const r=42; const circ=2*Math.PI*r;

  return (
    <Page>
      {/* Score strip */}
      <div style={{ display:"flex",gap:6,paddingTop:20,paddingBottom:2,flexWrap:"wrap" }}>
        {active.map(k => {
          const T=TEAMS[k]; const isCur=cur?.team===k;
          return (
            <div key={k} style={{
              display:"flex",alignItems:"center",gap:6,
              background:isCur?T.light:"#fff",borderRadius:20,padding:"5px 12px",
              border:`1.5px solid ${isCur?T.bg:"#E8E0D5"}`,
              boxShadow:isCur?`0 2px 10px ${T.bg}28`:"none",transition:"all .2s",
            }}>
              <div style={{ width:8,height:8,borderRadius:"50%",background:T.bg }}/>
              <span style={{ fontSize:14,fontFamily:"'Boogaloo',cursive",
                color:T.text,letterSpacing:.5 }}>{scores[k]}</span>
            </div>
          );
        })}
        <div style={{ marginLeft:"auto",background:"#fff",borderRadius:20,
          padding:"5px 14px",fontSize:11,color:"#9A8878",letterSpacing:1.5,
          textTransform:"uppercase",fontFamily:"Lora,serif",border:"1.5px solid #E8E0D5" }}>
          Manche {round}/3
        </div>
      </div>

      <div style={{ textAlign:"center",color:"#9A8878",fontSize:12,
        fontFamily:"Lora,serif",fontStyle:"italic" }}>
        {cards.length-deckIndex} carte{cards.length-deckIndex>1?"s":""} restante{cards.length-deckIndex>1?"s":""}
      </div>

      {isMe ? (
        <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:16,paddingTop:4 }}>
          <div style={{ background:"#FAEAE8",border:"2px solid #D93A2B",borderRadius:14,
            padding:"10px 28px",fontFamily:"'Boogaloo',cursive",
            fontSize:19,color:"#8C1A10",letterSpacing:1 }}>
            C'EST TON TOUR !
          </div>

          {!turnActive ? (
            <button onClick={startTurn} style={{
              padding:"18px 64px",borderRadius:16,border:"none",
              background:"#D93A2B",color:"#fff",
              fontSize:22,fontFamily:"'Boogaloo',cursive",letterSpacing:1.5,
              cursor:"pointer",boxShadow:"0 6px 24px #D93A2B40",
            }}>COMMENCER</button>
          ) : (
            <>
              {/* Timer ring */}
              <div style={{ position:"relative",width:110,height:110 }}>
                <svg width="110" height="110" style={{ transform:"rotate(-90deg)" }}>
                  <circle cx="55" cy="55" r={r} fill="none" stroke="#EDE5DB" strokeWidth="7"/>
                  <circle cx="55" cy="55" r={r} fill="none"
                    stroke={t>10?"#3D7A3A":"#D93A2B"} strokeWidth="7"
                    strokeDasharray={`${pct*circ} ${circ}`} strokeLinecap="round"
                    style={{ transition:"stroke-dasharray 1s linear,stroke .3s" }}/>
                </svg>
                <div style={{ position:"absolute",inset:0,display:"flex",
                  alignItems:"center",justifyContent:"center",
                  fontFamily:"'Boogaloo',cursive",fontSize:34,
                  color:t>10?"#2C2016":"#D93A2B" }}>{t}</div>
              </div>

              {card && (
                <div style={{ background:"#fff",border:"1.5px solid #DDD5CA",borderRadius:20,
                  padding:"26px 24px",width:"100%",boxSizing:"border-box",textAlign:"center",
                  boxShadow:"0 8px 32px #2C201614" }}>
                  <div style={{ fontSize:9,textTransform:"uppercase",letterSpacing:2.5,
                    color:"#9A8878",fontWeight:600,marginBottom:10,fontFamily:"Lora,serif" }}>
                    {cat?.label}
                  </div>
                  <div style={{ fontSize:26,fontWeight:600,color:"#2C2016",
                    fontFamily:"Lora,Georgia,serif",fontStyle:"italic",lineHeight:1.2 }}>
                    {card.name}
                  </div>
                </div>
              )}

              <div style={{ display:"flex",gap:10,width:"100%" }}>
                <button onClick={correct} style={{ flex:1,padding:"15px 0",borderRadius:14,
                  background:"#3D7A3A",color:"#fff",border:"none",
                  fontSize:17,fontFamily:"'Boogaloo',cursive",letterSpacing:.8,
                  cursor:"pointer",boxShadow:"0 4px 16px #3D7A3A30" }}>TROUVÉ</button>
                <button onClick={pass} style={{ flex:1,padding:"15px 0",borderRadius:14,
                  background:"#F0EBE3",color:"#7A5A42",border:"none",
                  fontSize:17,fontFamily:"'Boogaloo',cursive",letterSpacing:.8,
                  cursor:"pointer" }}>PASSER</button>
              </div>
              <button onClick={endTurn} style={{ width:"100%",padding:"11px 0",borderRadius:14,
                background:"transparent",color:"#9A8878",border:"1.5px solid #DDD5CA",
                fontSize:13,cursor:"pointer",fontFamily:"Lora,serif",fontStyle:"italic" }}>
                Fin de tour
              </button>
            </>
          )}
        </div>
      ) : (
        <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:14,paddingTop:20 }}>
          {cur && (() => {
            const T=TEAMS[cur.team];
            const pl=players.find(p=>p.id===cur.pid);
            return (
              <div style={{ background:T.light,border:`2px solid ${T.bg}`,borderRadius:18,
                padding:"16px 28px",textAlign:"center",width:"100%",boxSizing:"border-box",
                boxShadow:`0 4px 20px ${T.bg}20` }}>
                <div style={{ fontSize:9,textTransform:"uppercase",letterSpacing:2,
                  color:T.text,fontWeight:600,marginBottom:4,opacity:.65,fontFamily:"Lora,serif" }}>
                  joue
                </div>
                <div style={{ fontSize:26,fontFamily:"'Boogaloo',cursive",
                  color:T.text,letterSpacing:1 }}>{pl?.name}</div>
                <div style={{ fontSize:12,color:T.text,opacity:.6,marginTop:2,
                  fontFamily:"Lora,serif",fontStyle:"italic" }}>Team {T.label}</div>
              </div>
            );
          })()}

          {turnActive && (
            <>
              <p style={{ color:"#3D7A3A",fontFamily:"'Boogaloo',cursive",
                fontSize:19,margin:0,letterSpacing:.8 }}>DEVINEZ !</p>
              <div style={{ position:"relative",width:84,height:84 }}>
                <svg width="84" height="84" style={{ transform:"rotate(-90deg)" }}>
                  <circle cx="42" cy="42" r="34" fill="none" stroke="#EDE5DB" strokeWidth="6"/>
                  <circle cx="42" cy="42" r="34" fill="none"
                    stroke={t>10?"#3D7A3A":"#D93A2B"} strokeWidth="6"
                    strokeDasharray={`${pct*2*Math.PI*34} ${2*Math.PI*34}`}
                    strokeLinecap="round"/>
                </svg>
                <div style={{ position:"absolute",inset:0,display:"flex",
                  alignItems:"center",justifyContent:"center",
                  fontFamily:"'Boogaloo',cursive",fontSize:22,color:"#2C2016" }}>{t}</div>
              </div>
            </>
          )}
          {!turnActive && <Wait>En attente du prochain tour…</Wait>}
        </div>
      )}
    </Page>
  );
}

/* ─── PRIMITIVES ───────────────────────────────────────────────────────────── */
function Page({ children }) {
  return (
    <div style={{ minHeight:"100vh", background:"#F7F2EC",
      fontFamily:"'Lora','Georgia',serif",
      padding:"0 18px 80px", maxWidth:480, margin:"0 auto",
      display:"flex", flexDirection:"column", gap:14 }}>
      {children}
    </div>
  );
}
function Card({ children }) {
  return (
    <div style={{ background:"#fff", borderRadius:18, padding:"20px 20px 16px",
      boxShadow:"0 2px 16px #2C201610", display:"flex", flexDirection:"column", gap:12 }}>
      {children}
    </div>
  );
}
function Label({ children }) {
  return <span style={{ fontSize:10, letterSpacing:2.5, textTransform:"uppercase",
    color:"#9A8878", fontWeight:700, fontFamily:"Lora,serif" }}>{children}</span>;
}
function Input({ style, ...p }) {
  return (
    <input style={{ background:"#F7F2EC", border:"1.5px solid #DDD5CA", borderRadius:10,
      color:"#2C2016", fontSize:17, padding:"12px 14px", outline:"none",
      width:"100%", boxSizing:"border-box", fontFamily:"Lora,Georgia,serif", ...style }} {...p}/>
  );
}
function Btn({ children, accent, disabled, onClick, style }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      borderRadius:14, border:"none", padding:"14px 20px",
      fontSize:16, cursor:disabled?"not-allowed":"pointer",
      background: accent?"#D93A2B":"#EDE5DB",
      color: accent?"#fff":"#7A5A42",
      opacity: disabled?0.45:1,
      width:"100%",
      fontFamily:"'Boogaloo',cursive",
      letterSpacing:.8,
      boxShadow: accent&&!disabled?"0 4px 18px #D93A2B30":"none",
      transition:"opacity .15s",
      ...style,
    }}>{children}</button>
  );
}
function SectionTitle({ children }) {
  return (
    <div style={{ fontFamily:"'Boogaloo',cursive", fontSize:19,
      color:"#5A4A3A", paddingTop:4, letterSpacing:.6 }}>
      {children}
    </div>
  );
}
function Wait({ children }) {
  return (
    <p style={{ textAlign:"center", color:"#9A8878", fontSize:14,
      fontFamily:"Lora,Georgia,serif", fontStyle:"italic", padding:"6px 0" }}>
      {children}
    </p>
  );
}
