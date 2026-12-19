"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HudCard } from "./HudCard";
import {
  blochVectors,
  concurrence,
  ketLabel,
  probabilities,
  runCircuit,
  toOpenQasm,
  vonNeumannEntropyBits,
  type CircuitOp,
  type QubitIndex,
  type SingleGate,
} from "@/lib/quantum";

const GATES: SingleGate[] = ["H", "X", "Y", "Z", "S", "T"];

export function BlochSandbox() {
  const [ops, setOps] = useState<CircuitOp[]>([
    { kind: "single", gate: "H", target: 0 },
    { kind: "cnot", control: 0, target: 1 },
  ]);
  const [target, setTarget] = useState<QubitIndex>(0);
  const psi = useMemo(() => runCircuit(ops), [ops]);
  const bloch = useMemo(() => blochVectors(psi), [psi]);
  const probs = useMemo(() => probabilities(psi), [psi]);
  const entropy = vonNeumannEntropyBits(psi);
  const conc = concurrence(psi);
  const qasm = toOpenQasm(ops);

  const push = (op: CircuitOp) => setOps((prev) => [...prev, op]);

  return (
    <HudCard id="bloch" className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-violet">LAB 02</p>
          <h2 className="font-display mt-2 text-2xl tracking-[0.12em] text-white md:text-3xl">
            ENTANGLED BLOCH SANDBOX
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-muted">
          Twin reduced Bloch spheres driven by a live 2-qubit complex statevector. A Bell pair
          correctly collapses each local Bloch vector to the origin while entropy rises to 1 bit.
        </p>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="font-mono text-[10px] tracking-[0.18em] text-muted">TARGET</span>
        {([0, 1] as QubitIndex[]).map((qubit) => (
          <button
            key={qubit}
            type="button"
            onClick={() => setTarget(qubit)}
            className={`border px-3 py-1 font-mono text-xs ${
              target === qubit ? "border-cyan text-cyan" : "border-white/15 text-muted"
            }`}
          >
            q{qubit}
          </button>
        ))}
        {GATES.map((gate) => (
          <button
            key={gate}
            type="button"
            onClick={() => push({ kind: "single", gate, target })}
            className="border border-cyan/30 px-3 py-1 font-mono text-xs text-cyan hover:bg-cyan hover:text-void"
          >
            {gate}
          </button>
        ))}
        <button
          type="button"
          onClick={() =>
            push({
              kind: "cnot",
              control: target,
              target: target === 0 ? 1 : 0,
            })
          }
          className="border border-violet/40 px-3 py-1 font-mono text-xs text-violet hover:bg-violet hover:text-white"
        >
          CNOT
        </button>
        <button
          type="button"
          onClick={() => setOps([])}
          className="border border-gold/40 px-3 py-1 font-mono text-xs text-gold"
        >
          Reset
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative grid gap-4 md:grid-cols-2">
          <BlochSphere label="q0" vector={bloch[0]} tint="#00E5FF" />
          <BlochSphere label="q1" vector={bloch[1]} tint="#0047FF" />
          <div className="bridge-pulse pointer-events-none absolute left-1/2 top-1/2 hidden h-px w-24 -translate-x-1/2 bg-gradient-to-r from-cyan via-white to-violet md:block" />
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Von Neumann entropy" value={`${entropy.toFixed(3)} bits`} />
            <Stat label="Concurrence" value={conc.toFixed(3)} />
            <Stat label="|q0| Bloch r" value={bloch[0].r.toFixed(3)} />
            <Stat label="|q1| Bloch r" value={bloch[1].r.toFixed(3)} />
          </div>
          <p className="font-mono text-xs leading-6 text-cyan">{ketLabel(psi)}</p>
          <div className="space-y-2">
            {probs.map((prob, index) => (
              <div key={index} className="grid grid-cols-[48px_1fr_52px] items-center gap-2">
                <span className="font-mono text-xs text-muted">{["|00⟩", "|01⟩", "|10⟩", "|11⟩"][index]}</span>
                <div className="h-1.5 bg-white/5">
                  <div className="h-1.5 bg-gold" style={{ width: `${prob * 100}%` }} />
                </div>
                <span className="font-mono text-xs">{(prob * 100).toFixed(1)}%</span>
              </div>
            ))}
          </div>
          <pre className="overflow-x-auto border border-white/10 bg-black/40 p-3 font-mono text-[11px] leading-5 text-cyan">
            {qasm}
          </pre>
        </div>
      </div>
    </HudCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-white/10 bg-black/25 p-3">
      <p className="font-mono text-[10px] tracking-[0.16em] text-muted">{label}</p>
      <p className="mt-1 font-display text-lg text-white">{value}</p>
    </div>
  );
}

function BlochSphere({
  label,
  vector,
  tint,
}: {
  label: string;
  vector: { x: number; y: number; z: number; r: number };
  tint: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vectorRef = useRef(vector);

  useEffect(() => {
    vectorRef.current = vector;
  }, [vector]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let t = 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const draw = () => {
      t += reduced ? 0 : 0.012;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const size = canvas.clientWidth;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      const cx = size / 2;
      const cy = size / 2;
      const R = size * 0.36;
      const v = vectorRef.current;

      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, R, R * (0.28 + i * 0.18), t, 0, Math.PI * 2);
        ctx.strokeStyle = i === 1 ? `${tint}66` : "rgba(255,255,255,0.08)";
        ctx.stroke();
      }

      const yaw = t;
      const pitch = 0.55;
      const project = (x: number, y: number, z: number) => {
        const x1 = x * Math.cos(yaw) - y * Math.sin(yaw);
        const y1 = x * Math.sin(yaw) + y * Math.cos(yaw);
        const y2 = y1 * Math.cos(pitch) - z * Math.sin(pitch);
        const z2 = y1 * Math.sin(pitch) + z * Math.cos(pitch);
        return { x: cx + x1 * R, y: cy - z2 * R, depth: y2 };
      };

      const origin = project(0, 0, 0);
      const tip = project(v.x, v.y, v.z);
      ctx.strokeStyle = tint;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.fillStyle = tint;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 4.5, 0, Math.PI * 2);
      ctx.fill();

      const phase = Math.atan2(v.y, v.x);
      ctx.strokeStyle = "#FF3B00";
      ctx.beginPath();
      ctx.arc(cx, cy, R + 10, phase - 0.35, phase + 0.35);
      ctx.stroke();

      raf = window.requestAnimationFrame(draw);
    };

    raf = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(raf);
  }, [tint]);

  return (
    <div className="border border-white/10 bg-black/30 p-3">
      <div className="mb-2 flex items-center justify-between font-mono text-[10px] tracking-[0.18em] text-muted">
        <span>{label} BLOCH</span>
        <span>
          x {vector.x.toFixed(2)} · y {vector.y.toFixed(2)} · z {vector.z.toFixed(2)}
        </span>
      </div>
      <canvas ref={canvasRef} className="aspect-square w-full" />
    </div>
  );
}

