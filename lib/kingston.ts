import coupling from "@/data/kingston-coupling.json";

export type KingstonQubit = {
  id: number;
  x: number;
  y: number;
  kind: "data" | "bridge";
};

export type KingstonEdge = [number, number];

export type KingstonChip = {
  backend: string;
  processor: string;
  qubits: number;
  couplers: number;
  source: string;
  edges: KingstonEdge[];
  coordinates: KingstonQubit[];
};

export const KINGSTON = coupling as KingstonChip;

export const CHAMPION_PAIR: KingstonEdge = [91, 98];

export const CHAMPION_CALIBRATION = {
  pair: CHAMPION_PAIR,
  selectedOutOf: 176,
  czError: 0.00149,
  readoutError: { q91: 0.0022, q98: 0.00623 },
  t1Us: { q91: 300.2, q98: 201.4 },
  t2Us: { q91: 138.3, q98: 84.6 },
} as const;

export function neighborsOf(qubit: number): number[] {
  return KINGSTON.edges
    .filter(([a, b]) => a === qubit || b === qubit)
    .map(([a, b]) => (a === qubit ? b : a))
    .sort((x, y) => x - y);
}

export function isChampionEdge(a: number, b: number): boolean {
  return (a === 91 && b === 98) || (a === 98 && b === 91);
}

export function qubitById(id: number): KingstonQubit | undefined {
  return KINGSTON.coordinates.find((qubit) => qubit.id === id);
}
