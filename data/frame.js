// Shared world frame for the Mythri 3D build.
// World: metres, +X = east, +Y = up, -Z = north (three.js convention), origin = centroid of mythri.json `boundary`.
// Raw mythri.json pixels: x right, y down.
//
// Satellite fit (9 Dec 2026, tools/fit/*.mjs, overlays data/sat/fit-*.png):
//  - The traced plan was fitted to the built CC road grid on north-up Apple satellite screenshots (z18 + z19) by maximising
//    road-vs-block contrast over rotation, mirror, scale and offset. Best: rotation 87.5 deg (z18) / 87.2 deg (z19), NOT mirrored
//    (best mirrored score 6 vs 19 unmirrored; rotations near 0/180/270 deg all lose). Spine = 108.6 deg true, cross roads 15-18 deg,
//    north wall 108.7, south wall 97, west wall 21.6, road-side edge 56 deg vs OSM Kalamalla-Proddatur road 58 deg.
//  - The old office-sheet arrow value (121.1 deg) was about 34 deg off.
//  - Scale: satellite m/px checked against the screenshot lon span and an independent fit of OSM road centrelines
//    (z18 0.979 / z19 0.489 m/px). Plan then measures 0.218 (z18) / 0.216 (z19) m/px, so 0.217 is used; plots come out
//    31.3 x 44.9 ft and road gaps ~30 ft, as on the sale sheet. The old cents-derived scale (0.2567 m/px) was ~18% too big.
//  - Boundary centroid sits at 14.73175 N, 78.52325 E (z18 and z19 agree within 1 m; absolute imagery accuracy ~5 m).
//    The owner's pin (14.73158, 78.52401) falls 82 m E / 19 m S of it, at the east end by the road.
// True north is NORTH_IMG_DEG clockwise from raw image-up (raw image-right is roughly north, raw image-down roughly east).
export const M_PER_PX = 0.217;
export const NORTH_IMG_DEG = 87.3;
export const SITE_LAT = 14.73175, SITE_LON = 78.52325;          // boundary centroid (world origin)
export const MAIN_ROAD_EDGE = [[303, 1585], [30, 1180]];       // raw px edge facing the RTPP-Proddatur (Kalamalla-Proddatur) road; plots 1-6A
export function makeFrame(boundary) {
  let cx = 0, cy = 0; boundary.forEach(([x, y]) => { cx += x; cy += y; }); cx /= boundary.length; cy /= boundary.length;
  const t = -NORTH_IMG_DEG * Math.PI / 180;
  // px -> world {x: east, z: -north}
  function toWorld([px, py]) {
    const dx = (px - cx) * M_PER_PX, dy = (py - cy) * M_PER_PX;     // image right, image down (metres)
    const imgBear = Math.atan2(dx, -dy), len = Math.hypot(dx, dy);   // clockwise from image-up
    const tb = imgBear + t;                                           // true bearing clockwise from north
    return { x: Math.sin(tb) * len, z: -Math.cos(tb) * len };
  }
  return { cx, cy, toWorld };
}
