import React, { useRef } from 'react';
import { ImagePlus, Type, Shapes } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import type { ShapeType } from '../../types/board';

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

  const handleUploadMultiple = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    files.forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = () => {
        addItem({
          type: 'image',
          src: reader.result as string,
          x: 40 + idx * 20,
          y: 40 + idx * 20,
          width: 180,
          height: 180,
          rotation: 0,
        });
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  return (
    <aside className="w-20 md:w-24 bg-white border-r border-neutral-200 flex flex-col items-center py-4 gap-4 overflow-y-auto z-10">
      <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={handleUploadMultiple} />

      <button
        onClick={() => fileInputRef.current?.click()}
        className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-neutral-100 w-16 text-xs"
      >
        <ImagePlus size={22} className="text-amber-800" />
        <span>사진 추가</span>
      </button>

      <button
        onClick={() =>
          addItem({
            type: 'text',
            text: '원하는 문구 입력',
            x: 60,
            y: 120,
            width: 240,
            height: 60,
            rotation: 0,
            fontFamily: "'Noto Sans KR', sans-serif",
            fontSize: 28,
            color: '#222222',
          })
        }
        className="flex flex-col items-center gap-1 p-2 rounded-xl hover:bg-neutral-100 w-16 text-xs"
      >
        <Type size={22} className="text-amber-800" />
        <span>문구 추가</span>
      </button>

      <div className="w-10 h-px bg-neutral-200" />
      <div className="flex flex-col items-center gap-1 text-[10px] text-neutral-500">
        <Shapes size={16} />
        <span>도형</span>
      </div>

      <div className="flex flex-col gap-1.5 w-full px-2">
        {SHAPES.map((s) => (
          <button
            key={s.type}
            onClick={() =>
              addItem({
                type: 'shape',
                shapeType: s.type,
                x: 80,
                y: 180,
                width: s.w,
                height: s.h,
                rotation: 0,
                fillColor: '#D7C0AE',
              })
            }
            className="text-[11px] py-1.5 px-1 rounded-lg bg-neutral-50 hover:bg-amber-50 border border-neutral-200 truncate"
          >
            {s.label}
          </button>
        ))}
      </div>
    </aside>
  );
};