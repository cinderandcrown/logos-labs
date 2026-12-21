import { ALNILAM_COORDINATES } from "@/lib/orionBelt";
import { LogosBrandMark } from "./LogosBrandMark";
import { OrionsBeltMark } from "./OrionsBeltMark";

const TICKER =
  "IBM_KINGSTON 156Q HERON r2  //  S = 2.7937 ± 0.0218  //  36.4σ BELL VIOLATION  //  $0 OPEN RESEARCH  //  Q91 ↔ Q98  //  TREX + XY4  //  JOB dcjdg7cs3rfc73basd70  //  ";

const JUMPS = [
  { href: "#chsh", label: "CHSH BELL LAB" },
  { href: "#bloch", label: "GATE SANDBOX" },
  { href: "#chip", label: "156Q CHIP" },
  { href: "#receipts", label: "LAB RECEIPTS" },
];

export function HeroCommandDeck() {
  return (
    <section id="hero" className="relative isolate min-h-[100svh] overflow-hidden">
      <div className="mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-between px-4 pb-10 pt-16 md:px-6">
        <div className="overflow-hidden border-y border-cyan/20 bg-black/30 py-2">
          <div className="ticker-track font-mono text-[11px] tracking-[0.18em] text-cyan">
            <span className="px-4">{TICKER.repeat(4)}</span>
            <span className="px-4">{TICKER.repeat(4)}</span>
          </div>
        </div>

        <div className="grid items-end gap-10 py-16 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="mb-6 flex flex-wrap items-center gap-5 md:gap-7">
              <LogosBrandMark size={64} />
              <span className="hidden h-12 w-px bg-white/15 sm:block" aria-hidden="true" />
              <div className="flex items-center gap-3">
                <OrionsBeltMark
                  variant="emblem"
                  markId="hero-orion"
                  className="h-[5.4rem] w-[9.1rem] shrink-0"
                />
                <div>
                  <p className="font-mono text-[10px] tracking-[0.22em] text-gold">
                    ALNILAM · ε ORI
                  </p>
                  <p className="mt-1 font-mono text-[9px] tracking-[0.12em] text-muted md:tracking-[0.16em]">
                    {ALNILAM_COORDINATES.ra} · {ALNILAM_COORDINATES.dec}
                  </p>
                </div>
              </div>
            </div>
            <p className="font-mono text-xs tracking-[0.22em] text-gold md:tracking-[0.32em]">
              LOGOS QUANTUM LABS
            </p>
            <p className="mt-2 font-mono text-[11px] tracking-[0.12em] text-gold/90 md:text-xs md:tracking-[0.18em]">
              a division of Cinder &amp; Crown LLC
            </p>
            <h1 className="font-display mt-4 max-w-4xl text-4xl leading-[0.95] tracking-[0.08em] text-white md:text-7xl">
              QUANTUM
              <span className="block text-cyan">TELEMETRY DECK</span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-muted md:text-lg">
              Play the Bell inequality, steer a live two-qubit statevector, and inspect the
              156-qubit Heron r2 pair that closed 76% of the hardware noise gap. Every number
              on this deck is tied to a verified receipt.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {JUMPS.map((jump) => (
                <a
                  key={jump.href}
                  href={jump.href}
                  className="glow-cyan border border-cyan/50 bg-cyan/10 px-4 py-2 font-mono text-[11px] tracking-[0.2em] text-cyan transition hover:bg-cyan hover:text-void"
                >
                  {jump.label}
                </a>
              ))}
            </div>
          </div>

          <div className="hud-card hud-reticle grid gap-4 p-5">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] tracking-[0.28em] text-gold">
              <span className="inline-block h-2 w-2 rounded-full bg-gold shadow-[0_0_10px_#FF3B00]" />
              LIVE RECEIPT LOCK
            </p>
            <dl className="grid grid-cols-2 gap-4 font-mono text-sm">
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted">TUNED S</dt>
                <dd className="mt-1 text-2xl text-cyan">2.7937</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted">SIGMA</dt>
                <dd className="mt-1 text-2xl text-gold">36.4σ</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted">BASELINE</dt>
                <dd className="mt-1 text-lg text-white">2.6821 ± 0.0232</dd>
              </div>
              <div>
                <dt className="text-[10px] tracking-[0.2em] text-muted">AER 4096</dt>
                <dd className="mt-1 text-lg text-white">2.7935 ± 0.0224</dd>
              </div>
            </dl>
            <p className="text-sm leading-6 text-muted">
              Tuned IBM job <span className="text-cyan">dcjdg7cs3rfc73basd70</span> matches the
              ideal Aer sampler to three decimals. Classical bound 2.0000. Tsirelson limit 2.8284.
            </p>
          </div>
        </div>

        <p className="font-mono text-[10px] tracking-[0.24em] text-muted">
          SCROLL TO ENTER THE LABS  ·  CLIENT-SIDE QUANTUM MATH  ·  NO ACCOUNT REQUIRED
        </p>
      </div>
    </section>
  );
}
