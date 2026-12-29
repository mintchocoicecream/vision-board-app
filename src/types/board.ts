export type ShapeKind =
  | 'rect-h'
  | 'rect-v'
  | 'ellipse'
  | 'thought'
  | 'speech'
  | 'heart'
  | 'star'
  | 'clover';

export type BoardItemType = 'image' | 'text' | 'shape';

export type TextAlign = 'left' | 'center' | 'right';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface BoardItem {
  id: string;
  type: BoardItemType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  opacity?: number;
  locked?: boolean;
  visible?: boolean;

  // 이미지
  src?: string;
  originalSrc?: string;
  cropRect?: CropRect;
  isSticker?: boolean;

  // 텍스트
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  fontWeight?: number | 'normal' | 'bold';
  italic?: boolean;
  underline?: boolean;
  lineHeight?: number;
  letterSpacing?: number;
  textAlign?: TextAlign;
  color?: string;
  textBackgroundColor?: string;
  highlightColor?: string;

  // 도형
  shapeType?: ShapeKind;
  fillColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  borderRadius?: number;
}

export interface CanvasSizePreset {
  id: string;
  label: string;
  width: number;
  height: number;
}

export interface BoardPayload {
  id: string;
  title?: string;
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
}

export interface BoardRecord extends BoardPayload {
  userId?: string;
  createdAt?: string;
  updatedAt?: string;
}