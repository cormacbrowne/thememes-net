// Wave 1: Pure JS sticker definitions, SVG data-URL serializer, and canvas New Year scene renderer.
// Kept separate from .jsx components for Vite Fast Refresh and Node unit test compatibility.

const PALETTE = {
  bg: '#07060f',
  panel: '#110d22',
  pink: '#ff2e88',
  pinkHot: '#ffd9ea',
  cyan: '#19f0ff',
  cyanHot: '#e2fdff',
  ok: '#3dff9a',
  uv: '#8a3dff',
  danger: '#ff4d5e',
  white: '#f4f1ff'
};

export const STICKER_DEFS = [
  // ---- Christmas (13) ----
  {
    id: 'snow',
    label: 'Neon Snowflake',
    theme: 'xmas',
    nodes: [
      { t: 'line', x1: 40, y1: 8, x2: 40, y2: 72, s: PALETTE.cyan, w: 3.5 },
      { t: 'line', x1: 12, y1: 24, x2: 68, y2: 56, s: PALETTE.cyan, w: 3.5 },
      { t: 'line', x1: 68, y1: 24, x2: 12, y2: 56, s: PALETTE.cyan, w: 3.5 },
      { t: 'polyline', p: '33,15 40,22 47,15', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'polyline', p: '33,65 40,58 47,65', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'polyline', p: '15,32 22,29 21,21', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'polyline', p: '59,59 58,51 65,48', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'polyline', p: '59,21 58,29 65,32', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'polyline', p: '15,48 22,51 21,59', s: PALETTE.cyanHot, w: 2.5 },
      { t: 'circle', cx: 40, cy: 40, r: 5, f: PALETTE.panel, s: PALETTE.white, w: 2.5 }
    ]
  },
  {
    id: 'tree',
    label: 'Cyber Tree',
    theme: 'xmas',
    nodes: [
      { t: 'rect', x: 35, y: 61, width: 10, height: 11, rx: 2, f: PALETTE.pink, s: PALETTE.pinkHot, w: 1.5 },
      { t: 'polygon', p: '40,14 64,40 53,40 68,61 12,61 27,40 16,40', f: PALETTE.panel, s: PALETTE.ok, w: 3.2 },
      { t: 'polygon', p: '40,6 42.5,11.5 48,12 44,16 45,21.5 40,18.5 35,21.5 36,16 32,12 37.5,11.5', f: PALETTE.cyan, s: PALETTE.cyanHot, w: 1.5 },
      { t: 'circle', cx: 33, cy: 36, r: 3.2, f: PALETTE.pink },
      { t: 'circle', cx: 47, cy: 44, r: 3.2, f: PALETTE.cyan },
      { t: 'circle', cx: 30, cy: 52, r: 3.2, f: PALETTE.uv },
      { t: 'circle', cx: 49, cy: 54, r: 3.2, f: PALETTE.pink }
    ]
  },
  {
    id: 'cracker',
    label: 'Party Cracker',
    theme: 'xmas',
    nodes: [
      { t: 'polygon', p: '10,48 22,41 28,53 16,60 18,52', f: PALETTE.pink, s: PALETTE.pinkHot, w: 2 },
      { t: 'polygon', p: '70,32 58,39 52,27 64,20 62,28', f: PALETTE.pink, s: PALETTE.pinkHot, w: 2 },
      { t: 'polygon', p: '23,40 52,25 58,37 29,52', f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'line', x1: 34, y1: 34, x2: 40, y2: 46, s: PALETTE.pink, w: 3 },
      { t: 'line', x1: 44, y1: 29, x2: 50, y2: 41, s: PALETTE.ok, w: 3 },
      { t: 'line', x1: 28, y1: 16, x2: 33, y2: 24, s: PALETTE.cyan, w: 2.5 },
      { t: 'line', x1: 42, y1: 12, x2: 42, y2: 20, s: PALETTE.pink, w: 2.5 },
      { t: 'line', x1: 48, y1: 54, x2: 53, y2: 63, s: PALETTE.cyan, w: 2.5 }
    ]
  },
  {
    id: 'bauble',
    label: 'Neon Bauble',
    theme: 'xmas',
    nodes: [
      { t: 'circle', cx: 40, cy: 13, r: 5, f: 'none', s: PALETTE.cyan, w: 2.5 },
      { t: 'rect', x: 33, y: 17, width: 14, height: 7, rx: 2, f: PALETTE.cyan, s: PALETTE.cyanHot, w: 1.5 },
      { t: 'circle', cx: 40, cy: 46, r: 24, f: PALETTE.panel, s: PALETTE.pink, w: 3.5 },
      { t: 'polyline', p: '20,42 30,36 40,42 50,36 60,42', s: PALETTE.cyan, w: 2.8 },
      { t: 'polyline', p: '20,54 30,48 40,54 50,48 60,54', s: PALETTE.ok, w: 2.8 },
      { t: 'circle', cx: 31, cy: 31, r: 3, f: PALETTE.white }
    ]
  },
  {
    id: 'holly',
    label: 'Cyber Holly',
    theme: 'xmas',
    nodes: [
      { t: 'path', d: 'M38 42 C22 36, 12 22, 16 14 C25 18, 36 22, 40 36 Z', f: PALETTE.panel, s: PALETTE.ok, w: 3 },
      { t: 'path', d: 'M42 42 C58 36, 68 22, 64 14 C55 18, 44 22, 40 36 Z', f: PALETTE.panel, s: PALETTE.ok, w: 3 },
      { t: 'path', d: 'M40 44 C30 56, 28 68, 40 72 C52 68, 50 56, 40 44 Z', f: PALETTE.panel, s: PALETTE.ok, w: 3 },
      { t: 'circle', cx: 34, cy: 43, r: 5.5, f: PALETTE.pink, s: PALETTE.pinkHot, w: 1.8 },
      { t: 'circle', cx: 46, cy: 43, r: 5.5, f: PALETTE.pink, s: PALETTE.pinkHot, w: 1.8 },
      { t: 'circle', cx: 40, cy: 36, r: 5.5, f: PALETTE.danger, s: PALETTE.pinkHot, w: 1.8 }
    ]
  },
  {
    id: 'hat',
    label: 'Santa Hat',
    theme: 'xmas',
    nodes: [
      { t: 'path', d: 'M16 54 Q26 16 56 20 Q46 34 60 54 Z', f: PALETTE.pink, s: PALETTE.pinkHot, w: 2.8 },
      { t: 'rect', x: 12, y: 50, width: 52, height: 14, rx: 7, f: PALETTE.white, s: PALETTE.cyan, w: 2.5 },
      { t: 'circle', cx: 61, cy: 23, r: 8, f: PALETTE.white, s: PALETTE.cyan, w: 2.5 }
    ]
  },
  {
    id: 'star',
    label: 'North Star',
    theme: 'xmas',
    nodes: [
      { t: 'polygon', p: '40,6 47,30 74,40 47,50 40,74 33,50 6,40 33,30', f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'polygon', p: '40,18 44,34 62,40 44,46 40,62 36,46 18,40 36,34', f: PALETTE.pink, s: PALETTE.pinkHot, w: 1.5 },
      { t: 'circle', cx: 40, cy: 40, r: 5, f: PALETTE.white }
    ]
  },
  {
    id: 'cane',
    label: 'Candy Cane',
    theme: 'xmas',
    nodes: [
      { t: 'path', d: 'M32 68 L32 30 A13 13 0 0 1 58 30 L58 34', f: 'none', s: PALETTE.white, w: 12, cap: 'round' },
      { t: 'path', d: 'M32 68 L32 30 A13 13 0 0 1 58 30 L58 34', f: 'none', s: PALETTE.pink, w: 6, dash: '7 7', cap: 'butt' },
      { t: 'circle', cx: 58, cy: 34, r: 5, f: PALETTE.cyan }
    ]
  },
  {
    id: 'pie',
    label: 'Mince Pie',
    theme: 'xmas',
    nodes: [
      { t: 'polygon', p: '14,44 66,44 58,64 22,64', f: PALETTE.panel, s: PALETTE.pink, w: 3 },
      { t: 'ellipse', cx: 40, cy: 43, rx: 27, ry: 8, f: PALETTE.uv, s: PALETTE.cyan, w: 2.8 },
      { t: 'polygon', p: '40,36 43,41 49,42 44,45 45,50 40,47 35,50 36,45 31,42 37,41', f: PALETTE.cyanHot },
      { t: 'path', d: 'M28 28 Q24 20 30 14', f: 'none', s: PALETTE.cyan, w: 2.5, cap: 'round' },
      { t: 'path', d: 'M42 26 Q38 18 44 12', f: 'none', s: PALETTE.pink, w: 2.5, cap: 'round' },
      { t: 'path', d: 'M54 29 Q50 21 56 15', f: 'none', s: PALETTE.cyan, w: 2.5, cap: 'round' }
    ]
  },
  {
    id: 'antlers',
    label: 'Neon Antlers',
    theme: 'xmas',
    nodes: [
      { t: 'path', d: 'M18 58 Q40 46 62 58', f: 'none', s: PALETTE.pink, w: 5, cap: 'round' },
      { t: 'polyline', p: '26,52 20,28 12,16', s: PALETTE.cyan, w: 4 },
      { t: 'polyline', p: '22,36 32,26 30,14', s: PALETTE.cyan, w: 3.5 },
      { t: 'polyline', p: '54,52 60,28 68,16', s: PALETTE.cyan, w: 4 },
      { t: 'polyline', p: '58,36 48,26 50,14', s: PALETTE.cyan, w: 3.5 },
      { t: 'circle', cx: 40, cy: 52, r: 6, f: PALETTE.danger, s: PALETTE.pinkHot, w: 2 }
    ]
  },
  {
    id: 'lights',
    label: 'Fairy Lights',
    theme: 'xmas',
    nodes: [
      { t: 'path', d: 'M6 26 Q40 48 74 26', f: 'none', s: PALETTE.ok, w: 3, cap: 'round' },
      { t: 'ellipse', cx: 16, cy: 38, rx: 5, ry: 8, f: PALETTE.pink, s: PALETTE.pinkHot, w: 1.5 },
      { t: 'ellipse', cx: 32, cy: 44, rx: 5, ry: 8, f: PALETTE.cyan, s: PALETTE.cyanHot, w: 1.5 },
      { t: 'ellipse', cx: 48, cy: 44, rx: 5, ry: 8, f: PALETTE.ok, s: PALETTE.white, w: 1.5 },
      { t: 'ellipse', cx: 64, cy: 38, rx: 5, ry: 8, f: PALETTE.uv, s: PALETTE.pinkHot, w: 1.5 }
    ]
  },
  {
    id: 'snowman',
    label: 'Pixel Snowman',
    theme: 'xmas',
    nodes: [
      { t: 'circle', cx: 40, cy: 55, r: 16, f: PALETTE.white, s: PALETTE.cyan, w: 2.5 },
      { t: 'circle', cx: 40, cy: 32, r: 11, f: PALETTE.white, s: PALETTE.cyan, w: 2.5 },
      { t: 'rect', x: 26, y: 18, width: 28, height: 4, rx: 2, f: PALETTE.panel, s: PALETTE.pink, w: 1.5 },
      { t: 'rect', x: 31, y: 7, width: 18, height: 12, rx: 2, f: PALETTE.panel, s: PALETTE.pink, w: 2 },
      { t: 'rect', x: 28, y: 40, width: 24, height: 5, rx: 2, f: PALETTE.pink },
      { t: 'circle', cx: 36, cy: 30, r: 2, f: PALETTE.bg },
      { t: 'circle', cx: 44, cy: 30, r: 2, f: PALETTE.bg },
      { t: 'polygon', p: '40,33 52,35 40,37', f: PALETTE.danger }
    ]
  },
  {
    id: 'gift',
    label: 'Neon Gift Box',
    theme: 'xmas',
    nodes: [
      { t: 'rect', x: 16, y: 30, width: 48, height: 38, rx: 5, f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'rect', x: 13, y: 24, width: 54, height: 11, rx: 3, f: PALETTE.uv, s: PALETTE.cyan, w: 2.5 },
      { t: 'rect', x: 36, y: 24, width: 8, height: 44, f: PALETTE.pink },
      { t: 'ellipse', cx: 32, cy: 17, rx: 9, ry: 6, f: 'none', s: PALETTE.pink, w: 3.2 },
      { t: 'ellipse', cx: 48, cy: 17, rx: 9, ry: 6, f: 'none', s: PALETTE.pink, w: 3.2 }
    ]
  },

  // ---- New Year 2027 (13) ----
  {
    id: 'ny27',
    label: '2027 Neon Sign',
    theme: 'newyear',
    nodes: [
      { t: 'rect', x: 6, y: 18, width: 68, height: 44, rx: 10, f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'rect', x: 11, y: 23, width: 58, height: 34, rx: 6, f: 'none', s: PALETTE.pink, w: 1.5 },
      { t: 'text', x: 40, y: 47, txt: '2027', f: PALETTE.cyanHot, size: 21, ff: 'Orbitron, Oxanium, sans-serif' }
    ]
  },
  {
    id: 'fwpink',
    label: 'Pink Firework',
    theme: 'newyear',
    nodes: [
      { t: 'line', x1: 40, y1: 10, x2: 40, y2: 70, s: PALETTE.pink, w: 3 },
      { t: 'line', x1: 10, y1: 40, x2: 70, y2: 40, s: PALETTE.pink, w: 3 },
      { t: 'line', x1: 18, y1: 18, x2: 62, y2: 62, s: PALETTE.cyan, w: 2.8 },
      { t: 'line', x1: 62, y1: 18, x2: 18, y2: 62, s: PALETTE.cyan, w: 2.8 },
      { t: 'circle', cx: 40, cy: 8, r: 3.5, f: PALETTE.pinkHot },
      { t: 'circle', cx: 40, cy: 72, r: 3.5, f: PALETTE.pinkHot },
      { t: 'circle', cx: 8, cy: 40, r: 3.5, f: PALETTE.pinkHot },
      { t: 'circle', cx: 72, cy: 40, r: 3.5, f: PALETTE.pinkHot },
      { t: 'circle', cx: 40, cy: 40, r: 7, f: PALETTE.white, s: PALETTE.pink, w: 2.5 }
    ]
  },
  {
    id: 'fwcyan',
    label: 'Cyan Burst',
    theme: 'newyear',
    nodes: [
      { t: 'circle', cx: 40, cy: 40, r: 26, f: 'none', s: PALETTE.cyan, w: 2.5, dash: '5 7' },
      { t: 'circle', cx: 40, cy: 40, r: 15, f: 'none', s: PALETTE.ok, w: 2.5, dash: '3 5' },
      { t: 'line', x1: 24, y1: 12, x2: 56, y2: 68, s: PALETTE.cyanHot, w: 2.5 },
      { t: 'line', x1: 56, y1: 12, x2: 24, y2: 68, s: PALETTE.cyanHot, w: 2.5 },
      { t: 'line', x1: 12, y1: 26, x2: 68, y2: 54, s: PALETTE.uv, w: 2.5 },
      { t: 'line', x1: 68, y1: 26, x2: 12, y2: 54, s: PALETTE.uv, w: 2.5 },
      { t: 'circle', cx: 40, cy: 40, r: 5.5, f: PALETTE.cyanHot }
    ]
  },
  {
    id: 'disco',
    label: 'Disco Ball',
    theme: 'newyear',
    nodes: [
      { t: 'line', x1: 40, y1: 4, x2: 40, y2: 18, s: PALETTE.cyan, w: 2.5 },
      { t: 'circle', cx: 40, cy: 44, r: 24, f: PALETTE.panel, s: PALETTE.cyanHot, w: 3 },
      { t: 'ellipse', cx: 40, cy: 44, rx: 12, ry: 24, f: 'none', s: PALETTE.cyan, w: 1.8 },
      { t: 'line', x1: 16, y1: 44, x2: 64, y2: 44, s: PALETTE.pink, w: 2 },
      { t: 'line', x1: 20, y1: 32, x2: 60, y2: 32, s: PALETTE.cyan, w: 1.8 },
      { t: 'line', x1: 20, y1: 56, x2: 60, y2: 56, s: PALETTE.cyan, w: 1.8 },
      { t: 'rect', x: 35, y: 33, width: 10, height: 10, f: PALETTE.pinkHot },
      { t: 'rect', x: 24, y: 45, width: 9, height: 9, f: PALETTE.cyan },
      { t: 'line', x1: 10, y1: 22, x2: 18, y2: 28, s: PALETTE.pink, w: 2.5 },
      { t: 'line', x1: 70, y1: 22, x2: 62, y2: 28, s: PALETTE.ok, w: 2.5 }
    ]
  },
  {
    id: 'cat',
    label: 'Party Pixel Cat',
    theme: 'newyear',
    nodes: [
      { t: 'polygon', p: '40,4 50,24 30,24', f: PALETTE.pink, s: PALETTE.pinkHot, w: 2 },
      { t: 'circle', cx: 40, cy: 4, r: 3.5, f: PALETTE.cyan },
      { t: 'polygon', p: '20,24 28,32 22,38', f: PALETTE.panel, s: PALETTE.cyan, w: 2.5 },
      { t: 'polygon', p: '60,24 52,32 58,38', f: PALETTE.panel, s: PALETTE.cyan, w: 2.5 },
      { t: 'rect', x: 20, y: 30, width: 40, height: 34, rx: 6, f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'rect', x: 27, y: 40, width: 7, height: 7, f: PALETTE.cyanHot },
      { t: 'rect', x: 46, y: 40, width: 7, height: 7, f: PALETTE.cyanHot },
      { t: 'polygon', p: '37,50 43,50 40,54', f: PALETTE.pink },
      { t: 'line', x1: 10, y1: 48, x2: 22, y2: 49, s: PALETTE.pink, w: 2 },
      { t: 'line', x1: 58, y1: 49, x2: 70, y2: 48, s: PALETTE.pink, w: 2 }
    ]
  },
  {
    id: 'fizz',
    label: 'Zero-Proof Fizz Pop',
    theme: 'newyear',
    nodes: [
      { t: 'polygon', p: '24,68 42,68 42,40 37,26 29,26 24,40', f: PALETTE.panel, s: PALETTE.ok, w: 3 },
      { t: 'rect', x: 26, y: 46, width: 14, height: 12, f: PALETTE.pink },
      { t: 'circle', cx: 46, cy: 14, r: 5, f: PALETTE.cyan, s: PALETTE.cyanHot, w: 1.5 },
      { t: 'line', x1: 35, y1: 23, x2: 43, y2: 16, s: PALETTE.cyan, w: 2.5, dash: '3 3' },
      { t: 'circle', cx: 56, cy: 24, r: 3, f: PALETTE.pink },
      { t: 'circle', cx: 52, cy: 36, r: 2.5, f: PALETTE.ok }
    ]
  },
  {
    id: 'clock',
    label: 'Midnight Clock',
    theme: 'newyear',
    nodes: [
      { t: 'circle', cx: 40, cy: 40, r: 28, f: PALETTE.panel, s: PALETTE.pink, w: 3.5 },
      { t: 'circle', cx: 40, cy: 40, r: 22, f: 'none', s: PALETTE.cyan, w: 1.5 },
      { t: 'line', x1: 40, y1: 40, x2: 40, y2: 20, s: PALETTE.cyanHot, w: 3.2 },
      { t: 'line', x1: 40, y1: 40, x2: 33, y2: 25, s: PALETTE.pinkHot, w: 3.2 },
      { t: 'circle', cx: 40, cy: 40, r: 3.5, f: PALETTE.white },
      { t: 'text', x: 40, y: 58, txt: '11:59', f: PALETTE.ok, size: 11, ff: 'Oxanium, sans-serif' }
    ]
  },
  {
    id: 'nome',
    label: 'NEW YEAR NEW ME (no)',
    theme: 'newyear',
    nodes: [
      { t: 'rect', x: 4, y: 16, width: 72, height: 48, rx: 10, f: PALETTE.panel, s: PALETTE.pink, w: 3 },
      { t: 'text', x: 40, y: 34, txt: 'NEW YEAR', f: PALETTE.cyanHot, size: 10.5, ff: 'Orbitron, sans-serif' },
      { t: 'text', x: 40, y: 47, txt: 'NEW ME', f: PALETTE.white, size: 10.5, ff: 'Orbitron, sans-serif' },
      { t: 'text', x: 40, y: 59, txt: '(no)', f: PALETTE.pink, size: 11, ff: 'Oxanium, sans-serif' }
    ]
  },
  {
    id: 'bye26',
    label: 'BYE 2026 Badge',
    theme: 'newyear',
    nodes: [
      { t: 'rect', x: 6, y: 20, width: 68, height: 40, rx: 8, f: PALETTE.panel, s: PALETTE.ok, w: 3 },
      { t: 'text', x: 40, y: 37, txt: 'BYE', f: PALETTE.ok, size: 12, ff: 'Orbitron, sans-serif' },
      { t: 'text', x: 40, y: 53, txt: '2026', f: PALETTE.pinkHot, size: 14, ff: 'Orbitron, sans-serif' },
      { t: 'line', x1: 16, y1: 50, x2: 64, y2: 43, s: PALETTE.pink, w: 2.5 }
    ]
  },
  {
    id: 'confetti',
    label: 'Neon Confetti',
    theme: 'newyear',
    nodes: [
      { t: 'polygon', p: '14,22 24,18 20,28', f: PALETTE.pink },
      { t: 'polygon', p: '56,16 66,22 58,28', f: PALETTE.cyan },
      { t: 'polygon', p: '36,12 44,12 40,22', f: PALETTE.ok },
      { t: 'rect', x: 22, y: 42, width: 10, height: 5, rx: 1, f: PALETTE.cyan },
      { t: 'rect', x: 48, y: 46, width: 10, height: 5, rx: 1, f: PALETTE.pink },
      { t: 'path', d: 'M18 58 Q30 46 38 62 T62 56', f: 'none', s: PALETTE.uv, w: 3.5, cap: 'round' },
      { t: 'circle', cx: 38, cy: 34, r: 4, f: PALETTE.pinkHot },
      { t: 'circle', cx: 60, cy: 36, r: 3.5, f: PALETTE.ok }
    ]
  },
  {
    id: 'horn',
    label: 'Party Horn',
    theme: 'newyear',
    nodes: [
      { t: 'polygon', p: '12,58 46,24 58,36', f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'line', x1: 28, y1: 42, x2: 36, y2: 50, s: PALETTE.pink, w: 3 },
      { t: 'line', x1: 38, y1: 32, x2: 48, y2: 42, s: PALETTE.ok, w: 3 },
      { t: 'path', d: 'M58 20 Q68 24 64 34', f: 'none', s: PALETTE.pink, w: 2.8, cap: 'round' },
      { t: 'path', d: 'M64 14 Q76 22 70 38', f: 'none', s: PALETTE.cyan, w: 2.5, cap: 'round' }
    ]
  },
  {
    id: 'crown',
    label: '2027 Crown',
    theme: 'newyear',
    nodes: [
      { t: 'polygon', p: '12,58 14,24 28,40 40,18 52,40 66,24 68,58', f: PALETTE.panel, s: PALETTE.pink, w: 3.2 },
      { t: 'circle', cx: 14, cy: 22, r: 4, f: PALETTE.cyan },
      { t: 'circle', cx: 40, cy: 16, r: 4.5, f: PALETTE.cyanHot },
      { t: 'circle', cx: 66, cy: 22, r: 4, f: PALETTE.cyan },
      { t: 'rect', x: 14, y: 53, width: 52, height: 7, rx: 2, f: PALETTE.uv, s: PALETTE.cyan, w: 1.5 }
    ]
  },
  {
    id: 'gg26',
    label: 'GG 2026 Trophy',
    theme: 'newyear',
    nodes: [
      { t: 'path', d: 'M24 18 H56 V36 C56 48 48 54 40 54 C32 54 24 48 24 36 Z', f: PALETTE.panel, s: PALETTE.cyan, w: 3 },
      { t: 'path', d: 'M24 24 H15 V34 C15 40 20 42 24 42', f: 'none', s: PALETTE.pink, w: 2.8 },
      { t: 'path', d: 'M56 24 H65 V34 C65 40 60 42 56 42', f: 'none', s: PALETTE.pink, w: 2.8 },
      { t: 'rect', x: 36, y: 54, width: 8, height: 10, f: PALETTE.cyan },
      { t: 'rect', x: 26, y: 63, width: 28, height: 7, rx: 2, f: PALETTE.uv, s: PALETTE.cyan, w: 2 },
      { t: 'text', x: 40, y: 38, txt: 'GG', f: PALETTE.ok, size: 14, ff: 'Orbitron, sans-serif' }
    ]
  }
];

export const STICKER_MAP = Object.fromEntries(STICKER_DEFS.map((d) => [d.id, d]));

function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function nodeToXml(n) {
  const attrs = [
    `fill="${n.f || 'none'}"`,
    n.s ? `stroke="${n.s}"` : '',
    n.w ? `stroke-width="${n.w}"` : '',
    `stroke-linecap="${n.cap || 'round'}"`,
    'stroke-linejoin="round"',
    n.dash ? `stroke-dasharray="${n.dash}"` : ''
  ]
    .filter(Boolean)
    .join(' ');
  if (n.t === 'circle') return `<circle cx="${n.cx}" cy="${n.cy}" r="${n.r}" ${attrs}/>`;
  if (n.t === 'ellipse') return `<ellipse cx="${n.cx}" cy="${n.cy}" rx="${n.rx}" ry="${n.ry}" ${attrs}/>`;
  if (n.t === 'rect') return `<rect x="${n.x}" y="${n.y}" width="${n.width}" height="${n.height}" rx="${n.rx || 0}" ${attrs}/>`;
  if (n.t === 'line') return `<line x1="${n.x1}" y1="${n.y1}" x2="${n.x2}" y2="${n.y2}" ${attrs}/>`;
  if (n.t === 'polygon') return `<polygon points="${n.p}" ${attrs}/>`;
  if (n.t === 'polyline') return `<polyline points="${n.p}" ${attrs}/>`;
  if (n.t === 'path') return `<path d="${n.d}" ${attrs}/>`;
  if (n.t === 'text') {
    return `<text x="${n.x}" y="${n.y}" text-anchor="middle" fill="${n.f}" font-size="${n.size}" font-weight="900" font-family="${escapeXml(n.ff || 'sans-serif')}">${escapeXml(n.txt)}</text>`;
  }
  return '';
}

export function stickerToSvgDataUrl(id) {
  const def = STICKER_MAP[id];
  if (!def) return '';
  const body = def.nodes.map(nodeToXml).join('');
  const xml = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="160" height="160">${body}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
}

export function drawNewYearSceneToCanvas(ctx, sceneId, W, H) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#07060f');
  bg.addColorStop(0.55, '#1b1536');
  bg.addColorStop(1, '#07060f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const sx = W / 1080;
  const sy = H / 960;
  ctx.save();
  ctx.scale(sx, sy);

  ctx.strokeStyle = 'rgba(25, 240, 255, 0.32)';
  ctx.lineWidth = 2;
  for (const y of [620, 665, 725, 805, 905]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1080, y);
    ctx.stroke();
  }
  for (const [x1, x2] of [[540, 540], [420, 140], [660, 940], [300, -160], [780, 1240]]) {
    ctx.beginPath();
    ctx.moveTo(x1, 620);
    ctx.lineTo(x2, 960);
    ctx.stroke();
  }

  if (sceneId === 'ny-2027-drop') {
    const sun = ctx.createLinearGradient(0, 210, 0, 630);
    sun.addColorStop(0, '#ffd9ea');
    sun.addColorStop(0.5, '#ff2e88');
    sun.addColorStop(1, '#8a3dff');
    ctx.fillStyle = sun;
    ctx.beginPath();
    ctx.arc(540, 420, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#110d22';
    ctx.fillRect(310, 450, 460, 14);
    ctx.fillRect(310, 486, 460, 18);
    ctx.fillRect(310, 528, 460, 24);
    ctx.fillStyle = 'rgba(7, 6, 15, 0.78)';
    ctx.strokeStyle = '#19f0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(200, 330, 680, 220, 28);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 158px Orbitron, Oxanium, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2fdff';
    ctx.fillText('2027', 540, 476);
  } else if (sceneId === 'ny-disco-grid') {
    ctx.strokeStyle = '#19f0ff';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(540, 0);
    ctx.lineTo(540, 240);
    ctx.stroke();
    ctx.fillStyle = '#110d22';
    ctx.strokeStyle = '#e2fdff';
    ctx.beginPath();
    ctx.arc(540, 410, 185, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd9ea';
    ctx.fillRect(480, 330, 56, 56);
    ctx.fillStyle = '#19f0ff';
    ctx.fillRect(546, 422, 56, 56);
    ctx.fillStyle = '#ff2e88';
    ctx.fillRect(415, 422, 52, 52);
  } else if (sceneId === 'ny-midnight-clock') {
    ctx.fillStyle = '#110d22';
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(540, 430, 205, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e2fdff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(540, 430);
    ctx.lineTo(540, 275);
    ctx.stroke();
    ctx.fillStyle = '#07060f';
    ctx.strokeStyle = '#3dff9a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(380, 510, 320, 54, 12);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 34px Orbitron, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#3dff9a';
    ctx.fillText('00:00:00', 540, 547);
  } else {
    ctx.fillStyle = '#110d22';
    ctx.strokeStyle = '#19f0ff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.roundRect(140, 230, 800, 390, 22);
    ctx.fill();
    ctx.stroke();
    ctx.font = '900 42px Orbitron, Oxanium, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2fdff';
    ctx.fillText('NEW YEAR RESOLUTIONS', 540, 360);
    ctx.fillStyle = '#07060f';
    ctx.strokeStyle = '#ff2e88';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(210, 408, 660, 64, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#19f0ff';
    ctx.beginPath();
    ctx.roundRect(224, 422, 600, 36, 8);
    ctx.fill();
    ctx.font = '800 36px Oxanium, monospace';
    ctx.fillStyle = '#3dff9a';
    ctx.fillText('99% — ESTIMATED TIME: 2028', 540, 545);
  }
  ctx.restore();
}
