"use client";

import { useMemo, useState } from "react";
import { HudCard } from "./HudCard";
import {
  CLASSICAL_BOUND,
  PRESETS,
  TSIRELSON_BOUND,
  evaluateChsh,
  type ChshSettings,
} from "@/lib/chsh";

const KET_LABELS = ["|00⟩", "|01⟩", "|10⟩", "|11⟩"];

type HardwareLock = {
  s: number;
  err: number;
  jobId: string;
  label: string;
} | null;

export function ChshLab() {
  const [settings, setSettings] = useState<ChshSettings>(PRESETS.kingstonTuned.settings);
  const [hardware, setHardware] = useState<HardwareLock>({
    s: PRESETS.kingstonTuned.hardwareS,
    err: PRESETS.kingstonTuned.hardwareErr,
    jobId: PRESETS.kingstonTuned.jobId,
    label: PRESETS.kingstonTuned.label,
  });
  const [shotNonce, setShotNonce] = useState(0);

  const result = useMemo(
    () => evaluateChsh(settings, 4096, 20261219 + shotNonce),
    [settings, shotNonce],
  );

  const applyPreset = (key: keyof typeof PRESETS) => {
    const preset = PRESETS[key];
    setSettings({
      coherence: preset.settings.coherence,
      angleDeg: preset.settings.angleDeg,
      dephasing: preset.settings.dephasing,
      mitigation: { ...preset.settings.mitigation },
    });
    if ("hardwareS" in preset) {
      setHardware({
        s: preset.hardwareS,
        err: preset.hardwareErr,
        jobId: preset.jobId,
        label: preset.label,
      });
    } else {
      setHardware(null);
    }
    setShotNonce((value) => value + 1);
  };

  return (
    <HudCard id="chsh" className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-violet">LAB 01</p>
          <h2 className="font-display mt-2 text-2xl tracking-[0.12em] text-white md:text-3xl">
            CHSH BELL INEQUALITY
          </h2>
        </div>
        <p className="max-w-xl text-sm leading-6 text-muted">
          Real density-matrix CHSH math. Coherence mixes a classically correlated pair with
          |Φ+⟩. S = E(a,b) − E(a,b′) + E(a′,b) + E(a′,b′). Classical ceiling 2.0000. Quantum
          ceiling 2.8284.
        </p>
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ["classical", PRESETS.classical.label],
            ["partial", PRESETS.partial.label],
            ["kingstonBaseline", PRESETS.kingstonBaseline.label],
            ["kingstonTuned", PRESETS.kingstonTuned.label],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => applyPreset(key)}
            className="border border-cyan/30 bg-black/30 px-3 py-2 font-mono text-[10px] tracking-[0.16em] text-cyan hover:border-gold hover:text-gold"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          <Slider
            label="Coherence"
            value={settings.coherence}
            display={`${Math.round(settings.coherence * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            onChange={(coherence) => {
              setHardware(null);
              setSettings((prev) => ({ ...prev, coherence }));
            }}
          />
          <Slider
            label="Measurement Angle"
            value={settings.angleDeg}
            display={`${settings.angleDeg.toFixed(0)}°`}
            min={0}
            max={90}
            step={1}
            onChange={(angleDeg) => {
              setHardware(null);
              setSettings((prev) => ({ ...prev, angleDeg }));
            }}
          />
          <Slider
            label="Dephasing Noise"
            value={settings.dephasing}
            display={`${Math.round(settings.dephasing * 100)}%`}
            min={0}
            max={1}
            step={0.01}
            onChange={(dephasing) => {
              setHardware(null);
              setSettings((prev) => ({ ...prev, dephasing }));
            }}
          />

          <div className="flex flex-wrap gap-2">
            <Toggle
              label="Raw"
              active={!settings.mitigation.trex && !settings.mitigation.xy4}
              onClick={() => {
                setHardware(null);
                setSettings((prev) => ({ ...prev, mitigation: { trex: false, xy4: false } }));
              }}
            />
            <Toggle
              label="TREX Readout Mitigation"
              active={settings.mitigation.trex}
              onClick={() => {
                setHardware(null);
                setSettings((prev) => ({
                  ...prev,
                  mitigation: { ...prev.mitigation, trex: !prev.mitigation.trex },
                }));
              }}
            />
            <Toggle
              label="XY4 Dynamical Decoupling"
              active={settings.mitigation.xy4}
              onClick={() => {
                setHardware(null);
                setSettings((prev) => ({
                  ...prev,
                  mitigation: { ...prev.mitigation, xy4: !prev.mitigation.xy4 },
                }));
              }}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Metric label="Interactive S" value={result.sAnalytic.toFixed(4)} accent="cyan" />
          <Metric
            label="Shot S · 4096"
            value={`${result.sShots.toFixed(4)} ± ${result.stderr.toFixed(4)}`}
            accent="gold"
          />
          <Metric
            label="Sigma over 2.0000"
            value={`${result.sigma.toFixed(1)}σ`}
            accent="violet"
          />
          <Metric
            label="Tsirelson proximity"
            value={`${(result.tsirelsonProximity * 100).toFixed(1)}% of 2.8284`}
            accent="cyan"
          />

          {hardware ? (
            <div className="sm:col-span-2 border border-gold/40 bg-gold/5 p-4">
              <p className="font-mono text-[10px] tracking-[0.22em] text-gold">VERIFIED HARDWARE RECEIPT</p>
              <p className="mt-2 font-display text-2xl text-white">
                S = {hardware.s.toFixed(4)} ± {hardware.err.toFixed(4)}
              </p>
              <p className="mt-1 font-mono text-xs text-muted">
                {hardware.label} · Job {hardware.jobId}
              </p>
            </div>
          ) : null}

          <div className="sm:col-span-2">
            <p className="mb-3 font-mono text-[10px] tracking-[0.22em] text-muted">
              COMPUTATIONAL OUTCOME PROBABILITIES
            </p>
            <div className="space-y-2">
              {result.probabilities.map((prob, index) => (
                <div key={KET_LABELS[index]} className="grid grid-cols-[52px_1fr_58px] items-center gap-3">
                  <span className="font-mono text-xs text-cyan">{KET_LABELS[index]}</span>
                  <div className="h-2 bg-white/5">
                    <div
                      className="prob-bar h-2 bg-gradient-to-r from-cyan to-violet"
                      style={{ width: `${prob * 100}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-white">{(prob * 100).toFixed(1)}%</span>
                </div>
              ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted">
              E = [{result.correlators.map((value) => value.toFixed(3)).join(", ")}] · bounds{" "}
              {CLASSICAL_BOUND.toFixed(4)} / {TSIRELSON_BOUND.toFixed(4)}
            </p>
          </div>
        </div>
      </div>
    </HudCard>
  );
}

function Slider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between font-mono text-[11px] tracking-[0.18em] text-muted">
        {label}
        <span className="text-cyan">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function Toggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border px-3 py-2 font-mono text-[10px] tracking-[0.14em] ${
        active ? "border-gold bg-gold/15 text-gold" : "border-white/15 text-muted hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}

function Metric({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: "cyan" | "gold" | "violet";
}) {
  const color = accent === "gold" ? "text-gold" : accent === "violet" ? "text-violet" : "text-cyan";
  return (
    <div className="border border-white/10 bg-black/25 p-4">
      <p className="font-mono text-[10px] tracking-[0.2em] text-muted">{label}</p>
      <p className={`mt-2 font-display text-xl ${color}`}>{value}</p>
    </div>
  );
}
