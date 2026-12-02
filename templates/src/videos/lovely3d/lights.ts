// Light presets per time of day. The sun is CAMERA-RELATIVE and frozen per shot (world.ts update()):
// az = degrees from the shot camera's forward axis (0 = sun straight ahead = backlight, +90 = screen right,
// 180 = behind camera), el = elevation. lit/shade/lift are LINEAR RGB multipliers for shade.ts (may exceed 1).
// Field names follow lighting.md 9.1 exactly (the CHAR and POST agents read them); values are tuned on renders.
type C3 = [number, number, number];
export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; lambert: number; sideK: number; term: number;      // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3; // character cards (cast.ts)
  blob: C3; actorShadow: boolean;                                                    // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string; // depth.md 6.5
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;         // three lights (unpatched mats only)
  bias: number; normalBias: number;
};
// Lovely: the two keys keep the template names. "day" = NIGHT STREET (cool moonlight), "golden" = ROOM AT NIGHT
// (warm lamp, no shadow casting: the room walls would block the key).
export const LIGHTS: Record<"day" | "golden", LightPreset> = {
  day: {
    az: 150, el: 55,
    lit: [0.62, 0.68, 1.05], shade: [0.17, 0.17, 0.33], lift: [0.04, 0.05, 0.12], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [0.78, 0.8, 1.0], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.85, 0.85, 1.0],
    blob: [0.5, 0.5, 0.62], actorShadow: false,
    top: "#0b0e2a", hor: "#2c2f6e", skyCurve: [0.0, 0.5, 0.6], fog: "#262a5e", fogNear: 14, fogFar: 140, sunDisc: "#f3ecd2",
    sunCol: "#9fb2ff", sunI: 1.6, sky: "#3a4290", ground: "#1d1830", hemiI: 0.5,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 120, el: 35,
    lit: [1.25, 0.98, 0.78], shade: [0.34, 0.3, 0.5], lift: [0.05, 0.05, 0.12], lambert: 0.35, sideK: 0.82, term: 0.12,
    charTint: [1.0, 0.9, 0.82], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.22, sideTint: [0.88, 0.85, 1.0],
    blob: [0.55, 0.5, 0.62], actorShadow: false,
    top: "#0b0e2a", hor: "#2c2f6e", skyCurve: [0.0, 0.5, 0.6], fog: "#2a2550", fogNear: 30, fogFar: 200, sunDisc: "#000000",
    sunCol: "#ffcf9a", sunI: 2.0, sky: "#c9a8d8", ground: "#5a3a48", hemiI: 0.55,
    bias: -0.0006, normalBias: 0.03,
  },
};

/** world-only look per light (sky stops by elevation in degrees, river colours, cloud palette). All colours are
 *  ON-SCREEN targets under the current PBR-Neutral tone map; world.ts pre-inverts the tone map (shade.ts untone). */
export type WorldLook = {
  sky: { c: string[]; e: number[] };                         // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                                                 // shade.ts uBounce: albedo x bounce on shaded faces turned to the lens
  sat: number;                                                // shade.ts uSat: world albedo saturation (1 = as painted)
  cloud: { lit: string; mid: string; shade: string };
};
export const LOOK: Record<"day" | "golden", WorldLook> = {
  day: {
    sky: { c: ["#2c2f6e", "#242866", "#1a1e52", "#12163f", "#0b0e2a"], e: [0, 4, 10, 20, 45] },
    water: { near: "#1e2a4e", mid: "#1a2448", far: "#141c3c", crest: "#3a4a7a", trough: "#0e1530", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#4a4f8a", mid: "#33376c", shade: "#22254e" },
    bounce: [0, 0, 0],
    sat: 1.05,
  },
  golden: {
    sky: { c: ["#2c2f6e", "#242866", "#1a1e52", "#12163f", "#0b0e2a"], e: [0, 4, 10, 20, 45] },
    water: { near: "#1e2a4e", mid: "#1a2448", far: "#141c3c", crest: "#3a4a7a", trough: "#0e1530", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#4a4f8a", mid: "#33376c", shade: "#22254e" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.05,
  },
};
