import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import {
  Share2,
  RotateCcw,
  RotateCw,
  Grid2x2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useBoardStore, DEFAULT_CANVAS_PRESET } from './store/useBoardStore';
import { CANVAS_PRESETS } from './constants/canvasSizes';
import { SideToolbar } from './components/Toolbar/SideToolbar';
import { FloatingItemMenu } from './components/Toolbar/FloatingItemMenu';
import { ImageCropModal } from './components/Modals/ImageCropModal';
import { ShareModal } from './components/Modals/ShareModal';
import { ShapeRenderer } from './components/Canvas/ShapeRenderer';
import type { BoardItem } from './types/board';

const DEFAULT_BG_COLOR = '#F5EFE6';
const DEFAULT_FONT_SIZE = 16;
const MIN_ITEM_SIZE = 48;
const MIN_TEXT_ITEM_SIZE = 32;
const MIN_FONT_SIZE = 8;
const ZOOM_STEP = 0.05; // 5%
const MIN_SCALE = 0.25;
const MAX_SCALE = 3;

type ResizeHandle = 'nw' | 'ne' | 'sw' | 'se' | 'n' | 's' | 'e' | 'w';

interface PointerPoint {
  x: number;
  y: number;
}

type TransformState =
  | {
      mode: 'move';
      id: string;
      startX: number;
      startY: number;
      originX: number;
      originY: number;
    }
  | {
      mode: 'resize';
      handle: ResizeHandle;
      id: string;
      isText: boolean;
      startX: number;
      startY: number;
      originX: number;
      originY: number;
      originW: number;
      originH: number;
      aspectRatio: number;
      originFontSize?: number;
    }
  | {
      mode: 'rotate';
      id: string;
      centerX: number;
      centerY: number;
      startAngleDeg: number;
      originRotation: number;
    }
  | {
      mode: 'pinch-rotate';
      id: string;
      startAngleDeg: number;
      originRotation: number;
    };

const RESIZE_HANDLES: {
  handle: ResizeHandle;
  label: string;
  className: string;
}[] = [
  { handle: 'nw', label: '좌상단 크기 조절', className: '-top-1.5 -left-1.5 w-3.5 h-3.5 rounded-full cursor-nwse-resize' },
  { handle: 'ne', label: '우상단 크기 조절', className: '-top-1.5 -right-1.5 w-3.5 h-3.5 rounded-full cursor-nesw-resize' },
  { handle: 'sw', label: '좌하단 크기 조절', className: '-bottom-1.5 -left-1.5 w-3.5 h-3.5 rounded-full cursor-nesw-resize' },
  { handle: 'se', label: '우하단 크기 조절', className: '-bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-full cursor-nwse-resize' },
  { handle: 'n', label: '상단 높이 조절', className: '-top-1 left-1/2 -translate-x-1/2 w-7 h-2 rounded-full cursor-ns-resize' },
  { handle: 's', label: '하단 높이 조절', className: '-bottom-1 left-1/2 -translate-x-1/2 w-7 h-2 rounded-full cursor-ns-resize' },
  { handle: 'w', label: '좌측 너비 조절', className: 'top-1/2 -left-1 -translate-y-1/2 w-2 h-7 rounded-full cursor-ew-resize' },
  { handle: 'e', label: '우측 너비 조절', className: 'top-1/2 -right-1 -translate-y-1/2 w-2 h-7 rounded-full cursor-ew-resize' },
];

const getTextLineHeight = (fontSize?: number) => {
  const size = fontSize ?? DEFAULT_FONT_SIZE;
  const ratio = size <= 14 ? 1.12 : 1.2;
  return `${Math.max(MIN_FONT_SIZE + 2, Math.round(size * ratio))}px`;
};

const getAngleDeg = (x1: number, y1: number, x2: number, y2: number) =>
  (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;

const normalizeDeg = (deg: number) => {
  const mod = deg % 360;
  return mod < 0 ? mod + 360 : mod;
};

const getTwoPointers = (
  map: Map<number, PointerPoint>
): [PointerPoint, PointerPoint] | null => {
  if (map.size < 2) return null;
  const iterator = map.values();
  const first = iterator.next().value;
  const second = iterator.next().value;
  if (!first || !second) return null;
  return [first, second];
};

const isGuideOverlayNode = (node: Node) =>
  node instanceof HTMLElement && node.dataset.guideOverlay === 'true';

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
};

export const App: React.FC = () => {
  const mainRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const transformRef = useRef<TransformState | null>(null);
  const activePointersRef = useRef<Map<number, PointerPoint>>(new Map());
  const pasteCountRef = useRef<number>(0);

  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [zoomOffset, setZoomOffset] = useState(0);

  const {
    items,
    selectedId,
    copiedItem,
    selectItem,
    bringToFront,
    updateItem,
    copySelectedItem,
    pasteCopiedItem,
    canvasSize,
    setCanvasSize,
    bgColor,
    setBgColor,
    loadBoard,
    setBoardId,
  } = useBoardStore();

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;

    const updateSize = () => {
      setViewportSize({
        width: el.clientWidth,
        height: el.clientHeight,
      });
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setZoomOffset(0);
  }, [canvasSize.id, canvasSize.width, canvasSize.height]);

  const padding = 48;
  const availW = Math.max(200, viewportSize.width - padding);
  const availH = Math.max(200, viewportSize.height - padding);
  const fitScale =
    viewportSize.width > 0 && viewportSize.height > 0
      ? Math.min(availW / canvasSize.width, availH / canvasSize.height, 1)
      : 1;

  const effectiveScale = Math.min(
    MAX_SCALE,
    Math.max(MIN_SCALE, Number((fitScale + zoomOffset).toFixed(4)))
  );
  const zoomPercent = Math.round(effectiveScale * 100);
  const scaledWidth = Math.round(canvasSize.width * effectiveScale);
  const scaledHeight = Math.round(canvasSize.height * effectiveScale);
  const needsScroll =
    scaledWidth > viewportSize.width - 16 || scaledHeight > viewportSize.height - 16;

  const handleZoomOut = () => {
    setZoomOffset((prev) => {
      const next = Math.max(MIN_SCALE - fitScale, prev - ZOOM_STEP);
      return Number(next.toFixed(4));
    });
  };

  const handleZoomIn = () => {
    setZoomOffset((prev) => {
      const next = Math.min(MAX_SCALE - fitScale, prev + ZOOM_STEP);
      return Number(next.toFixed(4));
    });
  };

  const handleResetZoom = () => {
    setZoomOffset(0);
  };

  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();

      if (e.deltaY < 0) {
        handleZoomIn();
      } else if (e.deltaY > 0) {
        handleZoomOut();
      }
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [fitScale]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (editingTextId) return;
      if (isEditableTarget(e.target)) return;
      if (!(e.ctrlKey || e.metaKey)) return;

      const key = e.key.toLowerCase();

      if (key === 'c') {
        if (!selectedId) return;
        e.preventDefault();
        copySelectedItem();
        pasteCountRef.current = 0;
        return;
      }

      if (key === 'v') {
        if (!copiedItem) return;
        e.preventDefault();
        pasteCountRef.current += 1;

        const maxX = Math.max(0, canvasSize.width - copiedItem.width);
        const maxY = Math.max(0, canvasSize.height - copiedItem.height);
        const rawX = copiedItem.x + 24 * pasteCountRef.current;
        const rawY = copiedItem.y + 24 * pasteCountRef.current;

        if (rawX >= maxX && rawY >= maxY && pasteCountRef.current > 1) {
          pasteCountRef.current = 1;
        }

        pasteCopiedItem(pasteCountRef.current);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    editingTextId,
    selectedId,
    copiedItem,
    copySelectedItem,
    pasteCopiedItem,
    canvasSize.width,
    canvasSize.height,
  ]);

  const handleResetBoard = () => {
    setEditingTextId(null);
    activePointersRef.current.clear();
    transformRef.current = null;
    pasteCountRef.current = 0;
    setZoomOffset(0);
    loadBoard({
      id: '',
      canvasSize: CANVAS_PRESETS[0] ?? DEFAULT_CANVAS_PRESET,
      bgColor: DEFAULT_BG_COLOR,
      items: [],
    });
    setBoardId(null);
    selectItem(null);
  };

  const handleItemPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    item: BoardItem
  ) => {
    if (editingTextId === item.id) return;

    e.stopPropagation();
    selectItem(item.id);
    bringToFront(item.id);

    const host = e.currentTarget;
    host.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const pair = getTwoPointers(activePointersRef.current);
    if (pair) {
      const [p1, p2] = pair;
      transformRef.current = {
        mode: 'pinch-rotate',
        id: item.id,
        startAngleDeg: getAngleDeg(p1.x, p1.y, p2.x, p2.y),
        originRotation: item.rotation,
      };
      return;
    }

    transformRef.current = {
      mode: 'move',
      id: item.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: item.x,
      originY: item.y,
    };
  };

  const handleResizePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: BoardItem,
    handle: ResizeHandle
  ) => {
    e.stopPropagation();
    setEditingTextId(null);
    selectItem(item.id);
    bringToFront(item.id);

    const host = e.currentTarget.parentElement as HTMLDivElement | null;
    host?.setPointerCapture(e.pointerId);

    transformRef.current = {
      mode: 'resize',
      handle,
      id: item.id,
      isText: item.type === 'text',
      startX: e.clientX,
      startY: e.clientY,
      originX: item.x,
      originY: item.y,
      originW: item.width,
      originH: item.height,
      aspectRatio: item.width / (item.height || 1),
      originFontSize:
        item.type === 'text' ? item.fontSize ?? DEFAULT_FONT_SIZE : undefined,
    };
  };

  const handleRotatePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    item: BoardItem
  ) => {
    e.stopPropagation();
    setEditingTextId(null);
    selectItem(item.id);
    bringToFront(item.id);

    const host = e.currentTarget.parentElement as HTMLDivElement | null;
    if (!host) return;

    host.setPointerCapture(e.pointerId);
    const rect = host.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;

    transformRef.current = {
      mode: 'rotate',
      id: item.id,
      centerX,
      centerY,
      startAngleDeg: getAngleDeg(centerX, centerY, e.clientX, e.clientY),
      originRotation: item.rotation,
    };
  };

  const handleItemPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const tr = transformRef.current;
    if (!tr) return;

    if (tr.mode === 'pinch-rotate') {
      const pair = getTwoPointers(activePointersRef.current);
      if (!pair) return;
      const [p1, p2] = pair;
      const currentAngle = getAngleDeg(p1.x, p1.y, p2.x, p2.y);
      const nextRotation = normalizeDeg(
        tr.originRotation + (currentAngle - tr.startAngleDeg)
      );
      updateItem(tr.id, { rotation: Math.round(nextRotation * 10) / 10 });
      return;
    }

    if (tr.mode === 'rotate') {
      const currentAngle = getAngleDeg(tr.centerX, tr.centerY, e.clientX, e.clientY);
      let nextRotation = normalizeDeg(
        tr.originRotation + (currentAngle - tr.startAngleDeg)
      );
      nextRotation = e.shiftKey
        ? Math.round(nextRotation / 15) * 15
        : Math.round(nextRotation * 10) / 10;
      updateItem(tr.id, { rotation: nextRotation });
      return;
    }

    const dx = (e.clientX - tr.startX) / effectiveScale;
    const dy = (e.clientY - tr.startY) / effectiveScale;

    if (tr.mode === 'move') {
      updateItem(tr.id, {
        x: tr.originX + dx,
        y: tr.originY + dy,
      });
      return;
    }

    const minSize = tr.isText ? MIN_TEXT_ITEM_SIZE : MIN_ITEM_SIZE;
    const h = tr.handle;
    const isCorner = h === 'nw' || h === 'ne' || h === 'sw' || h === 'se';

    let nextX = tr.originX;
    let nextY = tr.originY;
    let nextW = tr.originW;
    let nextH = tr.originH;

    if (isCorner) {
      const signX = h.includes('e') ? 1 : -1;
      nextW = Math.max(minSize, Math.round(tr.originW + dx * signX));
      nextH = Math.max(minSize, Math.round(nextW / tr.aspectRatio));

      if (h.includes('w')) nextX = tr.originX + (tr.originW - nextW);
      if (h.includes('n')) nextY = tr.originY + (tr.originH - nextH);
    } else if (h === 'e') {
      nextW = Math.max(minSize, Math.round(tr.originW + dx));
    } else if (h === 'w') {
      nextW = Math.max(minSize, Math.round(tr.originW - dx));
      nextX = tr.originX + (tr.originW - nextW);
    } else if (h === 's') {
      nextH = Math.max(minSize, Math.round(tr.originH + dy));
    } else if (h === 'n') {
      nextH = Math.max(minSize, Math.round(tr.originH - dy));
      nextY = tr.originY + (tr.originH - nextH);
    }

    const patch: Partial<BoardItem> = {
      x: nextX,
      y: nextY,
      width: nextW,
      height: nextH,
    };

    if (
      isCorner &&
      tr.isText &&
      tr.originFontSize !== undefined &&
      tr.originW > 0
    ) {
      const scale = nextW / tr.originW;
      patch.fontSize = Math.max(MIN_FONT_SIZE, Math.round(tr.originFontSize * scale));
    }

    updateItem(tr.id, patch);
  };

  const handleItemPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);

    const host = e.currentTarget;
    if (host.hasPointerCapture(e.pointerId)) {
      host.releasePointerCapture(e.pointerId);
    }

    const tr = transformRef.current;
    if (!tr) return;

    if (
      activePointersRef.current.size === 0 ||
      (activePointersRef.current.size === 1 && tr.mode === 'pinch-rotate')
    ) {
      transformRef.current = null;
    }
  };

  const handleOpenShare = async () => {
    const target = canvasRef.current;
    if (!target) return;

    setEditingTextId(null);
    selectItem(null);
    setIsCapturing(true);

    const prevTransform = target.style.transform;
    const prevTransformOrigin = target.style.transformOrigin;

    try {
      target.style.transform = 'scale(1)';
      target.style.transformOrigin = 'top left';
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve())
      );

      const dataUrl = await toPng(target, {
        cacheBust: true,
        pixelRatio: 2,
        width: canvasSize.width,
        height: canvasSize.height,
        style: {
          transform: 'scale(1)',
          transformOrigin: 'top left',
        },
        filter: (node) => !isGuideOverlayNode(node),
      });
      setPreviewDataUrl(dataUrl);
      setIsShareOpen(true);
    } catch {
      alert('캔버스 이미지를 캡처하지 못했습니다. 다시 시도해 주세요.');
    } finally {
      target.style.transform = prevTransform;
      target.style.transformOrigin = prevTransformOrigin;
      setIsCapturing(false);
    }
  };

  const isLandscape = canvasSize.width >= canvasSize.height;
  const guideCols = isLandscape ? 3 : 2;
  const guideRows = isLandscape ? 2 : 3;

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-neutral-100 text-neutral-900">
      <div className="relative z-50 shrink-0 bg-white border-b border-neutral-200">
        <header className="h-14 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-sm font-semibold tracking-tight">Vision Board</h1>

            <select
              value={canvasSize.id}
              onChange={(e) => {
                const next = CANVAS_PRESETS.find((p) => p.id === e.target.value);
                if (next) setCanvasSize(next);
              }}
              className="text-xs border border-neutral-200 rounded-lg px-2.5 py-1.5 bg-white"
            >
              {CANVAS_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>

            <label className="flex items-center gap-1.5 text-xs text-neutral-600">
              배경
              <input
                type="color"
                value={bgColor}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-6 h-6 rounded border-0 cursor-pointer"
              />
            </label>

            <div className="flex items-center gap-1 border border-neutral-200 rounded-lg px-1.5 py-1 bg-neutral-50">
              <button
                type="button"
                aria-label="축소 (5%)"
                onClick={handleZoomOut}
                className="p-1 rounded hover:bg-white text-neutral-700"
              >
                <ZoomOut size={14} />
              </button>
              <button
                type="button"
                title="화면 맞춤으로 초기화"
                onClick={handleResetZoom}
                className="px-1.5 text-xs font-medium tabular-nums text-neutral-700 hover:text-neutral-900"
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                aria-label="확대 (5%)"
                onClick={handleZoomIn}
                className="p-1 rounded hover:bg-white text-neutral-700"
              >
                <ZoomIn size={14} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={showGuide}
              onClick={() => setShowGuide((prev) => !prev)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
                showGuide
                  ? 'border-neutral-900 bg-neutral-900 text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <Grid2x2 size={14} /> 가이드라인
            </button>

            <button
              type="button"
              onClick={handleResetBoard}
              className="px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium hover:bg-neutral-50 flex items-center gap-1.5"
            >
              <RotateCcw size={14} /> 초기화
            </button>

            <button
              type="button"
              disabled={isCapturing}
              onClick={handleOpenShare}
              className="px-3.5 py-1.5 rounded-lg bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 disabled:opacity-50 flex items-center gap-1.5"
            >
              <Share2 size={14} /> {isCapturing ? '캡처 중...' : '공유하기'}
            </button>
          </div>
        </header>

        <div className="relative z-50 border-t border-neutral-100">
          <SideToolbar />
        </div>
      </div>

      <div className="flex-1 flex min-h-0 relative z-0 isolate">
        <main
          ref={mainRef}
          onClick={() => {
            setEditingTextId(null);
            selectItem(null);
          }}
          className={`relative z-0 flex-1 min-w-0 p-6 flex items-center justify-center ${
            needsScroll ? 'overflow-auto' : 'overflow-hidden'
          }`}
        >
          <div
            style={{
              width: scaledWidth,
              height: scaledHeight,
            }}
            className="relative shrink-0"
          >
            <div
              ref={canvasRef}
              onClick={(e) => {
                e.stopPropagation();
                setEditingTextId(null);
              }}
              style={{
                width: canvasSize.width,
                height: canvasSize.height,
                backgroundColor: bgColor,
                transform: `scale(${effectiveScale})`,
                transformOrigin: 'top left',
              }}
              className="relative z-0 shadow-2xl rounded-sm overflow-hidden"
            >
              {items.map((item) => {
                const isSelected = item.id === selectedId;
                const isEditingText =
                  item.type === 'text' && editingTextId === item.id;

                return (
                  <div
                    key={item.id}
                    onPointerDown={(e) => handleItemPointerDown(e, item)}
                    onPointerMove={handleItemPointerMove}
                    onPointerUp={handleItemPointerUp}
                    onPointerCancel={handleItemPointerUp}
                    onDoubleClick={(e) => {
                      if (item.type !== 'text') return;
                      e.stopPropagation();
                      selectItem(item.id);
                      bringToFront(item.id);
                      setEditingTextId(item.id);
                    }}
                    style={{
                      transform: `translate(${item.x}px, ${item.y}px) rotate(${item.rotation}deg)`,
                      transformOrigin: 'center center',
                      width: item.width,
                      height: item.height,
                      zIndex: item.zIndex,
                    }}
                    className={`absolute top-0 left-0 select-none touch-none ${
                      isEditingText
                        ? 'cursor-text'
                        : 'cursor-grab active:cursor-grabbing'
                    } ${isSelected ? 'ring-2 ring-amber-600' : ''}`}
                  >
                    {item.type === 'image' && (
                      <img
                        src={item.src}
                        alt=""
                        draggable={false}
                        style={{ opacity: item.opacity ?? 1 }}
                        className="w-full h-full object-contain pointer-events-none"
                      />
                    )}

                    {item.type === 'text' &&
                      (isEditingText ? (
                        <textarea
                          autoFocus
                          value={item.text ?? ''}
                          onPointerDown={(e) => e.stopPropagation()}
                          onChange={(e) =>
                            updateItem(item.id, { text: e.target.value })
                          }
                          onBlur={() => setEditingTextId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.currentTarget.blur();
                            }
                          }}
                          style={{
                            fontFamily: item.fontFamily ?? "'Noto Sans KR', sans-serif",
                            fontSize: item.fontSize ?? DEFAULT_FONT_SIZE,
                            fontWeight: item.fontWeight ?? 400,
                            fontStyle: item.italic ? 'italic' : 'normal',
                            textDecoration: item.underline ? 'underline' : 'none',
                            lineHeight: getTextLineHeight(item.fontSize),
                            color: item.color ?? '#1f2937',
                            backgroundColor: item.textBackgroundColor === undefined
                              ? 'rgba(255,255,255,0.85)'
                              : item.textBackgroundColor,
                            borderRadius: item.textBackgroundColor && item.textBackgroundColor !== 'transparent' ? 6 : 0,
                            opacity: item.opacity ?? 1,
                          }}
                          className="w-full h-full resize-none overflow-hidden text-center outline-none rounded px-1.5 py-1"
                        />
                      ) : (
                        <div
                          style={{
                            fontFamily: item.fontFamily ?? "'Noto Sans KR', sans-serif",
                            fontSize: item.fontSize ?? DEFAULT_FONT_SIZE,
                            fontWeight: item.fontWeight ?? 400,
                            fontStyle: item.italic ? 'italic' : 'normal',
                            textDecoration: item.underline ? 'underline' : 'none',
                            lineHeight: getTextLineHeight(item.fontSize),
                            color: item.color ?? '#1f2937',
                            backgroundColor: item.textBackgroundColor ?? 'transparent',
                            borderRadius: item.textBackgroundColor && item.textBackgroundColor !== 'transparent' ? 6 : 0,
                            opacity: item.opacity ?? 1,
                          }}
                          className="w-full h-full flex items-center justify-center text-center whitespace-pre-wrap break-words overflow-hidden px-1.5"
                        >
                          <span
                            className="[box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
                            style={
                              item.highlightColor && item.highlightColor !== 'transparent'
                                ? {
                                    backgroundColor: item.highlightColor,
                                    padding: '0 0.1em',
                                    borderRadius: '0.12em',
                                  }
                                : undefined
                            }
                          >
                            {item.text}
                          </span>
                        </div>
                      ))}

                    {item.type === 'shape' && <ShapeRenderer item={item} />}

                    {isSelected && !isEditingText && (
                      <>
                        <button
                          type="button"
                          aria-label="회전"
                          onPointerDown={(e) => handleRotatePointerDown(e, item)}
                          className="absolute -top-9 left-1/2 -translate-x-1/2 w-7 h-7 rounded-full bg-white border-2 border-amber-600 text-amber-800 shadow flex items-center justify-center cursor-grab active:cursor-grabbing touch-none"
                        >
                          <RotateCw size={13} />
                        </button>

                        {RESIZE_HANDLES.map((itemHandle) => (
                          <button
                            key={itemHandle.handle}
                            type="button"
                            aria-label={itemHandle.label}
                            onPointerDown={(e) =>
                              handleResizePointerDown(e, item, itemHandle.handle)
                            }
                            className={`absolute bg-white border-2 border-amber-600 shadow touch-none ${itemHandle.className}`}
                          />
                        ))}
                      </>
                    )}
                  </div>
                );
              })}

              {showGuide && (
                <div
                  data-guide-overlay="true"
                  aria-hidden="true"
                  style={{
                    gridTemplateColumns: `repeat(${guideCols}, minmax(0, 1fr))`,
                    gridTemplateRows: `repeat(${guideRows}, minmax(0, 1fr))`,
                  }}
                  className="pointer-events-none absolute inset-0 z-40 grid"
                >
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const isLastCol = (idx + 1) % guideCols === 0;
                    const isLastRow = Math.floor(idx / guideCols) === guideRows - 1;

                    return (
                      <div
                        key={idx}
                        className={`${
                          !isLastCol ? 'border-r border-neutral-600/70' : ''
                        } ${!isLastRow ? 'border-b border-neutral-600/70' : ''}`}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      <FloatingItemMenu />
      <ImageCropModal />

      <ShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        previewDataUrl={previewDataUrl}
      />
    </div>
  );
};

export default App;