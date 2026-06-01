import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import Brain from "./Brain";
import Electrodes from "./Electrodes";
import PSTHPanel from "./PSTHPanel";
import PlaybackBar from "./PlaybackBar";
import StimulusCard from "./StimulusCard";
import { mniToWorld } from "./coords";
import { AREA_COLORS, AREA_LABELS } from "./regions";

const BASE = import.meta.env.BASE_URL;

export default function App() {
  const [brain, setBrain] = useState(null);
  const [meta, setMeta] = useState(null);
  const [subjectId, setSubjectId] = useState(null);
  const [sessionKey, setSessionKey] = useState(null);
  const [selected, setSelected] = useState(null);
  const [psth, setPsth] = useState(null); // per-session psth file
  const psthCache = useRef({});

  // playback state (React mirror) + shared mutable clock (hot path)
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(0.15);
  const [trial, setTrial] = useState(0);
  const playRef = useRef({ t: -0.5, playing: false, speed: 0.15, trial: 0, nTrials: 0 });

  // initial load
  useEffect(() => {
    fetch(`${BASE}data/brain.json`).then((r) => r.json()).then(setBrain);
    fetch(`${BASE}data/subjects.json`).then((r) => r.json()).then((d) => {
      setMeta(d);
      // default to the subject with the most recorded neurons (sub-11)
      const s0 =
        d.subjects.find((s) => s.id === "sub-11") || d.subjects[0];
      setSubjectId(s0.id);
      setSessionKey(s0.sessions[0].key);
    });
  }, []);

  const subject = useMemo(() => meta?.subjects.find((s) => s.id === subjectId), [meta, subjectId]);
  const session = useMemo(() => subject?.sessions.find((s) => s.key === sessionKey), [subject, sessionKey]);

  const win = psth?.window || [-0.5, 1.5];
  const stimOnDur = psth?.stimOnDur ?? 1.2;

  // ?select=<unitId> auto-selects a neuron once data is ready (testing/deep-link).
  useEffect(() => {
    if (!session) return;
    const want = new URLSearchParams(window.location.search).get("select");
    if (want != null) {
      const u = session.units.find((x) => String(x.id) === String(want)) || session.units[0];
      if (u) setSelected(u);
    }
  }, [session]);

  // lazy-load psth for the active session
  useEffect(() => {
    if (!sessionKey) return;
    setPsth(null);
    const apply = (d) => {
      playRef.current.nTrials = d.nTrials;
      playRef.current.trial = 0;
      playRef.current.t = d.window ? d.window[0] : -0.5;
      playRef.current.playing = false;
      setTrial(0);
      setPlaying(false);
      setPsth(d);
    };
    if (psthCache.current[sessionKey]) { apply(psthCache.current[sessionKey]); return; }
    let alive = true;
    fetch(`${BASE}data/psth/${sessionKey}.json`).then((r) => r.json()).then((d) => {
      psthCache.current[sessionKey] = d;
      if (alive) apply(d);
    });
    return () => { alive = false; };
  }, [sessionKey]);

  // brain centroid (world) for the orbit target
  const target = useMemo(() => {
    if (!brain) return [0, 5, 15];
    let sx = 0, sy = 0, sz = 0;
    for (const v of brain.vertices) {
      const [wx, wy, wz] = mniToWorld(v[0], v[1], v[2]);
      sx += wx; sy += wy; sz += wz;
    }
    const n = brain.vertices.length;
    return [sx / n, sy / n, sz / n];
  }, [brain]);

  const onSubject = (id) => {
    setSelected(null);
    setSubjectId(id);
    const s = meta.subjects.find((x) => x.id === id);
    setSessionKey(s.sessions[0].key);
  };
  const onSession = (key) => { setSelected(null); setSessionKey(key); };

  const togglePlay = () => {
    const np = !playing;
    if (np && playRef.current.t >= win[1]) playRef.current.t = win[0];
    playRef.current.playing = np;
    setPlaying(np);
  };
  const onSpeed = (v) => { playRef.current.speed = v; setSpeed(v); };
  const gotoTrial = (i) => {
    const n = playRef.current.nTrials;
    const ci = Math.max(0, Math.min(n - 1, i));
    playRef.current.trial = ci;
    playRef.current.t = win[0];
    setTrial(ci);
  };

  const unitPsth = selected && psth ? psth.units[String(selected.id)] : null;
  const imageName = psth?.trialImages?.[trial] || null;
  const imageUrl = imageName ? `${BASE}data/images/${sessionKey}/${imageName}.jpg` : null;

  return (
    <div className="app">
      <aside className="sidebar">
        <h1>Memory Encoding</h1>
        <p className="sub">Single-neuron electrode atlas · DANDI:000469 · MNI152 space</p>

        <label className="field">
          Patient
          <select value={subjectId ?? ""} onChange={(e) => onSubject(e.target.value)}>
            {meta?.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.sessions.reduce((a, b) => a + b.nUnits, 0)} units
              </option>
            ))}
          </select>
        </label>

        {subject && subject.sessions.length > 1 && (
          <label className="field">
            Session
            <select value={sessionKey ?? ""} onChange={(e) => onSession(e.target.value)}>
              {subject.sessions.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.id} · {s.nUnits} units · {s.nTrials} trials
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="legend-cap">region key (shown on a selected neuron)</div>
        <div className="legend">
          {Object.keys(AREA_COLORS).map((a) => (
            <div key={a} className="legend-row">
              <span className="dot" style={{ background: AREA_COLORS[a] }} />
              {AREA_LABELS[a]}
            </div>
          ))}
        </div>

        <div className="panel">
          <PSTHPanel unit={selected} unitPsth={unitPsth} meta={psth} />
        </div>

        <footer>
          {session && (
            <span>{subjectId} {session.id}: {session.nUnits} neurons · {session.nTrials} image presentations</span>
          )}
        </footer>
      </aside>

      <main className="viewport">
        <Canvas camera={{ position: [0, 20, 260], fov: 45, near: 1, far: 2000 }}>
          <color attach="background" args={["#0e1116"]} />
          <ambientLight intensity={0.7} />
          <directionalLight position={[120, 180, 160]} intensity={1.1} />
          <directionalLight position={[-140, -60, -120]} intensity={0.5} />
          {brain && <Brain mesh={brain} />}
          {session && (
            <Electrodes
              units={session.units}
              sessionKey={session.key}
              psth={psth}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
              playRef={playRef}
              onTrialWrap={setTrial}
            />
          )}
          <OrbitControls makeDefault target={target} enableDamping />
        </Canvas>

        {psth && (
          <StimulusCard url={imageUrl} name={imageName} playRef={playRef} win={win} stimOnDur={stimOnDur} />
        )}

        <div className="hint">drag to rotate · scroll to zoom · click a neuron</div>

        {psth && (
          <PlaybackBar
            playRef={playRef}
            playing={playing}
            speed={speed}
            trial={trial}
            nTrials={psth.nTrials}
            win={win}
            stimOnDur={stimOnDur}
            onTogglePlay={togglePlay}
            onSpeed={onSpeed}
            onGotoTrial={gotoTrial}
          />
        )}
      </main>
    </div>
  );
}
