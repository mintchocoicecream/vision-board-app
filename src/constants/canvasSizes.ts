import type { CanvasSizePreset } from '../types/board';

export const CANVAS_PRESETS: CanvasSizePreset[] = [
  { id: 'iphone', label: '아이폰 세로 (9:19.5)', width: 390, height: 844 },
  { id: 'galaxy', label: '갤럭시 세로 (9:20)', width: 360, height: 800 },
  { id: 'tablet', label: '태블릿 (3:4)', width: 768, height: 1024 },
  { id: 'laptop', label: '노트북 (16:9)', width: 1280, height: 720 },
  { id: 'pc', label: 'PC (FHD)', width: 1920, height: 1080 },
  { id: 'a4-p', label: 'A4 세로', width: 794, height: 1123 },
  { id: 'a4-l', label: 'A4 가로', width: 1123, height: 794 },
];