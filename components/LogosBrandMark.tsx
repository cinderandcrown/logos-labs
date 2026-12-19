type LogosBrandMarkProps = {
  size?: number;
  className?: string;
  showWordmark?: boolean;
};

export function LogosBrandMark({
  size = 42,
  className = "",
  showWordmark = true,
}: LogosBrandMarkProps) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="32" cy="32" r="29" stroke="#00f0ff" strokeOpacity="0.35" />
        <circle cx="32" cy="32" r="22" stroke="#9b5cff" strokeOpacity="0.55" strokeDasharray="3 5" />
        <path
          d="M18 40c6-16 22-16 28 0"
          stroke="#00f0ff"
          strokeWidth="1.6"
          fill="none"
        />
        <path
          d="M18 24c6 16 22 16 28 0"
          stroke="#ffd166"
          strokeWidth="1.6"
          fill="none"
        />
        <circle cx="32" cy="32" r="3.2" fill="#00f0ff" />
        <path d="M32 6v6M32 52v6M6 32h6M52 32h6" stroke="#00f0ff" strokeWidth="1.2" />
      </svg>
      {showWordmark ? (
        <span className="leading-none">
          <span className="font-display block text-[11px] tracking-[0.38em] text-cyan">
            ΛΟΓΟΣ
          </span>
          <span className="font-display mt-1 block text-sm tracking-[0.22em] text-white">
            LOGOS LABS
          </span>
        </span>
      ) : null}
    </span>
  );
}
