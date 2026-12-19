import {
  abs2,
  add,
  c,
  C0,
  C1,
  type Complex,
  conj,
  expI,
  mul,
  scale,
} from "./complex";

/** Two-qubit statevector in computational order |00⟩, |01⟩, |10⟩, |11⟩ with q0 as the least-significant bit. */
export type State2 = [Complex, Complex, Complex, Complex];

export type QubitIndex = 0 | 1;

export type SingleGate = "H" | "X" | "Y" | "Z" | "S" | "T";

export type CircuitOp =
  | { kind: "single"; gate: SingleGate; target: QubitIndex }
  | { kind: "cnot"; control: QubitIndex; target: QubitIndex };

export type BlochVector = {
  x: number;
  y: number;
  z: number;
  r: number;
};

export type Density2 = Complex[][];

const SQRT1_2 = Math.SQRT1_2;

export function zeroState(): State2 {
  return [C1, C0, C0, C0];
}

export function cloneState(psi: State2): State2 {
  return [
    { ...psi[0] },
    { ...psi[1] },
    { ...psi[2] },
    { ...psi[3] },
  ];
}

export function normalize(psi: State2): State2 {
  const n = Math.sqrt(psi.reduce((sum, amp) => sum + abs2(amp), 0));
  if (n === 0) {
    return zeroState();
  }
  return psi.map((amp) => scale(amp, 1 / n)) as State2;
}

function apply1(psi: State2, target: QubitIndex, m: [Complex, Complex, Complex, Complex]): State2 {
  const next: State2 = [C0, C0, C0, C0];
  for (let i = 0; i < 4; i += 1) {
    const bit = (i >> target) & 1;
    const i0 = i & ~(1 << target);
    const i1 = i0 | (1 << target);
    if (bit === 0) {
      next[i0] = add(next[i0], mul(m[0], psi[i]));
      next[i1] = add(next[i1], mul(m[2], psi[i]));
    } else {
      next[i0] = add(next[i0], mul(m[1], psi[i]));
      next[i1] = add(next[i1], mul(m[3], psi[i]));
    }
  }
  return next;
}

export function applyGate(psi: State2, gate: SingleGate, target: QubitIndex): State2 {
  switch (gate) {
    case "H":
      return apply1(psi, target, [c(SQRT1_2), c(SQRT1_2), c(SQRT1_2), c(-SQRT1_2)]);
    case "X":
      return apply1(psi, target, [C0, C1, C1, C0]);
    case "Y":
      return apply1(psi, target, [C0, c(0, -1), c(0, 1), C0]);
    case "Z":
      return apply1(psi, target, [C1, C0, C0, c(-1)]);
    case "S":
      return apply1(psi, target, [C1, C0, C0, c(0, 1)]);
    case "T":
      return apply1(psi, target, [C1, C0, C0, expI(Math.PI / 4)]);
    default: {
      const exhaustive: never = gate;
      return exhaustive;
    }
  }
}

export function applyCnot(psi: State2, control: QubitIndex, target: QubitIndex): State2 {
  const next = cloneState(psi);
  for (let i = 0; i < 4; i += 1) {
    const controlOn = ((i >> control) & 1) === 1;
    const targetOn = ((i >> target) & 1) === 1;
    if (controlOn && !targetOn) {
      const flipped = i | (1 << target);
      next[i] = psi[flipped];
      next[flipped] = psi[i];
    }
  }
  return next;
}

export function applyOp(psi: State2, op: CircuitOp): State2 {
  switch (op.kind) {
    case "single":
      return applyGate(psi, op.gate, op.target);
    case "cnot":
      return applyCnot(psi, op.control, op.target);
    default: {
      const exhaustive: never = op;
      return exhaustive;
    }
  }
}

export function runCircuit(ops: CircuitOp[]): State2 {
  return ops.reduce((psi, op) => applyOp(psi, op), zeroState());
}

export function probabilities(psi: State2): [number, number, number, number] {
  return [abs2(psi[0]), abs2(psi[1]), abs2(psi[2]), abs2(psi[3])];
}

export function densityFromState(psi: State2): Density2 {
  const rho: Density2 = Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => C0));
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      rho[i][j] = mul(psi[i], conj(psi[j]));
    }
  }
  return rho;
}

export function partialTrace(rho: Density2, keep: QubitIndex): [[Complex, Complex], [Complex, Complex]] {
  const reduced: [[Complex, Complex], [Complex, Complex]] = [
    [C0, C0],
    [C0, C0],
  ];
  for (let a = 0; a < 2; a += 1) {
    for (let b = 0; b < 2; b += 1) {
      let acc = C0;
      for (let other = 0; other < 2; other += 1) {
        const i = keep === 0 ? a + 2 * other : other + 2 * a;
        const j = keep === 0 ? b + 2 * other : other + 2 * b;
        acc = add(acc, rho[i][j]);
      }
      reduced[a][b] = acc;
    }
  }
  return reduced;
}

export function blochFromReduced(rho: [[Complex, Complex], [Complex, Complex]]): BlochVector {
  const x = 2 * rho[0][1].re;
  const y = -2 * rho[0][1].im;
  const z = rho[0][0].re - rho[1][1].re;
  return { x, y, z, r: Math.hypot(x, y, z) };
}

export function blochVectors(psi: State2): [BlochVector, BlochVector] {
  const rho = densityFromState(psi);
  return [blochFromReduced(partialTrace(rho, 0)), blochFromReduced(partialTrace(rho, 1))];
}

function entropyFromReduced(rho: [[Complex, Complex], [Complex, Complex]]): number {
  const z = rho[0][0].re - rho[1][1].re;
  const r = Math.hypot(2 * rho[0][1].re, -2 * rho[0][1].im, z);
  const lPlus = Math.min(1, Math.max(0, (1 + r) / 2));
  const lMinus = Math.min(1, Math.max(0, (1 - r) / 2));
  const term = (lambda: number) => (lambda <= 1e-12 ? 0 : -lambda * Math.log2(lambda));
  return term(lPlus) + term(lMinus);
}

export function vonNeumannEntropyBits(psi: State2): number {
  const rho = densityFromState(psi);
  return entropyFromReduced(partialTrace(rho, 0));
}

export function concurrence(psi: State2): number {
  // For a pure two-qubit state, C = 2 |αδ − βγ|.
  const ad = mul(psi[0], psi[3]);
  const bg = mul(psi[1], psi[2]);
  return Math.min(1, 2 * Math.hypot(ad.re - bg.re, ad.im - bg.im));
}

export function toOpenQasm(ops: CircuitOp[]): string {
  const lines = [
    "OPENQASM 3.0;",
    'include "stdgates.inc";',
    "qubit[2] q;",
    "bit[2] c;",
    "",
  ];
  for (const op of ops) {
    switch (op.kind) {
      case "single":
        lines.push(`${op.gate.toLowerCase()} q[${op.target}];`);
        break;
      case "cnot":
        lines.push(`cx q[${op.control}], q[${op.target}];`);
        break;
      default: {
        const exhaustive: never = op;
        return exhaustive;
      }
    }
  }
  lines.push("c = measure q;");
  return lines.join("\n");
}

export function ketLabel(psi: State2): string {
  const terms: string[] = [];
  const labels = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];
  psi.forEach((amp, index) => {
    const mag = Math.hypot(amp.re, amp.im);
    if (mag < 1e-4) {
      return;
    }
    const phase = Math.atan2(amp.im, amp.re);
    const magText = mag.toFixed(3);
    if (Math.abs(phase) < 1e-3) {
      terms.push(`${magText}${labels[index]}`);
    } else if (Math.abs(Math.abs(phase) - Math.PI) < 1e-3) {
      terms.push(`−${magText}${labels[index]}`);
    } else {
      terms.push(`${magText}e^{${phase.toFixed(2)}i}${labels[index]}`);
    }
  });
  return terms.length === 0 ? "0" : terms.join(" + ").replace(/\+ −/g, "− ");
}
