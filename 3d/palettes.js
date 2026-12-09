// Mythri Enclave 3D · palettes. resolvePalette(id, mode) -> palette object (shape per BRIEF-3D.md §4).
// Status hues stay green / amber / red in every palette; they are applied as washes + inlays, never candy tiles.

export const PALETTES = [
  { id: 'daylight', name: 'Realistic Daylight', swatch: ['#9E6A4E', '#7FA6CF'] },
  { id: 'gallery', name: 'Warm White Gallery', swatch: ['#F3F0EA', '#3B1E4E'] },
  { id: 'royal', name: 'Royal Blueprint', swatch: ['#2A1438', '#C9A04A'] },
];

const BASE = {
  gallery: {
    name: 'Warm White Gallery',
    bg: '#ECE9E3', fog: { color: '#EAE7E1', near: 380, far: 2600 }, sky: { top: '#B7C6D3', horizon: '#EFEBE4' },
    light: { sunColor: '#FFEFD6', sunIntensity: 3.8, hemiSky: '#DCE4EC', hemiGround: '#BDB3A2', hemiIntensity: 0.55, exposure: 1.0, env: 0.4 },
    ground: '#E2DDD3', groundFar: '#D8D2C6', road: '#D3CFC7', roadJoint: '#A49F96', kerb: '#EEEBE4', wall: '#F2EFE8', coping: '#D9D3C7',
    arch: '#EFEBE3', archAccent: '#3B1E4E', metal: '#B48C4E', stone: '#C9C1B2',
    plot: {
      base: '#F4F1EA', available: '#4E8A57', hold: '#C98E26', sold: '#A54A3E',
      availableWash: '#EDF0E4', holdWash: '#F3EBDA', soldWash: '#DDD5CF', soldHatch: '#C7B5AD',
      dim: '#E3DFD8', selected: '#B8913F', text: '#2A2230', plate: '#FBFAF6', groove: '#BDB5A7', inlay: 0.34,
    },
    foliage: ['#F1EEE8', '#E9E5DD', '#E1DCD2'], trunk: '#CFC8BC', edges: { color: '#3A3340', opacity: 0.2 },
    lamp: { head: '#F1EEE7', pool: '#FFD9A0', poolOpacity: 0 },
    env: { building: ['#F2EFE9', '#E9E5DD', '#DFDAD1'], roof: '#F7F5F0', flyover: '#E2DED6', rail: '#9C968C', ballast: '#CFC9BE', majorRoad: '#CAC5BC', minorRoad: '#D5D0C7', water: '#C6D1D4', landmark: '#3B1E4E' },
    ui: { bg: '#F7F5F0', fg: '#1F1A24', accent: '#3B1E4E', gold: '#9C7A34', muted: '#6E6670', line: 'rgba(31,26,36,.16)' },
  },
  royal: {
    name: 'Royal Blueprint',
    bg: '#1F0E2A', fog: { color: '#2A1438', near: 520, far: 2600 }, sky: { top: '#170A21', horizon: '#3B1E4E' },
    light: { sunColor: '#FFF1DC', sunIntensity: 3.0, hemiSky: '#D9CBE6', hemiGround: '#3B1E4E', hemiIntensity: 0.85, exposure: 1.0, env: 0.45 },
    ground: '#2A1438', groundFar: '#25112F', road: '#E7DCC7', roadJoint: '#C4B497', kerb: '#F4ECDD', wall: '#F4ECDD', coping: '#C9A04A',
    arch: '#F4ECDD', archAccent: '#3B1E4E', metal: '#C9A04A', stone: '#DCCDB2',
    plot: {
      base: '#F6EFE2', available: '#3F7A4A', hold: '#C48A22', sold: '#9A3B31',
      availableWash: '#EAEBD8', holdWash: '#F2E6CC', soldWash: '#DCCDBE', soldHatch: '#C9AE98',
      dim: '#DDD2BF', selected: '#C9A04A', text: '#3B1E4E', plate: '#FFF9EE', groove: '#D3C3A5', inlay: 0.34,
    },
    foliage: ['#EADFC8', '#DED0B3', '#F0E7D4'], trunk: '#C9A04A', edges: { color: '#9C7A34', opacity: 0.32 },
    lamp: { head: '#F4ECDD', pool: '#FFD38A', poolOpacity: 0 },
    env: { building: ['#3B1E4E', '#432458', '#351A46'], roof: '#4A2A60', flyover: '#4A2A60', rail: '#C9A04A', ballast: '#3A2148', majorRoad: '#341A44', minorRoad: '#301840', water: '#231233', landmark: '#C9A04A' },
    ui: { bg: '#1E0D29', fg: '#F4ECDD', accent: '#C9A04A', gold: '#C9A04A', muted: '#B9A9C4', line: 'rgba(201,160,74,.30)' },
  },
  daylight: {
    name: 'Realistic Daylight',
    bg: '#CFDAE3', fog: { color: '#D6DEE4', near: 380, far: 2400 }, sky: { top: '#6F97C4', horizon: '#DCE5EC' },
    light: { sunColor: '#FFEBD0', sunIntensity: 3.4, hemiSky: '#BFD3E6', hemiGround: '#8C6B52', hemiIntensity: 0.8, exposure: 1.0, env: 0.6 },
    ground: '#A08C6C', groundFar: '#958568', road: '#BDB9B1', roadJoint: '#827E76', kerb: '#DAD7D0', wall: '#E8E1D4', coping: '#BBB3A4',
    arch: '#E6DCCA', archAccent: '#4A2638', metal: '#B08848', stone: '#BFB4A2',
    plot: {
      base: '#A9664A', available: '#3F8A3C', hold: '#D29A26', sold: '#9C3A2E',
      availableWash: '#A86A4B', holdWash: '#A9694A', soldWash: '#8E7568', soldHatch: '#7D6457',
      dim: '#97857A', selected: '#E9C46A', text: '#2A211C', plate: '#EFE9DD', groove: '#C1B8A8', inlay: 0.5,
    },
    foliage: ['#5C7A3C', '#6C8745', '#506D36'], trunk: '#5A4634', edges: { color: '#2E2620', opacity: 0.16 },
    lamp: { head: '#E9E6DF', pool: '#FFC982', poolOpacity: 0 },
    env: { building: ['#D9D2C4', '#CFC6B5', '#E2DCCF'], roof: '#BDB4A4', flyover: '#C4C0B8', rail: '#6B655D', ballast: '#A39C90', majorRoad: '#5E5C58', minorRoad: '#8C8780', water: '#6F8E99', landmark: '#4A2638' },
    ui: { bg: '#F6F3EE', fg: '#1F1A24', accent: '#3B1E4E', gold: '#9C7A34', muted: '#6B6560', line: 'rgba(31,26,36,.16)' },
  },
};

const EVENING = {
  gallery: { sky: { top: '#3E4A63', horizon: '#E9BE96' }, fog: { color: '#B9A698', near: 380, far: 2500 }, bg: '#2F3548',
    light: { sunColor: '#FFB070', sunIntensity: 1.9, hemiSky: '#8C9AB8', hemiGround: '#6B5548', hemiIntensity: 0.8, exposure: 1.1, env: 0.4 } },
  royal: { sky: { top: '#0F0717', horizon: '#6A3352' }, fog: { color: '#2A1438', near: 480, far: 2400 }, bg: '#12081A',
    light: { sunColor: '#FFAE6A', sunIntensity: 1.8, hemiSky: '#7A6A96', hemiGround: '#2A1438', hemiIntensity: 0.8, exposure: 1.08, env: 0.35 } },
  daylight: { sky: { top: '#33456B', horizon: '#EDB27E' }, fog: { color: '#A99A93', near: 360, far: 2300 }, bg: '#2B3550',
    light: { sunColor: '#FFA864', sunIntensity: 2.0, hemiSky: '#8494B5', hemiGround: '#5C4434', hemiIntensity: 0.85, exposure: 1.15, env: 0.4 } },
};

export function resolvePalette(id, mode = 'day') {
  const key = BASE[id] ? id : 'gallery';
  const p = structuredClone(BASE[key]);
  p.id = key; p.mode = mode === 'evening' ? 'evening' : 'day';
  if (p.mode === 'evening') {
    const e = EVENING[key];
    p.sky = { ...e.sky }; p.fog = { ...e.fog }; p.bg = e.bg; p.light = { ...p.light, ...e.light };
    p.lamp = { ...p.lamp, poolOpacity: 0.2, head: '#FFE3B0' };
  }
  return p;
}
