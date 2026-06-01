import { useEffect, useRef } from "react";

// Transport controls. The time scrubber + readout are updated imperatively from
// playRef each animation frame (no React re-render in the hot path).
export default function PlaybackBar({
  playRef, playing, speed, trial, nTrials, win, stimOnDur,
  onTogglePlay, onSpeed, onGotoTrial,
}) {
  const fillRef = useRef();
  const onsetRef = useRef();
  const offRef = useRef();
  const timeRef = useRef();
  const [w0, w1] = win;
  const span = w1 - w0;

  // position static markers (onset @0, stim-off @stimOnDur)
  useEffect(() => {
    if (onsetRef.current) onsetRef.current.style.left = `${((0 - w0) / span) * 100}%`;
    if (offRef.current) offRef.current.style.left = `${((stimOnDur - w0) / span) * 100}%`;
  }, [w0, span, stimOnDur]);

  // rAF loop: reflect playRef.t onto the scrubber fill + time label
  useEffect(() => {
    let raf;
    const tick = () => {
      const t = playRef.current.t;
      const pct = Math.max(0, Math.min(100, ((t - w0) / span) * 100));
      if (fillRef.current) fillRef.current.style.width = `${pct}%`;
      if (timeRef.current) timeRef.current.textContent = `${t >= 0 ? "+" : ""}${t.toFixed(2)}s`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [w0, span]);

  const scrub = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    playRef.current.t = w0 + f * span;
  };

  return (
    <div className="playbar">
      <button className="play-btn" onClick={onTogglePlay} title={playing ? "Pause" : "Play"}>
        {playing ? "❚❚" : "▶"}
      </button>

      <div className="transport">
        <div className="row1">
          <div className="track" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); scrub(e); }}
               onPointerMove={(e) => { if (e.buttons) scrub(e); }}>
            <div className="onset" ref={onsetRef} />
            <div className="stimoff" ref={offRef} />
            <div className="fill" ref={fillRef} />
          </div>
          <span className="time" ref={timeRef}>+0.00s</span>
        </div>

        <div className="row2">
          <button className="mini" onClick={() => onGotoTrial(trial - 1)} disabled={trial <= 0}>◀</button>
          <input className="trial-range" type="range" min={0} max={Math.max(0, nTrials - 1)}
                 value={trial} onChange={(e) => onGotoTrial(Number(e.target.value))} />
          <button className="mini" onClick={() => onGotoTrial(trial + 1)} disabled={trial >= nTrials - 1}>▶</button>
          <span className="trial-label">trial {trial + 1}/{nTrials}</span>

          <span className="speed-label">speed</span>
          <input className="speed-range" type="range" min={0.05} max={1} step={0.01}
                 value={speed} onChange={(e) => onSpeed(Number(e.target.value))} />
          <span className="speed-val">{speed.toFixed(2)}×</span>
        </div>
      </div>
    </div>
  );
}
