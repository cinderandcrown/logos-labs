"use client";

import { useMemo, useState } from "react";
import { HudCard } from "./HudCard";
import {
  CHAMPION_CALIBRATION,
  KINGSTON,
  isChampionEdge,
  neighborsOf,
  qubitById,
} from "@/lib/kingston";

type Selection =
  | { kind: "qubit"; id: number }
  | { kind: "edge"; a: number; b: number }
  | null;

export function ChipExplorer() {
  const [selection, setSelection] = useState<Selection>({ kind: "edge", a: 91, b: 98 });
  const coords = useMemo(() => {
    const map = new Map(KINGSTON.coordinates.map((qubit) => [qubit.id, qubit]));
    return map;
  }, []);

  const project = (id: number) => {
    const qubit = coords.get(id);
    if (!qubit) return { x: 0, y: 0 };
    return { x: 36 + qubit.x * 42, y: 28 + qubit.y * 36 };
  };

  return (
    <HudCard id="chip" className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-violet">LAB 03</p>
          <h2 className="font-display mt-2 text-2xl tracking-[0.12em] text-white md:text-3xl">
            IBM_KINGSTON HERON r2
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-muted">
          156-qubit heavy-hex lattice with 176 couplers. Champion pair Q91 ↔ Q98 is highlighted.
          Calibration numbers below are the verified pair specs only.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="overflow-x-auto border border-cyan/15 bg-black/30 p-2">
          <svg viewBox="0 0 700 560" className="h-auto w-full min-w-[520px]" role="img" aria-label="ibm_kingston heavy-hex lattice">
            {KINGSTON.edges.map(([a, b]) => {
              const pa = project(a);
              const pb = project(b);
              const champion = isChampionEdge(a, b);
              const active =
                selection?.kind === "edge" &&
                ((selection.a === a && selection.b === b) || (selection.a === b && selection.b === a));
              return (
                <line
                  key={`${a}-${b}`}
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={champion ? "#FF3B00" : active ? "#00E5FF" : "rgba(0,229,255,0.28)"}
                  strokeWidth={champion ? 3.4 : active ? 2.4 : 1.2}
                  className="cursor-pointer"
                  onClick={() => setSelection({ kind: "edge", a, b })}
                />
              );
            })}
            {KINGSTON.coordinates.map((qubit) => {
              const p = project(qubit.id);
              const champion = qubit.id === 91 || qubit.id === 98;
              const active = selection?.kind === "qubit" && selection.id === qubit.id;
              return (
                <g
                  key={qubit.id}
                  className="cursor-pointer"
                  onClick={() => setSelection({ kind: "qubit", id: qubit.id })}
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={champion ? 9 : 6.5}
                    fill={champion ? "#FF3B00" : active ? "#00E5FF" : "#08090C"}
                    stroke={champion ? "#FF3B00" : "#00E5FF"}
                    strokeWidth={champion ? 2 : 1}
                  />
                  <text
                    x={p.x}
                    y={p.y - 10}
                    textAnchor="middle"
                    fill={champion ? "#FF3B00" : "rgba(244,246,249,0.55)"}
                    fontSize="8"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {qubit.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <Inspector selection={selection} />
      </div>
    </HudCard>
  );
}

function Inspector({ selection }: { selection: Selection }) {
  if (!selection) {
    return (
      <div className="border border-white/10 p-4 text-sm text-muted">
        Select a qubit or coupler to open the HUD inspector.
      </div>
    );
  }

  if (selection.kind === "edge") {
    const champion = isChampionEdge(selection.a, selection.b);
    return (
      <div className="border border-gold/30 bg-black/30 p-5">
        <p className="font-mono text-[10px] tracking-[0.22em] text-gold">COUPLER INSPECTOR</p>
        <h3 className="font-display mt-2 text-2xl text-white">
          Q{selection.a} ↔ Q{selection.b}
        </h3>
        {champion ? (
          <div className="mt-4 space-y-2 text-sm leading-6 text-muted">
            <p>
              Selected out of {CHAMPION_CALIBRATION.selectedOutOf} pairs. CZ gate error{" "}
              <span className="text-cyan">{CHAMPION_CALIBRATION.czError}</span>.
            </p>
            <p>
              Readout error {CHAMPION_CALIBRATION.readoutError.q91} / {CHAMPION_CALIBRATION.readoutError.q98}.
              T1 {CHAMPION_CALIBRATION.t1Us.q91} / {CHAMPION_CALIBRATION.t1Us.q98} µs.
              T2 {CHAMPION_CALIBRATION.t2Us.q91} / {CHAMPION_CALIBRATION.t2Us.q98} µs.
            </p>
            <p>
              Layout selection plus TREX readout mitigation and XY4 dynamical decoupling lifted
              hardware S from 2.6821 to 2.7937, closing 76% of the gap to the ideal 2.8284 ceiling.
            </p>
          </div>
        ) : (
          <p className="mt-4 text-sm leading-6 text-muted">
            This coupler is part of the public ibm_kingston heavy-hex map. Verified champion
            calibration is published for Q91 ↔ Q98; other edges are shown for topology only.
          </p>
        )}
      </div>
    );
  }

  const qubit = qubitById(selection.id);
  const neighbors = neighborsOf(selection.id);
  const champion = selection.id === 91 || selection.id === 98;
  return (
    <div className="border border-cyan/30 bg-black/30 p-5">
      <p className="font-mono text-[10px] tracking-[0.22em] text-cyan">QUBIT INSPECTOR</p>
      <h3 className="font-display mt-2 text-2xl text-white">Q{selection.id}</h3>
      <p className="mt-2 font-mono text-xs text-muted">
        {qubit?.kind ?? "data"} site · neighbors {neighbors.map((n) => `Q${n}`).join(" · ")}
      </p>
      {champion ? (
        <div className="mt-4 space-y-2 text-sm leading-6 text-muted">
          <p>
            T1 {selection.id === 91 ? CHAMPION_CALIBRATION.t1Us.q91 : CHAMPION_CALIBRATION.t1Us.q98} µs · T2{" "}
            {selection.id === 91 ? CHAMPION_CALIBRATION.t2Us.q91 : CHAMPION_CALIBRATION.t2Us.q98} µs
          </p>
          <p>
            Readout error{" "}
            {selection.id === 91
              ? CHAMPION_CALIBRATION.readoutError.q91
              : CHAMPION_CALIBRATION.readoutError.q98}
          </p>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-6 text-muted">
          Topology is live. Per-qubit calibration in this archive is locked to the champion pair
          so unpublished numbers are never invented.
        </p>
      )}
    </div>
  );
}
