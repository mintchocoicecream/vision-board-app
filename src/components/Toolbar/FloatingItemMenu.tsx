import type React from 'react';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { RefreshCw, Crop, Scissors, Trash2, ArrowUpToLine, ArrowDownToLine } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { uploadBoardAsset } from '../../services/boardService';
import { FONT_OPTIONS } from '../../constants/fonts';

export const FloatingItemMenu: React.FC = () => {
  const { items, selectedId, updateItem, removeItem, bringToFront, sendToBack, setCropModalMode } = useBoardStore();
  const [isReplacing, setIsReplacing] = useState(false);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const selected = items.find((i) => i.id === selectedId);
  if (!selected) return null;

  const handleReplaceImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsReplacing(true);
    try {
      const publicUrl = await uploadBoardAsset(file, 'uploads');
      updateItem(selected.id, { src: publicUrl });
    } catch {
      alert('사진 교체 업로드에 실패했습니다. 버킷 설정과 파일 형식을 확인해 주세요.');
    } finally {
      setIsReplacing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-white/95 backdrop-blur border border-neutral-200 shadow-xl rounded-2xl px-4 py-2 flex items-center gap-3 flex-wrap justify-center max-w-[95vw]">
      {selected.type === 'image' && (
        <>
          <input ref={replaceInputRef} type="file" accept="image/*" hidden onChange={handleReplaceImage} />
          <button
            type="button"
            disabled={isReplacing}
            onClick={() => replaceInputRef.current?.click()}
            className="flex items-center gap-1 text-xs font-medium hover:text-amber-800 disabled:opacity-50"
          >
            <RefreshCw size={15} className={isReplacing ? 'animate-spin' : ''} />
            {isReplacing ? '업로드 중...' : '사진바꾸기'}
          </button>
          <button type="button" onClick={() => setCropModalMode('crop')} className="flex items-center gap-1 text-xs font-medium hover:text-amber-800">
            <Crop size={15} /> 크롭하기
          </button>
          <button type="button" onClick={() => setCropModalMode('sticker')} className="flex items-center gap-1 text-xs font-medium hover:text-amber-800">
            <Scissors size={15} /> 스티커 만들기
          </button>
        </>
      )}

      {selected.type === 'text' && (
        <>
          <select
            value={selected.fontFamily}
            onChange={(e) => updateItem(selected.id, { fontFamily: e.target.value })}
            className="text-xs border rounded px-2 py-1"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>{f.label}</option>
            ))}
          </select>
          <input
            type="number"
            min={12}
            max={120}
            value={selected.fontSize || 28}
            onChange={(e) => updateItem(selected.id, { fontSize: Number(e.target.value) })}
            className="w-14 text-xs border rounded px-1.5 py-1"
          />
          <input
            type="color"
            value={selected.color || '#222222'}
            onChange={(e) => updateItem(selected.id, { color: e.target.value })}
            className="w-6 h-6 rounded border-0 cursor-pointer"
          />
        </>
      )}

      {selected.type === 'shape' && (
        <label className="flex items-center gap-1.5 text-xs">
          도형 색상
          <input
            type="color"
            value={selected.fillColor || '#D7C0AE'}
            onChange={(e) => updateItem(selected.id, { fillColor: e.target.value })}
            className="w-6 h-6 rounded border-0 cursor-pointer"
          />
        </label>
      )}

      <div className="h-4 w-px bg-neutral-200" />
      <button type="button" onClick={() => bringToFront(selected.id)} title="맨 앞으로" className="hover:text-amber-800">
        <ArrowUpToLine size={15} />
      </button>
      <button type="button" onClick={() => sendToBack(selected.id)} title="맨 뒤로" className="hover:text-amber-800">
        <ArrowDownToLine size={15} />
      </button>
      <button type="button" onClick={() => removeItem(selected.id)} className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700">
        <Trash2 size={15} /> 삭제
      </button>
    </div>
  );
};