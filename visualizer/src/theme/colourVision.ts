/**
 * Colour-blindness simulation used only by tests, to prove the palette holds.
 * Matrices: Machado, Oliveira and Fernandes (2009), severity 1.0, applied in
 * linear RGB.
 */
export type VisionKind = 'normal' | 'protan' | 'deutan' | 'tritan';
export type Lab = readonly [number, number, number];
type Rgb = readonly [number, number, number];
type Matrix = readonly [Rgb, Rgb, Rgb];

const MATRICES: Record<Exclude<VisionKind, 'normal'>, Matrix> = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

function hexToLinear(hex: string): Rgb {
  const n = parseInt(hex.replace('#', ''), 16);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [toLinear((n >> 16) & 255), toLinear((n >> 8) & 255), toLinear(n & 255)];
}

function apply(m: Matrix, [r, g, b]: Rgb): Rgb {
  const clamp = (v: number) => Math.min(1, Math.max(0, v));
  return [
    clamp(m[0][0] * r + m[0][1] * g + m[0][2] * b),
    clamp(m[1][0] * r + m[1][1] * g + m[1][2] * b),
    clamp(m[2][0] * r + m[2][1] * g + m[2][2] * b),
  ];
}

function linearToLab([r, g, b]: Rgb): Lab {
  // Linear sRGB -> XYZ (D65) -> CIE L*a*b*.
  const x = (0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047;
  const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
  const z = (0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** How a colour appears, as CIE Lab, to someone with the given vision. */
export function simulate(hex: string, kind: VisionKind): Lab {
  const linear = hexToLinear(hex);
  return linearToLab(kind === 'normal' ? linear : apply(MATRICES[kind], linear));
}

/** Perceptual distance between two colours (CIE76). About 2 is just noticeable. */
export function deltaE(a: Lab, b: Lab): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/** WCAG contrast ratio between two colours, from 1 (same) to 21. */
export function contrastRatio(hexA: string, hexB: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = hexToLinear(hex);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [hi, lo] = [lum(hexA), lum(hexB)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}
