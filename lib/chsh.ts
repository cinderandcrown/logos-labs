import { C0, add, scale } from "./complex";
import type { Density2 } from "./quantum";

export const CLASSICAL_BOUND = 2;
export const TSIRELSON_BOUND = 2 * Math.SQRT2;

export type MitigationMode = {
  trex: boolean;
  xy4: boolean;
};

export type ChshSettings = {
  coherence: number;
  angleDeg: number;
  dephasing: number;
  mitigation: MitigationMode;
};

export type ChshResult = {
  sAnalytic: number;
  sShots: number;
  stderr: number;
  sigma: number;
  tsirelsonProximity: number;
  correlators: [number, number, number, number];
  probabilities: [number, number, number, number];
  visibility: number;
  angles: { a: number; ap: number; b: number; bp: number };
};

const READOUT_Q91 = 0.0022;
const READOUT_Q98 = 0.00623;

function zeros(): Density2 {
  return Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => ({ ...C0 })));
}

function cloneRho(rho: Density2): Density2 {
  return rho.map((row) => row.map((z) => ({ ...z })));
}

export function bellClassicalMixture(coherence: number): Density2 {
  const p = Math.min(1, Math.max(0, coherence));
  const rho = zeros();
  // Classical mixture (|00⟩⟨00| + |11⟩⟨11|)/2
  rho[0][0] = { re: (1 - p) * 0.5, im: 0 };
  rho[3][3] = { re: (1 - p) * 0.5, im: 0 };
  // |Φ+⟩⟨Φ+|
  const half = 0.5 * p;
  rho[0][0] = add(rho[0][0], { re: half, im: 0 });
  rho[0][3] = { re: half, im: 0 };
  rho[3][0] = { re: half, im: 0 };
  rho[3][3] = add(rho[3][3], { re: half, im: 0 });
  return rho;
}

function applyPhaseDamping(rho: Density2, gamma: number): Density2 {
  const g = Math.min(1, Math.max(0, gamma));
  const keep = Math.sqrt(1 - g);
  const next = cloneRho(rho);
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      const qi0 = i & 1;
      const qj0 = j & 1;
      const qi1 = (i >> 1) & 1;
      const qj1 = (j >> 1) & 1;
      let factor = 1;
      if (qi0 !== qj0) factor *= keep;
      if (qi1 !== qj1) factor *= keep;
      next[i][j] = scale(rho[i][j], factor);
    }
  }
  return next;
}

function pauliExpectation(rho: Density2, alpha: number, beta: number): number {
  // Measure σ(θ) = cos(θ) Z + sin(θ) X on each qubit.
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const cb = Math.cos(beta);
  const sb = Math.sin(beta);

  const zz = rho[0][0].re - rho[1][1].re - rho[2][2].re + rho[3][3].re;
  const xx = 2 * (rho[0][3].re + rho[1][2].re);
  const xz = 2 * (rho[0][1].re - rho[2][3].re);
  const zx = 2 * (rho[0][2].re - rho[1][3].re);

  return ca * cb * zz + sa * sb * xx + sa * cb * xz + ca * sb * zx;
}

function applyReadout(e: number, enabled: boolean): number {
  if (!enabled) {
    return e;
  }
  return e * (1 - 2 * READOUT_Q91) * (1 - 2 * READOUT_Q98);
}

function computationalProbabilities(rho: Density2): [number, number, number, number] {
  return [rho[0][0].re, rho[1][1].re, rho[2][2].re, rho[3][3].re];
}

function correlatorProbabilities(e: number): { same: number; diff: number } {
  const clipped = Math.max(-1, Math.min(1, e));
  return { same: (1 + clipped) / 2, diff: (1 - clipped) / 2 };
}

function sampleCorrelator(e: number, shots: number, rng: () => number): { eHat: number; variance: number } {
  const pSame = correlatorProbabilities(e).same;
  let plus = 0;
  for (let i = 0; i < shots; i += 1) {
    if (rng() < pSame) {
      plus += 1;
    }
  }
  const eHat = (2 * plus - shots) / shots;
  const variance = Math.max(0, 1 - eHat * eHat) / shots;
  return { eHat, variance };
}

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function effectiveVisibility(settings: ChshSettings): number {
  const dephasing = settings.mitigation.xy4 ? settings.dephasing * 0.22 : settings.dephasing;
  return Math.min(1, Math.max(0, settings.coherence * (1 - dephasing)));
}

export function evaluateChsh(settings: ChshSettings, shots = 4096, seed = 20261219): ChshResult {
  const visibility = effectiveVisibility(settings);
  let rho = bellClassicalMixture(visibility);
  const residualDephasing = settings.mitigation.xy4 ? settings.dephasing * 0.22 : settings.dephasing;
  rho = applyPhaseDamping(rho, residualDephasing * (1 - settings.coherence * 0.15));

  const theta = (settings.angleDeg * Math.PI) / 180;
  const a = 0;
  const ap = Math.PI / 2;
  const b = theta;
  const bp = Math.PI - theta;

  const raw = [
    pauliExpectation(rho, a, b),
    pauliExpectation(rho, a, bp),
    pauliExpectation(rho, ap, b),
    pauliExpectation(rho, ap, bp),
  ] as [number, number, number, number];

  const applyHardwareReadout = !settings.mitigation.trex && settings.dephasing > 0;
  const correlators = raw.map((e) => applyReadout(e, applyHardwareReadout)) as [
    number,
    number,
    number,
    number,
  ];

  const sAnalytic = correlators[0] - correlators[1] + correlators[2] + correlators[3];

  const rng = mulberry32(seed);
  const samples = correlators.map((e) => sampleCorrelator(e, shots, rng));
  const sShots = samples[0].eHat - samples[1].eHat + samples[2].eHat + samples[3].eHat;
  const stderr = Math.sqrt(samples.reduce((sum, sample) => sum + sample.variance, 0));
  const sigma = stderr > 0 ? (sShots - CLASSICAL_BOUND) / stderr : 0;
  const tsirelsonProximity = Math.max(0, 1 - Math.abs(TSIRELSON_BOUND - sAnalytic) / TSIRELSON_BOUND);

  return {
    sAnalytic,
    sShots,
    stderr,
    sigma,
    tsirelsonProximity,
    correlators,
    probabilities: computationalProbabilities(rho),
    visibility,
    angles: { a, ap, b, bp },
  };
}

export function theoryS(coherence: number, angleDeg: number): number {
  const theta = (angleDeg * Math.PI) / 180;
  return 2 * (Math.cos(theta) + coherence * Math.sin(theta));
}

export const PRESETS = {
  classical: {
    id: "classical",
    label: "Classical Limit",
    detail: "0% coherence · 0°",
    settings: { coherence: 0, angleDeg: 0, dephasing: 0, mitigation: { trex: false, xy4: false } },
    expectedS: 2.0,
    theoryS: 2.0,
  },
  partial: {
    id: "partial",
    label: "Partial Entanglement",
    detail: "50% coherence · 27°",
    settings: { coherence: 0.5, angleDeg: 27, dephasing: 0, mitigation: { trex: false, xy4: false } },
    expectedS: 2.275,
    theoryS: 2.236,
  },
  kingstonBaseline: {
    id: "kingston-baseline",
    label: "IBM Kingston Baseline",
    detail: "S = 2.6821 · Job dcjd3vu3bgfs73dotnd0",
    settings: { coherence: 1, angleDeg: 45, dephasing: 0.08, mitigation: { trex: false, xy4: false } },
    hardwareS: 2.6821,
    hardwareErr: 0.0232,
    jobId: "dcjd3vu3bgfs73dotnd0",
  },
  kingstonTuned: {
    id: "kingston-tuned",
    label: "IBM Kingston Tuned Champion",
    detail: "S = 2.7937 · Job dcjdg7cs3rfc73basd70",
    settings: { coherence: 1, angleDeg: 45, dephasing: 0.08, mitigation: { trex: true, xy4: true } },
    hardwareS: 2.7937,
    hardwareErr: 0.0218,
    jobId: "dcjdg7cs3rfc73basd70",
  },
} as const;
