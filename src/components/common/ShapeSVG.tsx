import React from 'react';
import type { ShapeKind } from '../../types/board';

interface Props {
  type: ShapeKind;
  color: string;
  strokeColor?: string;
  strokeWidth?: number;
  opacity?: number;
  className?: string;
}

const BASE_CLASS = 'w-full h-full overflow-visible pointer-events-none select-none';

export const ShapeSVG: React.FC<Props> = ({
  type,
  color,
  strokeColor,
  strokeWidth = 0,
  opacity = 1,
  className = '',
}) => {
  const stroke = strokeWidth > 0 ? strokeColor || color : 'none';
  const strokeProps = {
    stroke,
    strokeWidth,
    strokeLinejoin: 'round' as const,
  };

  switch (type) {
    case 'rect-h':
    case 'rect-v':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <rect x="2" y="2" width="96" height="96" rx="8" fill={color} {...strokeProps} />
        </svg>
      );
    case 'ellipse':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <ellipse cx="50" cy="50" rx="48" ry="48" fill={color} {...strokeProps} />
        </svg>
      );
    case 'thought':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <path
            d="M25,65 C10,65 5,45 18,35 C18,20 35,12 48,20 C58,10 80,15 82,32 C95,38 92,62 78,65 C75,78 52,80 42,72 C35,76 26,72 25,65 Z"
            fill={color}
            {...strokeProps}
          />
          <circle cx="24" cy="82" r="5" fill={color} {...strokeProps} />
          <circle cx="15" cy="91" r="3" fill={color} {...strokeProps} />
        </svg>
      );
    case 'speech':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <path
            d="M12,10 H88 C94,10 98,14 98,20 V68 C98,74 94,78 88,78 H42 L20,95 V78 H12 C6,78 2,74 2,68 V20 C2,14 6,10 12,10 Z"
            fill={color}
            {...strokeProps}
          />
        </svg>
      );
    case 'heart':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <path
            d="M50,88 C50,88 10,62 10,33 C10,18 22,10 34,10 C42,10 47,16 50,22 C53,16 58,10 66,10 C78,10 90,18 90,33 C90,62 50,88 50,88 Z"
            fill={color}
            {...strokeProps}
          />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" style={{ opacity }} className={`${BASE_CLASS} ${className}`}>
          <polygon
            points="50,5 63,35 95,38 71,60 78,92 50,75 22,92 29,60 5,38 37,35"
            fill={color}
            {...strokeProps}
          />
        </svg>
      );
    case 'clover':
      return (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="xMidYMid meet"
          style={{ opacity }}
          className={`${BASE_CLASS} ${className}`}
        >
          {/* 줄기 */}
          <path
            d="M50,56 Q52,80 45,95"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />

          {/* 가운데 구멍 없이 채워진 네잎클로버 */}
          <g fill={color} {...strokeProps}>
            {/* 중심 빈틈을 메우는 코어 */}
            <circle cx="50" cy="48" r="14" stroke="none" />
            {/* 4개의 잎 (중심을 살짝 안쪽으로 당겨 겹침 확보) */}
            <circle cx="36" cy="36" r="17" />
            <circle cx="64" cy="36" r="17" />
            <circle cx="36" cy="60" r="17" />
            <circle cx="64" cy="60" r="17" />
          </g>
        </svg>
      );
    default:
      return null;
  }
};