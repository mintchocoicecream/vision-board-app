import React, { useEffect, useState } from 'react';
import { useBoardStore } from '../../store/useBoardStore';
import { CanvasItemWrapper } from './CanvasItemWrapper';

interface Props {
  canvasRef: React.RefObject<HTMLDivElement | null>;
}

export const BoardCanvas: React.FC<Props> = ({ canvasRef }) => {
  const { canvasSize, bgColor, items, selectItem } = useBoardStore();
  const [scale, setScale] = useState(1);

  // 화면 크기에 맞게 캔버스 자동 축소/맞춤
  useEffect(() => {
    const updateScale = () => {
      const maxW = window.innerWidth - 100;
      const maxH = window.innerHeight - 160;
      const s = Math.min(maxW / canvasSize.width, maxH / canvasSize.height, 1);
      setScale(Math.max(0.25, s));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [canvasSize]);

  return (
    <div
      className="flex-1 flex items-center justify-center overflow-auto bg-neutral-200/70 p-6"
      onPointerDown={() => selectItem(null)}
    >
      <div
        style={{
          width: canvasSize.width * scale,
          height: canvasSize.height * scale,
        }}
        className="relative shadow-2xl transition-all duration-200"
      >
        <div
          ref={canvasRef}
          style={{
            width: canvasSize.width,
            height: canvasSize.height,
            backgroundColor: bgColor,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
          className="relative overflow-hidden"
        >
          {items.map((item) => (
            <CanvasItemWrapper key={item.id} item={item} scale={scale} />
          ))}
        </div>
      </div>
    </div>
  );
};