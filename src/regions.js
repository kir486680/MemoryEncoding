// Color per anatomical area (hemisphere shares a hue; left slightly darker).
export const AREA_COLORS = {
  amygdala: "#e6194B",
  hippocampus: "#4363d8",
  dorsal_anterior_cingulate_cortex: "#3cb44b",
  pre_supplementary_motor_area: "#f58231",
  ventral_medial_prefrontal_cortex: "#911eb4",
};

export const AREA_LABELS = {
  amygdala: "Amygdala",
  hippocampus: "Hippocampus",
  dorsal_anterior_cingulate_cortex: "dACC",
  pre_supplementary_motor_area: "pre-SMA",
  ventral_medial_prefrontal_cortex: "vmPFC",
};

export function areaOf(region) {
  return region.replace(/_left$/, "").replace(/_right$/, "");
}

export function colorOf(region) {
  return AREA_COLORS[areaOf(region)] || "#999999";
}

export function labelOf(region) {
  const area = AREA_LABELS[areaOf(region)] || areaOf(region);
  const hemi = region.endsWith("_left") ? "L" : "R";
  return `${area} (${hemi})`;
}
