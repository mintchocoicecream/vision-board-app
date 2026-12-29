import { create } from 'zustand';
import type { BoardItem, CanvasSizePreset } from '../types/board';
import { CANVAS_PRESETS } from '../constants/canvasSizes';

interface BoardState {
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
  selectedId: string | null;
  cropModalMode: 'crop' | 'sticker' | null;
  boardId: string | null;

  setCanvasSize: (preset: CanvasSizePreset) => void;
  setBgColor: (color: string) => void;
  addItem: (item: Omit<BoardItem, 'id' | 'zIndex'>) => void;
  updateItem: (id: string, patch: Partial<BoardItem>) => void;
  removeItem: (id: string) => void;
  selectItem: (id: string | null) => void;
  bringToFront: (id: string) => void;
  sendToBack: (id: string) => void;
  setCropModalMode: (mode: 'crop' | 'sticker' | null) => void;
  setBoardId: (id: string | null) => void;
  loadBoard: (data: {
  id: string;
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
}) => void;
}

export const useBoardStore = create<BoardState>((set) => ({
  canvasSize: CANVAS_PRESETS[0], // 기본: 아이폰 세로
  bgColor: '#F5EFE6',            // 기본: 따뜻한 베이지 톤
  items: [],
  selectedId: null,
  cropModalMode: null,
  boardId: null,

  setCanvasSize: (preset) => set({ canvasSize: preset }),
  setBgColor: (color) => set({ bgColor: color }),

  addItem: (item) =>
    set((state) => {
      const maxZ = state.items.reduce((max, i) => Math.max(max, i.zIndex), 0);
      const newItem: BoardItem = {
        ...item,
        id: crypto.randomUUID(),
        zIndex: maxZ + 1,
      };
      return {
        items: [...state.items, newItem],
        selectedId: newItem.id,
      };
    }),

  updateItem: (id, patch) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    })),

  removeItem: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
      selectedId: state.selectedId === id ? null : state.selectedId,
    })),

  selectItem: (id) => set({ selectedId: id }),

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
      const minZ = state.items.reduce((min, i) => Math.min(min, i.zIndex), 0);
      return {
        items: state.items.map((item) =>
          item.id === id ? { ...item, zIndex: minZ - 1 } : item
        ),
      };
    }),

  setCropModalMode: (mode) => set({ cropModalMode: mode }),
  setBoardId: (id) => set({ boardId: id }),
  loadBoard: (data) => {
    set({
      boardId: data.id,
      canvasSize: data.canvasSize,
      bgColor: data.bgColor,
      items: data.items,
    });
  },
}));