import type React from 'react';
import { useRef, useState } from 'react';
import {
  ImagePlus,
  Type,
  Shapes,
  RectangleHorizontal,
  RectangleVertical,
  Circle,
  Cloud,
  MessageSquare,
  Heart,
  Star,
  Clover,
} from 'lucide-react';
import { useBoardStore, DEFAULT_SHAPE_FILL } from '../../store/useBoardStore';
import type { ShapeKind } from '../../types/board';

interface ShapeOption {
  shapeType: ShapeKind;
  label: string;
  icon: React.ReactNode;
  width: number;
  height: number;
}

const SHAPE_OPTIONS: ShapeOption[] = [
  {
    shapeType: 'rect-h',
    label: '가로 사각형',
    icon: <RectangleHorizontal size={16} />,
    width: 180,
    height: 110,
  },
  {
    shapeType: 'rect-v',
    label: '세로 사각형',
    icon: <RectangleVertical size={16} />,
    width: 110,
    height: 180,
  },
  {
    shapeType: 'ellipse',
    label: '타원',
    icon: <Circle size={16} />,
    width: 140,
    height: 140,
  },
  {
    shapeType: 'thought',
    label: '생각 풍선',
    icon: <Cloud size={16} />,
    width: 160,
    height: 140,
  },
  {
    shapeType: 'speech',
    label: '말풍선',
    icon: <MessageSquare size={16} />,
    width: 170,
    height: 130,
  },
  {
    shapeType: 'heart',
    label: '하트',
    icon: <Heart size={16} />,
    width: 140,
    height: 130,
  },
  {
    shapeType: 'star',
    label: '별',
    icon: <Star size={16} />,
    width: 140,
    height: 140,
  },
  {
    shapeType: 'clover',
    label: '네잎클로버',
    icon: <Clover size={16} />,
    width: 140,
    height: 140,
  },
];

const SHAPE_COLORS = [
  DEFAULT_SHAPE_FILL,
  '#C89D7C',
  '#8FA382',
  '#7C93A6',
  '#262626',
  '#E5B567',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImageDimensions(src: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const baseWidth = 220;
      const ratio = img.naturalHeight / (img.naturalWidth || 1);
      resolve({
        width: baseWidth,
        height: Math.max(60, Math.round(baseWidth * ratio)),
      });
    };
    img.onerror = () => resolve({ width: 220, height: 220 });
    img.src = src;
  });
}

export const SideToolbar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { addItem } = useBoardStore();

  const [isShapePickerOpen, setIsShapePickerOpen] = useState(false);
  const [selectedFillColor, setSelectedFillColor] = useState(SHAPE_COLORS[0]);
  const [selectedStrokeColor, setSelectedStrokeColor] = useState('#262626');
  const [selectedStrokeWidth, setSelectedStrokeWidth] = useState(0);
  const [selectedOpacity, setSelectedOpacity] = useState(1);

  const handleUploadMultiple = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const results = await Promise.allSettled(files.map(readFileAsDataUrl));
    for (let idx = 0; idx < results.length; idx += 1) {
      const res = results[idx];
      if (res.status === 'fulfilled' && res.value) {
        const { width, height } = await loadImageDimensions(res.value);
        addItem({
          type: 'image',
          src: res.value,
          x: 100 + idx * 24,
          y: 100 + idx * 24,
          width,
          height,
          rotation: 0,
          opacity: 1,
        });
      }
    }
  };

  const handleAddText = () => {
    addItem({
      type: 'text',
      text: '목표를 적어보세요',
      x: 120,
      y: 120,
      width: 220,
      height: 80,
      rotation: 0,
      fontSize: 22,
      fontFamily: "'Noto Sans KR', sans-serif",
      fontWeight: 400,
      italic: false,
      underline: false,
      color: '#1f2937',
      highlightColor: 'transparent',
      opacity: 1,
    });
  };

  const handleAddShape = (opt: ShapeOption) => {
    addItem({
      type: 'shape',
      shapeType: opt.shapeType,
      x: 130,
      y: 130,
      width: opt.width,
      height: opt.height,
      rotation: 0,
      fillColor: selectedFillColor,
      strokeColor: selectedStrokeWidth > 0 ? selectedStrokeColor : 'transparent',
      strokeWidth: selectedStrokeWidth,
      opacity: selectedOpacity,
    });
  };

  return (
    <aside className="relative z-50 bg-white px-3 py-2 flex items-center gap-2 shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUploadMultiple}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="px-3 py-1.5 rounded-xl hover:bg-neutral-100 flex items-center gap-1.5 text-xs font-medium text-neutral-700"
      >
        <ImagePlus size={18} />
        사진
      </button>

      <button
        type="button"
        onClick={handleAddText}
        className="px-3 py-1.5 rounded-xl hover:bg-neutral-100 flex items-center gap-1.5 text-xs font-medium text-neutral-700"
      >
        <Type size={18} />
        텍스트
      </button>

      <button
        type="button"
        onClick={() => setIsShapePickerOpen((prev) => !prev)}
        className={`px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-medium ${
          isShapePickerOpen
            ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-300'
            : 'hover:bg-neutral-100 text-neutral-700'
        }`}
      >
        <Shapes size={18} />
        도형
      </button>

      {isShapePickerOpen && (
        <div className="fixed top-28 left-4 w-64 bg-white border border-neutral-200 rounded-2xl shadow-xl p-3.5 space-y-3 z-[60]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-800">도형 추가</span>
            <button
              type="button"
              onClick={() => setIsShapePickerOpen(false)}
              className="text-[11px] text-neutral-500 hover:text-neutral-800"
            >
              닫기
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {SHAPE_OPTIONS.map((opt) => (
              <button
                key={opt.shapeType}
                type="button"
                onClick={() => handleAddShape(opt)}
                className="flex items-center gap-2 px-2.5 py-2 rounded-xl border border-neutral-200 hover:bg-neutral-50 text-xs text-neutral-700"
              >
                {opt.icon}
                <span>{opt.label}</span>
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] text-neutral-500">채우기 색상</span>
            <div className="flex items-center gap-1.5">
              {SHAPE_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setSelectedFillColor(hex)}
                  style={{ backgroundColor: hex }}
                  className={`w-6 h-6 rounded-full border ${
                    selectedFillColor === hex
                      ? 'ring-2 ring-amber-600 border-white'
                      : 'border-neutral-200'
                  }`}
                />
              ))}
              <input
                type="color"
                value={selectedFillColor}
                onChange={(e) => setSelectedFillColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer border-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 items-center text-[11px] text-neutral-600">
            <label className="flex items-center justify-between gap-1">
              테두리
              <input
                type="color"
                value={
                  selectedStrokeColor === 'transparent' ? '#262626' : selectedStrokeColor
                }
                onChange={(e) => setSelectedStrokeColor(e.target.value)}
                className="w-6 h-6 rounded cursor-pointer border-0"
              />
            </label>
            <label className="flex items-center justify-between gap-1">
              두께
              <input
                type="number"
                min={0}
                max={16}
                value={selectedStrokeWidth}
                onChange={(e) =>
                  setSelectedStrokeWidth(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-14 border border-neutral-200 rounded px-1.5 py-0.5 text-xs bg-white"
              />
            </label>
          </div>

          <label className="flex items-center justify-between gap-2 text-[11px] text-neutral-600">
            <span>투명도</span>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={selectedOpacity}
              onChange={(e) => setSelectedOpacity(Number(e.target.value))}
              className="w-32 accent-amber-600"
            />
          </label>
        </div>
      )}
    </aside>
  );
};