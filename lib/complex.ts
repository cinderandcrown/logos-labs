export type Complex = {
  re: number;
  im: number;
};

export const C0: Complex = { re: 0, im: 0 };
export const C1: Complex = { re: 1, im: 0 };
export const CI: Complex = { re: 0, im: 1 };

export function c(re: number, im = 0): Complex {
  return { re, im };
}

export function add(a: Complex, b: Complex): Complex {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function sub(a: Complex, b: Complex): Complex {
  return { re: a.re - b.re, im: a.im - b.im };
}

export function mul(a: Complex, b: Complex): Complex {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

export function scale(a: Complex, s: number): Complex {
  return { re: a.re * s, im: a.im * s };
}

export function conj(a: Complex): Complex {
  return { re: a.re, im: -a.im };
}

export function abs2(a: Complex): number {
  return a.re * a.re + a.im * a.im;
}

export function abs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

export function arg(a: Complex): number {
  return Math.atan2(a.im, a.re);
}

export function expI(theta: number): Complex {
  return { re: Math.cos(theta), im: Math.sin(theta) };
}

export function formatComplex(z: Complex, digits = 3): string {
  const re = z.re.toFixed(digits);
  const imAbs = Math.abs(z.im).toFixed(digits);
  const sign = z.im < 0 ? "−" : "+";
  return `${re} ${sign} ${imAbs}i`;
}
