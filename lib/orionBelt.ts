/** J2000 equatorial coordinates for Orion's Belt, sky-chart projection. */

export type BeltStarId = "mintaka" | "alnilam" | "alnitak";

export type BeltStar = {
  id: BeltStarId;
  name: string;
  bayer: string;
  /** Right ascension in decimal hours. */
  raHours: number;
  /** Declination in decimal degrees. */
  decDeg: number;
  mag: number;
};

export type ProjectedStar = BeltStar & {
  /** Degrees east of Alnilam, scaled by cos(Dec). */
  eastDeg: number;
  /** Degrees north of Alnilam. */
  northDeg: number;
};

function hmsToHours(hours: number, minutes: number, seconds: number): number {
  return hours + minutes / 60 + seconds / 3600;
}

function dmsToDeg(
  sign: 1 | -1,
  degrees: number,
  minutes: number,
  seconds: number,
): number {
  return sign * (degrees + minutes / 60 + seconds / 3600);
}

export const ALNILAM_COORDINATES = {
  ra: "05h 36m 12.8s",
  dec: "−01° 12′ 07″",
  label: "ε Ori · 05h 36m 12.8s · −01° 12′ 07″",
} as const;

export const ORION_BELT_STARS: readonly BeltStar[] = [
  {
    id: "mintaka",
    name: "Mintaka",
    bayer: "δ Ori",
    raHours: hmsToHours(5, 32, 0.40009),
    decDeg: dmsToDeg(-1, 0, 17, 56.7424),
    mag: 2.23,
  },
  {
    id: "alnilam",
    name: "Alnilam",
    bayer: "ε Ori",
    raHours: hmsToHours(5, 36, 12.81335),
    decDeg: dmsToDeg(-1, 1, 12, 6.9089),
    mag: 1.69,
  },
  {
    id: "alnitak",
    name: "Alnitak",
    bayer: "ζ Ori",
    raHours: hmsToHours(5, 40, 45.52666),
    decDeg: dmsToDeg(-1, 1, 56, 34.2649),
    mag: 1.77,
  },
];

function alnilamStar(): BeltStar {
  const star = ORION_BELT_STARS.find((entry) => entry.id === "alnilam");
  if (!star) {
    throw new Error("Alnilam is missing from Orion's Belt.");
  }
  return star;
}

export function projectBeltStars(): ProjectedStar[] {
  const alnilam = alnilamStar();
  const cosDec = Math.cos((alnilam.decDeg * Math.PI) / 180);
  return ORION_BELT_STARS.map((star) => ({
    ...star,
    eastDeg: (star.raHours - alnilam.raHours) * 15 * cosDec,
    northDeg: star.decDeg - alnilam.decDeg,
  }));
}