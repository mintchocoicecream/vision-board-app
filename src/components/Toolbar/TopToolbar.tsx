import React from 'react';
import { Download, Share2 } from 'lucide-react';
import { toPng } from 'html-to-image';
import { useBoardStore } from '../../store/useBoardStore';
import { CANVAS_PRESETS } from '../../constants/canvasSizes';

interface Props {
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onOpenShare: (dataUrl: string) => void;
}

export const TopToolbar: React.FC<Props> = ({ canvasRef, onOpenShare }) => {
  const { canvasSize, setCanvasSize, bgColor, setBgColor, selectItem } = useBoardStore();

  const handleExport = async (mode: 'download' | 'share') => {
    if (!canvasRef.current) return;
    selectItem(null); // 선택 테두리 제거
    await new Promise((r) => setTimeout(r, 100));
    const dataUrl = await toPng(canvasRef.current, { pixelRatio: 2 });

    if (mode === 'download') {
      const link = document.createElement('a');
      link.download = `vision-board-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
    } else {
      onOpenShare(dataUrl);
    }
  };

  return (
    <header className="h-14 bg-white border-b border-neutral-200 px-4 flex items-center justify-between gap-4 z-20">
      <div className="flex items-center gap-3 overflow-x-auto">
        <span className="font-bold text-amber-900 whitespace-nowrap">Vision Board</span>
        <select
          value={canvasSize.id}
          onChange={(e) => {
            const preset = CANVAS_PRESETS.find((p) => p.id === e.target.value);
            if (preset) setCanvasSize(preset);
          }}
          className="text-sm border rounded-lg px-2 py-1.5 bg-neutral-50"
        >
          {CANVAS_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>{p.label}</option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 text-sm text-neutral-600 whitespace-nowrap">
          배경색
          <input
            type="color"
            value={bgColor}
            onChange={(e) => setBgColor(e.target.value)}
            className="w-7 h-7 rounded cursor-pointer border-0"
          />
        </label>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => handleExport('download')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-800 hover:bg-amber-900 text-white text-sm font-medium"
        >
          <Download size={16} /> 저장하기
        </button>
        <button
          onClick={() => handleExport('share')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-900 text-white text-sm font-medium"
        >
          <Share2 size={16} /> 공유하기
        </button>
      </div>
    </header>
  );
};