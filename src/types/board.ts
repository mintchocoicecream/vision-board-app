export type ItemType = 'image' | 'text' | 'shape';

export type ShapeType =
  | 'rect-h'
  | 'rect-v'
  | 'ellipse'
  | 'thought'
  | 'speech'
  | 'heart'
  | 'star'
  | 'clover';

export interface CanvasSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface BoardItem {
  id: string;
  type: ItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  src?: string;
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  shapeType?: ShapeType;
  fillColor?: string;
}