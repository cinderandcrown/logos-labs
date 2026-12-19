type LogosBrandMarkProps = {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  variant?: "dark" | "light";
};

export function LogosBrandMark({
  size = 42,
  className = "",
  showWordmark = true,
  variant = "dark",
}: LogosBrandMarkProps) {
  const ink = variant === "light" ? "#08090C" : "#FFFFFF";
  const word = variant === "light" ? "text-[#08090C]" : "text-[#F4F6F9]";
  const sub = variant === "light" ? "text-[#0047FF]" : "text-[#00E5FF]";

  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path d="M28 10H92L110 28V92L92 110H28L10 92V28L28 10Z" stroke={ink} strokeWidth="8" />
        <path d="M30 30H46V74H90V90H30V30Z" fill={ink} />
        <path d="M56 64L72 30H88L72 64H56Z" fill="#0047FF" />
        <rect x="78" y="50" width="12" height="14" fill="#FF3B00" />
      </svg>
      {showWordmark ? (
        <span className="leading-none">
          <span className={`font-display block text-sm tracking-[0.18em] md:text-base ${word}`}>
            LOGOS<span className="text-[#FF3B00]">.</span>
          </span>
          <span className={`mt-1 block whitespace-nowrap font-mono text-[9px] tracking-[0.16em] md:text-[10px] md:tracking-[0.22em] ${sub}`}>
            LABS // GARAGE-156
          </span>
        </span>
      ) : null}
    </span>
  );
}
