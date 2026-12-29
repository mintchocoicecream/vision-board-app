import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { X, Check, RotateCcw } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';

interface RectBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Point {
  x: number;
  y: number;
}

const MIN_BOX_SIZE = 24;

export const ImageCropModal: React.FC = () => {
  const { items, selectedId, cropModalMode, setCropModalMode, updateItem } = useBoardStore();

  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [stageSize, setStageSize] = useState({ width: 360, height: 280 });
  const [imageRect, setImageRect] = useState<RectBox>({ x: 0, y: 0, width: 360, height: 280 });

  // 크롭 모드용 사각형
  const [cropBox, setCropBox] = useState<RectBox>({ x: 24, y: 24, width: 312, height: 232 });
  // 스티커 모드용 자유곡선 좌표
  const [lassoPoints, setLassoPoints] = useState<Point[]>([]);

  const rectDragRef = useRef<{
    startX: number;
    startY: number;
    current: RectBox;
  } | null>(null);

  const isDrawingLassoRef = useRef(false);
  const lassoRef = useRef<Point[]>([]);

  const selected = items.find((i) => i.id === selectedId);
  const isStickerMode = cropModalMode === 'sticker';

  const clampToImage = (rect: RectBox, bounds: RectBox): RectBox => {
    const width = Math.min(Math.max(rect.width, MIN_BOX_SIZE), bounds.width);
    const height = Math.min(Math.max(rect.height, MIN_BOX_SIZE), bounds.height);
    const x = Math.min(Math.max(rect.x, bounds.x), bounds.x + bounds.width - width);
    const y = Math.min(Math.max(rect.y, bounds.y), bounds.y + bounds.height - height);
    return { x, y, width, height };
  };

  useEffect(() => {
    if (!cropModalMode || !selected || selected.type !== 'image' || !selected.src) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;

      const maxW = 420;
      const maxH = 320;
      const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      const drawW = Math.max(120, Math.round(img.width * ratio));
      const drawH = Math.max(120, Math.round(img.height * ratio));

      const bounds: RectBox = { x: 0, y: 0, width: drawW, height: drawH };
      setStageSize({ width: drawW, height: drawH });
      setImageRect(bounds);

      const padX = Math.round(drawW * 0.1);
      const padY = Math.round(drawH * 0.1);
      setCropBox({
        x: padX,
        y: padY,
        width: Math.max(MIN_BOX_SIZE, drawW - padX * 2),
        height: Math.max(MIN_BOX_SIZE, drawH - padY * 2),
      });
      setLassoPoints([]);
      lassoRef.current = [];
    };
    img.src = selected.src;
  }, [cropModalMode, selected?.id, selected?.src]);

  if (!cropModalMode || !selected || selected.type !== 'image') return null;

  const getRelativePoint = (e: React.PointerEvent<HTMLDivElement>): Point => {
    const el = stageRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.min(Math.max(e.clientX - rect.left, 0), rect.width),
      y: Math.min(Math.max(e.clientY - rect.top, 0), rect.height),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getRelativePoint(e);

    if (isStickerMode) {
      isDrawingLassoRef.current = true;
      const nextPoints = [pt];
      lassoRef.current = nextPoints;
      setLassoPoints(nextPoints);
      return;
    }

    const initial: RectBox = { x: pt.x, y: pt.y, width: 0, height: 0 };
    rectDragRef.current = {
      startX: pt.x,
      startY: pt.y,
      current: initial,
    };
    setCropBox(initial);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getRelativePoint(e);

    if (isStickerMode) {
      if (!isDrawingLassoRef.current) return;
      const prev = lassoRef.current[lassoRef.current.length - 1];
      if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 3) return;

      const nextPoints = [...lassoRef.current, pt];
      lassoRef.current = nextPoints;
      setLassoPoints(nextPoints);
      return;
    }

    const drag = rectDragRef.current;
    if (!drag) return;

    const x = Math.min(drag.startX, pt.x);
    const y = Math.min(drag.startY, pt.y);
    const width = Math.abs(pt.x - drag.startX);
    const height = Math.abs(pt.y - drag.startY);

    const next = clampToImage({ x, y, width, height }, imageRect);
    drag.current = next;
    setCropBox(next);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (isStickerMode) {
      isDrawingLassoRef.current = false;
      return;
    }

    const drag = rectDragRef.current;
    if (!drag) return;

    if (drag.current.width < MIN_BOX_SIZE || drag.current.height < MIN_BOX_SIZE) {
      setCropBox(imageRect);
    }
    rectDragRef.current = null;
  };

  const handleReset = () => {
    if (isStickerMode) {
      lassoRef.current = [];
      setLassoPoints([]);
      return;
    }
    setCropBox(imageRect);
  };

  const buildSvgPath = (pts: Point[]) => {
    if (pts.length === 0) return '';
    return pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
  };

  const traceCanvasPath = (ctx: CanvasRenderingContext2D, pts: Point[], scaleX: number, scaleY: number, offsetX: number, offsetY: number) => {
    if (pts.length === 0) return;
    ctx.beginPath();
    pts.forEach((p, idx) => {
      const px = p.x * scaleX + offsetX;
      const py = p.y * scaleY + offsetY;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
  };

  const handleApply = () => {
    const img = imgRef.current;
    if (!img || imageRect.width <= 0 || imageRect.height <= 0) return;

    const scaleX = img.width / imageRect.width;
    const scaleY = img.height / imageRect.height;

    if (isStickerMode) {
      if (lassoPoints.length < 3) {
        alert('스티커로 자를 모양을 손가락이나 마우스로 한 바퀴 그려주세요.');
        return;
      }

      const xs = lassoPoints.map((p) => p.x);
      const ys = lassoPoints.map((p) => p.y);
      const minX = Math.max(0, Math.min(...xs));
      const minY = Math.max(0, Math.min(...ys));
      const maxX = Math.min(imageRect.width, Math.max(...xs));
      const maxY = Math.min(imageRect.height, Math.max(...ys));

      const boxW = Math.max(12, maxX - minX);
      const boxH = Math.max(12, maxY - minY);

      const srcX = Math.round(minX * scaleX);
      const srcY = Math.round(minY * scaleY);
      const srcW = Math.max(1, Math.round(boxW * scaleX));
      const srcH = Math.max(1, Math.round(boxH * scaleY));

      const stickerPadding = 28;
      const strokeWidth = Math.max(10, Math.round(Math.min(srcW, srcH) * 0.05));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = srcW + stickerPadding * 2;
      outCanvas.height = srcH + stickerPadding * 2;
      const ctx = outCanvas.getContext('2d');
      if (!ctx) return;

      const shiftedPoints = lassoPoints.map((p) => ({
        x: (p.x - minX) * scaleX + stickerPadding,
        y: (p.y - minY) * scaleY + stickerPadding,
      }));

      // 1. 바깥 스티커 흰색 테두리 + 그림자
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = strokeWidth;
      ctx.strokeStyle = '#ffffff';
      ctx.fillStyle = '#ffffff';
      traceCanvasPath(ctx, shiftedPoints, 1, 1, 0, 0);
      ctx.stroke();
      ctx.fill();
      ctx.restore();

      // 2. 자유곡선 내부에만 원본 이미지 클리핑
      ctx.save();
      traceCanvasPath(ctx, shiftedPoints, 1, 1, 0, 0);
      ctx.clip();
      ctx.drawImage(
        img,
        srcX,
        srcY,
        srcW,
        srcH,
        stickerPadding,
        stickerPadding,
        srcW,
        srcH
      );
      ctx.restore();

      // 3. 경계선 마감
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(4, Math.round(strokeWidth * 0.35));
      ctx.strokeStyle = '#ffffff';
      traceCanvasPath(ctx, shiftedPoints, 1, 1, 0, 0);
      ctx.stroke();
      ctx.restore();

      const aspect = outCanvas.width / outCanvas.height;
      const nextHeight = Math.max(60, Math.round(selected.width / aspect));

      updateItem(selected.id, {
        src: outCanvas.toDataURL('image/png'),
        height: nextHeight,
      });
      setCropModalMode(null);
      return;
    }

    // 사각형 크롭 모드
    const sx = Math.max(0, Math.round(cropBox.x * scaleX));
    const sy = Math.max(0, Math.round(cropBox.y * scaleY));
    const sw = Math.max(1, Math.round(cropBox.width * scaleX));
    const sh = Math.max(1, Math.round(cropBox.height * scaleY));

    const outCanvas = document.createElement('canvas');
    outCanvas.width = sw;
    outCanvas.height = sh;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);

    const aspect = outCanvas.width / outCanvas.height;
    const nextHeight = Math.max(60, Math.round(selected.width / aspect));

    updateItem(selected.id, {
      src: outCanvas.toDataURL('image/png'),
      height: nextHeight,
    });
    setCropModalMode(null);
  };

  const lassoPathD = buildSvgPath(lassoPoints);

  return (
    <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">
              {isStickerMode ? '자유곡선 스티커 만들기' : '사각형 드래그로 크롭'}
            </h2>
            <p className="text-xs text-neutral-500">
              {isStickerMode
                ? '마우스나 손가락으로 원하는 모양을 한 바퀴 그려서 자르세요.'
                : '사진 위에서 원하는 영역을 사각형으로 드래그하세요.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCropModalMode(null)}
            className="p-1.5 rounded-lg hover:bg-neutral-100"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex justify-center bg-neutral-900/5 rounded-xl p-4">
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            style={{ width: stageSize.width, height: stageSize.height }}
            className="relative select-none touch-none cursor-crosshair overflow-hidden rounded-lg bg-neutral-200"
          >
            <img
              src={selected.src}
              alt="편집 대상"
              draggable={false}
              className="w-full h-full object-fill pointer-events-none opacity-45"
            />

            {isStickerMode ? (
              lassoPoints.length > 0 && (
                <svg
                  width={stageSize.width}
                  height={stageSize.height}
                  viewBox={`0 0 ${stageSize.width} ${stageSize.height}`}
                  className="absolute inset-0 pointer-events-none"
                >
                  <defs>
                    <clipPath id="sticker-lasso-clip">
                      <path d={lassoPathD} />
                    </clipPath>
                  </defs>
                  <image
                    href={selected.src}
                    width={stageSize.width}
                    height={stageSize.height}
                    preserveAspectRatio="none"
                    clipPath="url(#sticker-lasso-clip)"
                  />
                  <path
                    d={lassoPathD}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth={3}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                  <path
                    d={lassoPathD}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    strokeLinejoin="round"
                  />
                </svg>
              )
            ) : (
              <div
                style={{
                  left: cropBox.x,
                  top: cropBox.y,
                  width: cropBox.width,
                  height: cropBox.height,
                  backgroundImage: `url(${selected.src})`,
                  backgroundSize: `${stageSize.width}px ${stageSize.height}px`,
                  backgroundPosition: `-${cropBox.x}px -${cropBox.y}px`,
                }}
                className="absolute pointer-events-none border-2 border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] ring-1 ring-amber-500"
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-2 rounded-xl border border-neutral-200 text-xs font-medium hover:bg-neutral-50 flex items-center gap-1.5"
          >
            <RotateCcw size={14} /> {isStickerMode ? '선 지우기' : '전체 선택'}
          </button>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCropModalMode(null)}
              className="px-3.5 py-2 rounded-xl border border-neutral-200 text-xs font-medium hover:bg-neutral-50"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-4 py-2 rounded-xl bg-neutral-900 text-white text-xs font-medium hover:bg-neutral-800 flex items-center gap-1.5"
            >
              <Check size={14} /> 적용하기
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};