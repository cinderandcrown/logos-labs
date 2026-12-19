import type { ReactNode } from "react";

type HudCardProps = {
  children: ReactNode;
  className?: string;
  id?: string;
};

export function HudCard({ children, className = "", id }: HudCardProps) {
  return (
    <section id={id} className={`hud-card hud-reticle scroll-mt-24 rounded-sm p-5 md:p-6 ${className}`}>
      {children}
    </section>
  );
}
