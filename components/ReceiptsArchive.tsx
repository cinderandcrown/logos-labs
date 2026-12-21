"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { HudCard } from "./HudCard";
import { OrionsBeltMark } from "./OrionsBeltMark";

const RECEIPTS = [
  {
    id: "exp01-local",
    title: "Exp 01 · Local CHSH",
    src: "/receipts/exp01_chsh_bell.png",
    caption: "Qiskit Aer density-matrix theory plus shot simulation for configs A–D.",
  },
  {
    id: "exp01-hw",
    title: "Exp 01 · IBM vs simulator",
    src: "/receipts/exp01_ibm_hardware_vs_sim.png",
    caption: "Baseline ibm_kingston job dcjd3vu3bgfs73dotnd0, S = 2.6821 ± 0.0232.",
  },
  {
    id: "exp01-tuned",
    title: "Exp 01 · Tuned comparison",
    src: "/receipts/exp01_ibm_tuned_comparison.png",
    caption: "Tuned job dcjdg7cs3rfc73basd70, S = 2.7937 ± 0.0218.",
  },
  {
    id: "exp02",
    title: "Exp 02 · Prime / Fibonacci",
    src: "/receipts/exp02_prime_fibonacci.png",
    caption: "8-qubit interference and entanglement versus 200 random baselines.",
  },
  {
    id: "exp02-circuit",
    title: "Exp 02 · Circuit",
    src: "/receipts/exp02_prime_fib_circuit.png",
    caption: "Prime-phase circuit used for the local Aer/QuTiP study.",
  },
  {
    id: "exp03b",
    title: "Exp 03b · XY4 vs Fibonacci on hardware",
    src: "/receipts/exp03b_ibm_dd_hardware.png",
    caption:
      "ibm_kingston job dcjfoqe3bgfs73dp121g, Qubit 91: periodic XY4 held coherence to 129.4 ± 4.6 µs (4 pulses) and 134.7 ± 4.8 µs (12 pulses), beating Fibonacci-4 (101.7 ± 3.7 µs) and Fibonacci-12 (120.4 ± 4.3 µs). No pulses: 33.5 ± 1.4 µs.",
  },
] as const;

const BIBTEX = `@misc{will2026logoslabs,
  author       = {Nicholas Will},
  title        = {LOGOS Quantum Labs: Open Quantum Receipts from ibm\\_kingston},
  year         = {2026},
  publisher    = {LOGOS Quantum Labs, a division of Cinder \\& Crown LLC},
  howpublished = {\\url{https://github.com/cinderandcrown/logos-labs}},
  note         = {IBM Quantum jobs dcjd3vu3bgfs73dotnd0, dcjdg7cs3rfc73basd70, and dcjfoqe3bgfs73dp121g}
}`;

export function ReceiptsArchive() {
  const [active, setActive] = useState<(typeof RECEIPTS)[number]["id"]>("exp01-tuned");
  const [lightbox, setLightbox] = useState(false);
  const [copied, setCopied] = useState(false);
  const current = useMemo(
    () => RECEIPTS.find((receipt) => receipt.id === active) ?? RECEIPTS[0],
    [active],
  );

  const copyCitation = async () => {
    await navigator.clipboard.writeText(BIBTEX);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <HudCard id="receipts" className="mx-auto max-w-7xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-violet">ARCHIVE</p>
          <h2 className="font-display mt-2 text-2xl tracking-[0.12em] text-white md:text-3xl">
            VERIFIED LAB RECEIPTS
          </h2>
        </div>
        <OrionsBeltMark
          variant="emblem"
          markId="archive-orion"
          className="h-14 w-[5.9rem] shrink-0"
        />
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        {RECEIPTS.map((receipt) => (
          <button
            key={receipt.id}
            type="button"
            onClick={() => setActive(receipt.id)}
            className={`border px-3 py-2 font-mono text-[10px] tracking-[0.14em] ${
              active === receipt.id ? "border-cyan text-cyan" : "border-white/15 text-muted"
            }`}
          >
            {receipt.title}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => setLightbox(true)}
        className="block w-full overflow-hidden border border-white/10 bg-black/40"
      >
        <Image
          src={current.src}
          alt={current.title}
          width={1600}
          height={900}
          className="h-auto w-full"
        />
      </button>
      <p className="mt-3 text-sm text-muted">{current.caption} Click the chart to open the lightbox.</p>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <article className="border border-white/10 p-4">
          <h3 className="font-display text-sm tracking-[0.16em] text-cyan">EXPERIMENT 01</h3>
          <p className="mt-3 text-sm leading-6 text-muted">
            Local Aer, 10,000 shots: A 2.0120 (theory 2.0000), B 1.4576 (1.4142), C 2.2750
            (2.2360), D 2.8356 (2.8284). Aer 4,096 shots: 2.7935 ± 0.0224. IBM baseline
            2.6821 ± 0.0232. IBM tuned 2.7937 ± 0.0218.
          </p>
        </article>
        <article className="border border-white/10 p-4">
          <h3 className="font-display text-sm tracking-[0.16em] text-gold">EXPERIMENT 02</h3>
          <p className="mt-3 text-sm leading-6 text-muted">
            Honest science: primes 1.417 bits, prime+fib 1.535 bits, and prime XOR fib 1.219 bits
            sat near the random mean of 1.131 bits. Pure Fibonacci collapsed to 0.030 bits because
            Fibonacci ratios approach integers, which is arithmetic, not new physics.
          </p>
        </article>
        <article className="border border-white/10 p-4">
          <h3 className="font-display text-sm tracking-[0.16em] text-violet">EXPERIMENT 03</h3>
          <p className="mt-3 text-sm leading-6 text-muted">
            Local QuTiP study of XY4 versus Fibonacci-timed dynamical decoupling on a Q91-like
            T1/T2 model. Script: <span className="font-mono text-cyan">experiments/exp03_dd_xy4_vs_fibonacci.py</span>.
            $0, no IBM runtime.
          </p>
        </article>
      </div>

      <div className="mt-6 border border-white/10 bg-black/30 p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="font-mono text-[10px] tracking-[0.22em] text-muted">BIBTEX / ZENODO CITATION</p>
          <button
            type="button"
            onClick={copyCitation}
            className="border border-cyan/40 px-3 py-1 font-mono text-[10px] tracking-[0.16em] text-cyan"
          >
            {copied ? "COPIED" : "COPY"}
          </button>
        </div>
        <pre className="overflow-x-auto font-mono text-[11px] leading-5 text-cyan">{BIBTEX}</pre>
      </div>

      {lightbox ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightbox(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-6xl overflow-auto" onClick={(event) => event.stopPropagation()}>
            <Image src={current.src} alt={current.title} width={1800} height={1100} className="h-auto w-full" />
            <button
              type="button"
              className="mt-3 border border-cyan/40 px-3 py-2 font-mono text-xs text-cyan"
              onClick={() => setLightbox(false)}
            >
              CLOSE
            </button>
          </div>
        </div>
      ) : null}
    </HudCard>
  );
}
