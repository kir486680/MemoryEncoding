import { useEffect, useRef } from "react";

// Shows the image presented on the current trial. It appears at onset (t>=0)
// and goes dark after stimulus offset, reflecting what the patient saw.
// Visibility is driven imperatively from playRef each frame.
export default function StimulusCard({ url, name, playRef, win, stimOnDur }) {
  const imgWrapRef = useRef();
  const stateRef = useRef();

  useEffect(() => {
    let raf;
    const tick = () => {
      const t = playRef.current.t;
      const on = t >= 0 && t <= stimOnDur;
      if (imgWrapRef.current) imgWrapRef.current.style.opacity = on ? "1" : "0.12";
      if (stateRef.current)
        stateRef.current.textContent = t < 0 ? "pre-stimulus" : on ? "ON SCREEN" : "post-stimulus";
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stimOnDur]);

  return (
    <div className="stim-card">
      <div className="stim-head">
        <span>stimulus</span>
        <span className="stim-state" ref={stateRef}>pre-stimulus</span>
      </div>
      <div className="stim-img" ref={imgWrapRef}>
        {url ? <img src={url} alt={name} /> : <div className="stim-blank" />}
      </div>
      <div className="stim-name">{name || "—"}</div>
    </div>
  );
}
