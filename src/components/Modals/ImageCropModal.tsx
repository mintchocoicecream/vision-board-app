import React, { useEffect, useRef, useState } from 'react';
import { useBoardStore } from '../../store/useBoardStore';
import { X, Check, RotateCcw } from 'lucide-react';

export const ImageCropModal: React.FC = () => {
  const { items, selectedId, cropModalMode, setCropModalMode, updateItem } = useBoardStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [imgObj, setImgObj] = useState<HTMLImageElement | null>(null);

  const selectedItem = items.find((i) => i.id === selectedId);

  useEffect(() => {
    if (!selectedItem?.src || !cropModalMode) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = selectedItem.src;
    img.onload = () => setImgObj(img);
  }, [selectedItem, cropModalMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imgObj) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const maxDim = 420;
    const ratio = Math.min(maxDim / imgObj.width, maxDim / imgObj.height, 1);
    canvas.width = imgObj.width * ratio;
    canvas.height = imgObj.height * ratio;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(imgObj, 0, 0, canvas.width, canvas.height);

    // 사용자가 그린 영역 표시
    if (points.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#B45309';
      ctx.lineWidth = 3;
      ctx.setLineDash(cropModalMode === 'crop' ? [6, 4] : []);
      ctx.beginPath();
      if (cropModalMode === 'crop') {
        const start = points[0];
        const end = points[points.length - 1];
        ctx.rect(start.x, start.y, end.x - start.x, end.y - start.y);
      } else {
        ctx.moveTo(points[0].x, points[0].y);
        points.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.closePath();
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(180, 83, 9, 0.15)';
      ctx.fill();
      ctx.restore();
    }
  }, [imgObj, points, cropModalMode]);

  if (!cropModalMode || !selectedItem) return null;

  const getPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas || !imgObj || points.length < 2) return;

    const outCanvas = document.createElement('canvas');
    outCanvas.width = canvas.width;
    outCanvas.height = canvas.height;
    const ctx = outCanvas.getContext('2d')!;

    ctx.beginPath();
    if (cropModalMode === 'crop') {
      const s = points[0];
      const e = points[points.length - 1];
      const x = Math.min(s.x, e.x);
      const y = Math.min(s.y, e.y);
      const w = Math.abs(e.x - s.x);
      const h = Math.abs(e.y - s.y);
      outCanvas.width = Math.max(10, w);
      outCanvas.height = Math.max(10, h);
      ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);
    } else {
      // 자유 누끼 (스티커)
      ctx.moveTo(points[0].x, points[0].y);
      points.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(imgObj, 0, 0, canvas.width, canvas.height);
    }

    updateItem(selectedItem.id, { src: outCanvas.toDataURL('image/png') });
    setPoints([]);
    setCropModalMode(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-5 max-w-lg w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg">
            {cropModalMode === 'crop' ? '사진 크롭하기 (드래그)' : '스티커 만들기 (자유롭게 따라 그리기)'}
          </h3>
          <button onClick={() => setCropModalMode(null)} className="p-1 hover:bg-neutral-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <div className="flex justify-center bg-neutral-100 rounded-xl p-3 overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={(e) => {
              setIsDrawing(true);
              setPoints([getPos(e)]);
            }}
            onPointerMove={(e) => {
              if (!isDrawing) return;
              const p = getPos(e);
              setPoints((prev) => (cropModalMode === 'crop' ? [prev[0], p] : [...prev, p]));
            }}
            onPointerUp={() => setIsDrawing(false)}
            className="touch-none cursor-crosshair rounded shadow"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={() => setPoints([])}
            className="flex items-center gap-1 px-4 py-2 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-sm"
          >
            <RotateCcw size={16} /> 다시하기
          </button>
          <button
            onClick={handleApply}
            className="flex items-center gap-1 px-4 py-2 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-sm font-semibold"
          >
            <Check size={16} /> 적용하기
          </button>
        </div>
      </div>
    </div>
  );
};