import React, { useRef } from 'react';
import type { BoardItem } from '../../types/board';
import { useBoardStore } from '../../store/useBoardStore';
import { ShapeSVG } from '../common/ShapeSVG';

interface Props {
  item: BoardItem;
  scale: number;
}

export const CanvasItemWrapper: React.FC<Props> = ({ item, scale }) => {
  const { selectedId, selectItem, updateItem } = useBoardStore();
  const isSelected = selectedId === item.id;
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; origW: number; origH: number } | null>(null);

  // 이동 (드래그)
  const handleMoveStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    selectItem(item.id);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);

    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
    };
  };

  const handleMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = (e.clientX - dragRef.current.startX) / scale;
    const dy = (e.clientY - dragRef.current.startY) / scale;
    updateItem(item.id, {
      x: dragRef.current.origX + dx,
      y: dragRef.current.origY + dy,
    });
  };

  const handleMoveEnd = () => {
    dragRef.current = null;
  };

  // 크기 조절 (리사이즈 핸들)
  const handleResizeStart = (e: React.PointerEvent) => {
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: item.x,
      origY: item.y,
      origW: item.width,
      origH: item.height,
    };
  };

  const handleResize = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    e.stopPropagation();
    const dx = (e.clientX - dragRef.current.startX) / scale;
    const dy = (e.clientY - dragRef.current.startY) / scale;
    const newW = Math.max(40, dragRef.current.origW + dx);
    const newH = Math.max(30, dragRef.current.origH + dy);
    updateItem(item.id, { width: newW, height: newH });
  };

  return (
    <div
      onPointerDown={handleMoveStart}
      onPointerMove={handleMove}
      onPointerUp={handleMoveEnd}
      style={{
        position: 'absolute',
        left: item.x,
        top: item.y,
        width: item.width,
        height: item.height,
        zIndex: item.zIndex,
        touchAction: 'none',
      }}
      className={`group cursor-move ${isSelected ? 'ring-2 ring-amber-700' : ''}`}
    >
      {item.type === 'image' && item.src && (
        <img
          src={item.src}
          alt=""
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      )}

      {item.type === 'text' && (
        <div
          contentEditable={isSelected}
          suppressContentEditableWarning
          onBlur={(e) => updateItem(item.id, { text: e.currentTarget.innerText })}
          style={{
            fontFamily: item.fontFamily ?? "'Noto Sans KR', sans-serif",
            fontSize: `${item.fontSize || 28}px`,
            fontWeight: item.fontWeight ?? 400,
            fontStyle: item.italic ? 'italic' : 'normal',
            textDecoration: item.underline ? 'underline' : 'none',
            color: item.color || '#222222',
            backgroundColor: item.textBackgroundColor ?? 'transparent',
            borderRadius: item.textBackgroundColor && item.textBackgroundColor !== 'transparent' ? 6 : 0,
            lineHeight: 1.25,
          }}
          className="w-full h-full flex items-center justify-center text-center outline-none break-words whitespace-pre-wrap"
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
      )}

      {item.type === 'shape' && item.shapeType && (
        <ShapeSVG type={item.shapeType} color={item.fillColor || '#D7C0AE'} />
      )}

      {/* 선택 시 우측 하단 리사이즈 핸들 */}
      {isSelected && (
        <div
          onPointerDown={handleResizeStart}
          onPointerMove={handleResize}
          onPointerUp={handleMoveEnd}
          className="absolute -right-2.5 -bottom-2.5 w-5 h-5 bg-white border-2 border-amber-700 rounded-full cursor-nwse-resize shadow-md"
          title="크기 조절"
        />
      )}
    </div>
  );
};