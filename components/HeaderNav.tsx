import { LogosBrandMark } from "./LogosBrandMark";

const LINKS = [
  { href: "#chsh", label: "CHSH" },
  { href: "#bloch", label: "BLOCH" },
  { href: "#chip", label: "KINGSTON" },
  { href: "#receipts", label: "RECEIPTS" },
];

export function HeaderNav() {
  return (
    <header className="sticky top-0 z-30 border-b border-cyan/15 bg-[#08090C]/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 md:px-6">
        <a href="#hero" className="flex min-w-0 items-center" aria-label="LOGOS Quantum Labs home">
          <LogosBrandMark size={34} />
        </a>
        <nav className="hidden items-center gap-5 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-mono text-[11px] tracking-[0.22em] text-muted transition hover:text-cyan"
            >
              {link.label}
            </a>
          ))}
        </nav>
        <a
          href="https://cinderandcrown.si"
          className="shrink-0 text-right font-mono text-[9px] leading-4 tracking-[0.08em] text-gold hover:text-white sm:text-[10px] sm:tracking-[0.12em]"
          target="_blank"
          rel="noreferrer"
        >
          <span className="block sm:hidden">a division of</span>
          <span className="block sm:hidden">Cinder &amp; Crown LLC</span>
          <span className="hidden whitespace-nowrap sm:inline">a division of Cinder &amp; Crown LLC</span>
        </a>
      </div>
    </header>
  );
}
