import type React from 'react';
import type { BoardItem, ShapeKind } from '../../types/board';
import { ShapeSVG } from '../common/ShapeSVG';

interface ShapeRendererProps {
  item: BoardItem;
  className?: string;
}

const DEFAULT_SHAPE_KIND: ShapeKind = 'rect-h';
const DEFAULT_SHAPE_COLOR = '#D7C0AE';

const normalizeShapeKind = (kind?: string): ShapeKind => {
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

export const ShapeRenderer: React.FC<ShapeRendererProps> = ({
  item,
  className = '',
}) => {
  if (item.type !== 'shape') return null;

  const shapeType = normalizeShapeKind(item.shapeType);
  const color = item.fillColor ?? DEFAULT_SHAPE_COLOR;
  const strokeWidth = item.strokeWidth ?? 0;
  const strokeColor =
    strokeWidth > 0 ? item.strokeColor ?? 'transparent' : undefined;
  const opacity = item.opacity ?? 1;

  return (
    <ShapeSVG
      type={shapeType}
      color={color}
      strokeColor={strokeColor}
      strokeWidth={strokeWidth}
      opacity={opacity}
      className={className}
    />
  );
};

export default ShapeRenderer;