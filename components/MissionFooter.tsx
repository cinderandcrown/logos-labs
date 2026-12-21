import { ALNILAM_COORDINATES } from "@/lib/orionBelt";
import { LogosBrandMark } from "./LogosBrandMark";
import { OrionsBeltMark } from "./OrionsBeltMark";

export function MissionFooter() {
  return (
    <footer className="mx-auto mt-16 max-w-7xl px-4 pb-16 md:px-6">
      <div className="hud-card hud-reticle p-6 md:p-8">
        <LogosBrandMark />
        <p className="mt-4 font-display text-sm tracking-[0.16em] text-white md:text-base">
          LOGOS Quantum Labs
        </p>
        <p className="mt-1 font-mono text-[11px] tracking-[0.12em] text-gold">
          a division of Cinder &amp; Crown LLC
        </p>
        <p className="mt-6 max-w-3xl text-lg leading-8 text-white">
          “In the beginning was the Word, and the Word was with God, and the Word was God.
          He was with God in the beginning. Through him all things were made; without him
          nothing was made that has been made.” — John 1:1–3
        </p>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-muted">
          ΛΟΓΟΣ is the founding creed of this lab: transparent, garage-born frontier quantum
          research. PC 2.0 means quantum computers on your desk — open receipts, open scripts,
          and hardware claims that survive inspection.
        </p>
        <div className="mt-8 border-t border-white/10 pt-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <OrionsBeltMark
              variant="plate"
              markId="footer-orion"
              className="h-auto w-full max-w-[22.5rem] shrink-0"
            />
            <div className="max-w-xl">
              <p className="font-mono text-[10px] tracking-[0.22em] text-gold">
                ORION&apos;S BELT · ALNILAM
              </p>
              <p className="mt-2 font-mono text-[11px] tracking-[0.12em] text-cyan">
                {ALNILAM_COORDINATES.label}
              </p>
              <p className="mt-4 text-sm leading-7 text-white">
                “Can you bind the chains of the Pleiades? Can you loosen Orion&apos;s belt?” —
                Job 38:31
              </p>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-4 font-mono text-xs tracking-[0.16em]">
          <a href="https://cinderandcrown.si" className="text-gold hover:text-white" target="_blank" rel="noreferrer">
            https://cinderandcrown.si
          </a>
          <a
            href="https://github.com/cinderandcrown/logos-labs"
            className="text-cyan hover:text-white"
            target="_blank"
            rel="noreferrer"
          >
            github.com/cinderandcrown/logos-labs
          </a>
        </div>
        <p className="mt-6 font-mono text-[10px] tracking-[0.16em] text-muted">
          LOGOS Quantum Labs  ·  a division of Cinder &amp; Crown LLC  ·  MIT LICENSE
        </p>
      </div>
    </footer>
  );
}
