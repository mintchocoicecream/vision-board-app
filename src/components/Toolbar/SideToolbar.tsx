import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ImagePlus, Type, Shapes, Loader2 } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { uploadBoardAsset } from '../../services/boardService';
import type { ShapeType } from '../../types/board';
import { ShapeSVG } from '../common/ShapeSVG';

const SHAPES: { type: ShapeType; label: string; w: number; h: number }[] = [
  { type: 'rect-h', label: '직사각형', w: 180, h: 110 },
  { type: 'rect-v', label: '세로 사각', w: 110, h: 180 },
  { type: 'ellipse', label: '타원', w: 130, h: 130 },
  { type: 'thought', label: '생각구름', w: 150, h: 130 },
  { type: 'speech', label: '말풍선', w: 150, h: 120 },
  { type: 'heart', label: '하트', w: 120, h: 120 },
  { type: 'star', label: '별', w: 120, h: 120 },
  { type: 'clover', label: '네잎클로버', w: 120, h: 120 },
];

export const SideToolbar: React.FC = () => {
  const { addItem } = useBoardStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [showShapes, setShowShapes] = useState(false);

  const handleUploadMultiple = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    setIsUploading(true);
    try {
      const results = await Promise.allSettled(
        files.map((file) => uploadBoardAsset(file, 'uploads'))
      );

      let successCount = 0;
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          addItem({
            type: 'image',
            src: res.value,
            x: 120 + idx * 28,
            y: 120 + idx * 28,
            width: 220,
            height: 220,
            rotation: 0,
          });
          successCount += 1;
        }
      });

      if (successCount < files.length) {
        alert('일부 이미지 업로드에 실패했습니다. 버킷 권한과 파일 형식을 확인해 주세요.');
      }
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleAddText = () => {
    addItem({
      type: 'text',
      text: '목표를 적어보세요',
      fontFamily: 'Pretendard, sans-serif',
      fontSize: 28,
      color: '#222222',
      x: 180,
      y: 180,
      width: 260,
      height: 80,
      rotation: 0,
    });
  };

  const handleAddShape = (shapeType: ShapeType) => {
    addItem({
      type: 'shape',
      shapeType,
      fillColor: '#D7C0AE',
      x: 200,
      y: 200,
      width: 160,
      height: 160,
      rotation: 0,
    });
    setShowShapes(false);
  };

  return (
    <aside className="relative w-20 bg-white border-r border-neutral-200 flex flex-col items-center py-4 gap-3 z-20">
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
        disabled={isUploading}
        onClick={() => fileInputRef.current?.click()}
        className="w-14 py-2.5 rounded-xl flex flex-col items-center gap-1 text-neutral-700 hover:bg-neutral-100 disabled:opacity-50"
      >
        {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ImagePlus className="w-5 h-5" />}
        <span className="text-[11px]">{isUploading ? '업로드' : '사진'}</span>
      </button>

      <button
        type="button"
        onClick={handleAddText}
        className="w-14 py-2.5 rounded-xl flex flex-col items-center gap-1 text-neutral-700 hover:bg-neutral-100"
      >
        <Type className="w-5 h-5" />
        <span className="text-[11px]">텍스트</span>
      </button>

      <button
        type="button"
        onClick={() => setShowShapes((prev) => !prev)}
        className="w-14 py-2.5 rounded-xl flex flex-col items-center gap-1 text-neutral-700 hover:bg-neutral-100"
      >
        <Shapes className="w-5 h-5" />
        <span className="text-[11px]">도형</span>
      </button>

      {showShapes && (
        <div className="absolute left-22 top-28 w-56 p-3 bg-white border border-neutral-200 rounded-2xl shadow-xl grid grid-cols-4 gap-2">
          {SHAPES.map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => handleAddShape(opt.type)}
              title={opt.label}
              className="aspect-square p-1.5 rounded-lg hover:bg-neutral-100 flex items-center justify-center"
            >
              <ShapeSVG type={opt.type} color="#D7C0AE" />
            </button>
          ))}
        </div>
      )}
    </aside>
  );
};