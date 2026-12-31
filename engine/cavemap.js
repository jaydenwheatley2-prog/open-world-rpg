// Where the caves are and which points are inside one. Each entry: x, z, floor height, direction into the hill.
export const CAVES = [[-5569.3, -1745.4, 222.05, -2.465], [-3525.7, -3194.6, 141.2, -1.887], [3266.3, -8405.3, 677.62, .054], [-954.4, -6258.9, 507.67, 2.691], [-6175.1, -5849.3, 509.21, 2.137], [-4323.6, -7178.4, 589.55, 1.41], [8838.3, -6235.6, 9.64, 1.565], [-12929.7, -885.3, 51.81, 1.768], [-12052.4, -3152.2, 16.19, -1.326], [1584.3, -4317.9, 233, -1.071], [10275.9, 2877.2, 290.98, -2.404], [6420.7, -276.4, 303.46, 3.086], [2397.8, 7075, 6.67, .376], [-2221.1, 11949, 65.77, -2.831]].map(([x, z, y, a]) => ({ x, z, y, ux: Math.sin(a), uz: Math.cos(a) }));
export const LEN = 24; const IN = 2.3;
const local = (c, x, z) => [(x - c.x) * c.ux + (z - c.z) * c.uz, -(x - c.x) * c.uz + (z - c.z) * c.ux];
export const bend = u => Math.sin(u * .16) * u * .07;
// The cave a point is inside, or null
export function inCave(x, y, z) { for (const c of CAVES) { if (Math.abs(x - c.x) > 30 || Math.abs(z - c.z) > 30 || y < c.y - 2 || y > c.y + 4.4) continue; const [u, v] = local(c, x, z); if (u > -1.5 && u < LEN - 3 && Math.abs(v - bend(u)) < IN) return c; } return null; }
