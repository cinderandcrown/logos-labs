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
        <a href="#hero" className="flex min-w-0 items-center" aria-label="LOGOS Labs home">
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
          className="shrink-0 whitespace-nowrap font-mono text-[10px] tracking-[0.18em] text-gold hover:text-white"
          target="_blank"
          rel="noreferrer"
        >
          CINDER & CROWN LLC
        </a>
      </div>
    </header>
  );
}
