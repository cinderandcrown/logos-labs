import { LogosBrandMark } from "./LogosBrandMark";

export function MissionFooter() {
  return (
    <footer className="mx-auto mt-16 max-w-7xl px-4 pb-16 md:px-6">
      <div className="hud-card hud-reticle p-6 md:p-8">
        <LogosBrandMark />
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
        <p className="mt-6 font-mono text-[10px] tracking-[0.2em] text-muted">
          CINDER & CROWN LLC  ·  LOGOS. LABS // GARAGE-156  ·  MIT LICENSE
        </p>
      </div>
    </footer>
  );
}
