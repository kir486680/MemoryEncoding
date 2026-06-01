import { useEffect, useRef } from "react";
import { colorOf, labelOf } from "./regions";

// Canvas raster (top) + PSTH (bottom) for one neuron, aligned to image onset.
export default function PSTHPanel({ unit, unitPsth, meta }) {
  const canvasRef = useRef();

  useEffect(() => {
    if (!unit || !unitPsth || !meta) return;
    const cv = canvasRef.current;
    const W = cv.clientWidth || 360;
    const dpr = window.devicePixelRatio || 1;
    const H = 380;
    cv.width = W * dpr;
    cv.height = H * dpr;
    const ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const padL = 38, padR = 12, padT = 10;
    const plotW = W - padL - padR;
    const tMin = meta.binCenters[0] - meta.binWidth / 2;
    const tMax = meta.binCenters[meta.binCenters.length - 1] + meta.binWidth / 2;
    const x = (t) => padL + ((t - tMin) / (tMax - tMin)) * plotW;

    const rasterTop = padT, rasterH = 210;
    const psthTop = rasterTop + rasterH + 26, psthH = 96;

    // stim-on shading + onset line (both panels)
    const drawGuides = (top, h) => {
      ctx.fillStyle = "rgba(255,205,60,0.18)";
      ctx.fillRect(x(0), top, x(meta.stimOnDur) - x(0), h);
      ctx.strokeStyle = "#e1493a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x(0), top);
      ctx.lineTo(x(0), top + h);
      ctx.stroke();
    };

    // ---- raster ----
    drawGuides(rasterTop, rasterH);
    const raster = unitPsth.raster;
    const nTrials = raster.length;
    const rh = rasterH / nTrials;
    ctx.strokeStyle = "rgba(20,20,30,0.85)";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let tr = 0; tr < nTrials; tr++) {
      const y0 = rasterTop + tr * rh;
      const row = raster[tr];
      for (let s = 0; s < row.length; s++) {
        const px = x(row[s]);
        ctx.moveTo(px, y0);
        ctx.lineTo(px, y0 + Math.max(0.8, rh * 0.9));
      }
    }
    ctx.stroke();
    ctx.fillStyle = "#9aa3b2";
    ctx.font = "10px system-ui";
    ctx.fillText("trials →", padL, rasterTop + 9);

    // ---- PSTH ----
    drawGuides(psthTop, psthH);
    const rate = unitPsth.psth;
    const maxR = Math.max(1e-6, ...rate);
    const bw = (x(meta.binCenters[1]) - x(meta.binCenters[0])) || plotW / rate.length;
    ctx.fillStyle = colorOf(unit.region);
    for (let i = 0; i < rate.length; i++) {
      const h = (rate[i] / maxR) * psthH;
      ctx.fillRect(x(meta.binCenters[i]) - bw / 2, psthTop + psthH - h, bw - 0.5, h);
    }
    // axes
    ctx.strokeStyle = "#444b59";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, psthTop + psthH);
    ctx.lineTo(padL + plotW, psthTop + psthH);
    ctx.stroke();
    ctx.fillStyle = "#9aa3b2";
    ctx.font = "10px system-ui";
    ctx.fillText(`${maxR.toFixed(1)} Hz`, 2, psthTop + 9);
    ctx.fillText("0", 2, psthTop + psthH);
    // x ticks
    [-0.5, 0, 0.5, 1.0, 1.5].forEach((t) => {
      if (t < tMin || t > tMax) return;
      ctx.fillText(`${t}`, x(t) - 6, psthTop + psthH + 14);
    });
    ctx.fillText("time from image onset (s)", padL + plotW / 2 - 60, psthTop + psthH + 26);
  }, [unit, unitPsth, meta]);

  if (!unit) {
    return (
      <div className="panel-empty">
        Click a neuron in the brain to see its stimulus-aligned raster &amp; PSTH.
      </div>
    );
  }

  return (
    <div>
      <div className="panel-head">
        <span className="dot" style={{ background: colorOf(unit.region) }} />
        <strong>Unit #{unit.id}</strong> · {labelOf(unit.region)}
      </div>
      <div className="panel-meta">
        {unit.channel != null && <>microwire ch{unit.channel} · cluster {unit.cluster} · </>}
        MNI ({unit.x}, {unit.y}, {unit.z}) mm
      </div>
      <div className="panel-meta">
        {unit.nSpikes.toLocaleString()} spikes
        {unit.snr != null && <> · SNR {unit.snr}</>}
        {unit.isoDist != null && <> · isolation {unit.isoDist}</>}
      </div>
      {!unitPsth ? (
        <div className="panel-empty">Loading activity…</div>
      ) : (
        <canvas ref={canvasRef} style={{ width: "100%", height: 380 }} />
      )}
    </div>
  );
}
