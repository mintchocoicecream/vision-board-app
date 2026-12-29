import { create } from 'zustand';
import type { BoardItem, CanvasSizePreset, ShapeKind } from '../types/board';

export type CropModalMode = 'crop' | 'sticker' | null;

export interface BoardPayload {
  id: string;
  title?: string;
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
}

export const DEFAULT_CANVAS_PRESET: CanvasSizePreset = {
  id: 'ig-portrait',
  label: 'Instagram 4:5 (1080x1350)',
  width: 540,
  height: 675,
};

export const DEFAULT_SHAPE_KIND: ShapeKind = 'rect-h';
export const DEFAULT_SHAPE_FILL = '#D7C0AE';
export const DEFAULT_SHAPE_STROKE = 'transparent';
export const DEFAULT_SHAPE_STROKE_WIDTH = 0;

export const normalizeShapeKind = (kind?: string): ShapeKind => {
  switch (kind) {
    case 'rect-h':
    case 'rect-v':
    case 'ellipse':
    case 'thought':
    case 'speech':
    case 'heart':
    case 'star':
    case 'clover':
      return kind;
    case 'rect':
    case 'rounded':
      return 'rect-h';
    case 'circle':
      return 'ellipse';
    default:
      return DEFAULT_SHAPE_KIND;
  }
};

const cloneBoardItem = (item: BoardItem): BoardItem => {
  if (typeof structuredClone === 'function') {
    return structuredClone(item);
  }
  return JSON.parse(JSON.stringify(item)) as BoardItem;
};

const normalizeBoardItem = (
  item: Omit<BoardItem, 'id' | 'zIndex'> & { id?: string; zIndex?: number },
  fallbackZIndex: number
): BoardItem => {
  if (item.type === 'shape') {
    return {
      ...item,
      id: item.id ?? crypto.randomUUID(),
      zIndex: item.zIndex ?? fallbackZIndex,
      shapeType: normalizeShapeKind(item.shapeType),
      fillColor: item.fillColor ?? DEFAULT_SHAPE_FILL,
      strokeColor: item.strokeColor ?? DEFAULT_SHAPE_STROKE,
      strokeWidth: item.strokeWidth ?? DEFAULT_SHAPE_STROKE_WIDTH,
      opacity: item.opacity ?? 1,
    };
  }

  return {
    ...item,
    id: item.id ?? crypto.randomUUID(),
    zIndex: item.zIndex ?? fallbackZIndex,
    opacity: item.opacity ?? 1,
  };
};

interface BoardState {
  boardId: string | null;
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
  selectedId: string | null;
  copiedItem: BoardItem | null;
  cropModalMode: CropModalMode;

  setBoardId: (id: string | null) => void;
  setCanvasSize: (size: CanvasSizePreset) => void;
  setBgColor: (color: string) => void;
  selectItem: (id: string | null) => void;
  setCropModalMode: (mode: CropModalMode) => void;

  copySelectedItem: () => void;
  pasteCopiedItem: (offsetStep?: number) => void;
  clearCopiedItem: () => void;

  addItem: (
    item: Omit<BoardItem, 'id' | 'zIndex'> & { id?: string; zIndex?: number }
  ) => void;
  updateItem: (id: string, patch: Partial<BoardItem>) => void;
  removeItem: (id: string) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  loadBoard: (payload: BoardPayload) => void;
  resetBoard: () => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  boardId: null,
  canvasSize: DEFAULT_CANVAS_PRESET,
  bgColor: '#F5EFE6',
  items: [],
  selectedId: null,
  copiedItem: null,
  cropModalMode: null,

  setBoardId: (boardId) => set({ boardId }),
  setCanvasSize: (canvasSize) => set({ canvasSize }),
  setBgColor: (bgColor) => set({ bgColor }),
  selectItem: (selectedId) => set({ selectedId }),
  setCropModalMode: (cropModalMode) => set({ cropModalMode }),

  copySelectedItem: () =>
    set((state) => {
      if (!state.selectedId) return state;
      const target = state.items.find((item) => item.id === state.selectedId);
      if (!target) return state;
      return { copiedItem: cloneBoardItem(target) };
    }),

  pasteCopiedItem: (offsetStep = 1) =>
    set((state) => {
      const source = state.copiedItem;
      if (!source) return state;

      const offset = 24 * Math.max(1, offsetStep);
      const maxX = Math.max(0, state.canvasSize.width - source.width);
      const maxY = Math.max(0, state.canvasSize.height - source.height);
      const nextX = Math.min(maxX, Math.max(0, source.x + offset));
      const nextY = Math.min(maxY, Math.max(0, source.y + offset));

      const maxZ = state.items.reduce((max, i) => Math.max(max, i.zIndex), 0);
      const { id: _omitId, zIndex: _omitZ, ...rest } = cloneBoardItem(source);
      const nextItem = normalizeBoardItem(
        {
          ...rest,
          x: nextX,
          y: nextY,
        },
        maxZ + 1
      );

      return {
        items: [...state.items, nextItem],
        selectedId: nextItem.id,
      };
    }),

  clearCopiedItem: () => set({ copiedItem: null }),

  addItem: (item) =>
    set((state) => {
      const maxZ = state.items.reduce((max, i) => Math.max(max, i.zIndex), 0);
      const nextItem = normalizeBoardItem(item, maxZ + 1);
      return {
        items: [...state.items, nextItem],
        selectedId: nextItem.id,
      };
    }),

  updateItem: (id, patch) =>
    set((state) => ({
      items: state.items.map((item) => {
        if (item.id !== id) return item;
        const merged: BoardItem = { ...item, ...patch };
        if (merged.type === 'shape') {
          merged.shapeType = normalizeShapeKind(merged.shapeType);
          merged.fillColor = merged.fillColor ?? DEFAULT_SHAPE_FILL;
          merged.strokeColor = merged.strokeColor ?? DEFAULT_SHAPE_STROKE;
          merged.strokeWidth = merged.strokeWidth ?? DEFAULT_SHAPE_STROKE_WIDTH;
        }
        return merged;
      }),
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),

  bringToFront: (id) =>
    set((state) => {
      const maxZ = state.items.reduce((max, i) => Math.max(max, i.zIndex), 0);
      return {
        items: state.items.map((item) =>
          item.id === id ? { ...item, zIndex: maxZ + 1 } : item
        ),
      };
    }),

  sendToBack: (id) =>
    set((state) => {
      const minZ = state.items.reduce((min, i) => Math.min(min, i.zIndex), 1);
      return {
        items: state.items.map((item) =>
          item.id === id ? { ...item, zIndex: minZ - 1 } : item
        ),
      };
    }),

  loadBoard: (payload) =>
    set((state) => ({
      boardId: payload.id || null,
      canvasSize: payload.canvasSize ?? state.canvasSize,
      bgColor: payload.bgColor ?? state.bgColor,
      items: (payload.items ?? []).map((item, idx) =>
        normalizeBoardItem(item, item.zIndex ?? idx + 1)
      ),
      selectedId: null,
    })),

  resetBoard: () =>
    set({
      boardId: null,
      canvasSize: DEFAULT_CANVAS_PRESET,
      bgColor: '#F5EFE6',
      items: [],
      selectedId: null,
      cropModalMode: null,
    }),
}));