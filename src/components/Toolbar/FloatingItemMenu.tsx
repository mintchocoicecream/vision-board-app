import type React from 'react';
import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  RefreshCw,
  Crop,
  Scissors,
  Trash2,
  ArrowUpToLine,
  ArrowDownToLine,
  Bold,
  Italic,
  Underline,
  ChevronDown,
  Check,
} from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { FONT_OPTIONS } from '../../constants/fonts';

const TEXT_BUTTON =
  'inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-xs transition-colors';
const activeTextButton = 'border-amber-400 bg-amber-50 text-amber-900';
const inactiveTextButton = 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50';

const FONT_GROUPS = [
  { category: 'Korean', label: '한국어 폰트' },
  { category: 'English', label: '영문 폰트' },
  { category: 'Display', label: '디스플레이 폰트' },
] as const;

const isHexColor = (value?: string) => !!value && /^#[0-9a-fA-F]{6}$/.test(value);

export const FloatingItemMenu: React.FC = () => {
  const {
    items,
    selectedId,
    updateItem,
    removeItem,
    bringToFront,
    sendToBack,
    setCropModalMode,
  } = useBoardStore();
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [isFontPickerOpen, setIsFontPickerOpen] = useState(false);

  const selected = items.find((i) => i.id === selectedId);
  if (!selected) return null;

  const handleReplaceImage = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      updateItem(selected.id, { src: String(reader.result ?? '') });
      e.target.value = '';
    };
    reader.readAsDataURL(file);
  };

  const toggleTextStyle = (key: 'bold' | 'italic' | 'underline') => {
    if (selected.type !== 'text') return;

    if (key === 'bold') {
      const isBold = selected.fontWeight === 'bold' ||
        (typeof selected.fontWeight === 'number' && selected.fontWeight >= 600);
      updateItem(selected.id, { fontWeight: isBold ? 400 : 700 });
      return;
    }

    updateItem(selected.id, { [key]: !selected[key] });
  };

  const selectedFont = FONT_OPTIONS.find((font) => font.value === selected.fontFamily) ?? FONT_OPTIONS[0];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-white/95 backdrop-blur border border-neutral-200 shadow-xl rounded-2xl px-4 py-2 flex items-center gap-2 flex-wrap justify-center max-w-[95vw]">
      {selected.type === 'image' && (
        <>
          <input ref={replaceInputRef} type="file" accept="image/*" hidden onChange={handleReplaceImage} />
          <button
            type="button"
            onClick={() => replaceInputRef.current?.click()}
            className="flex items-center gap-1 text-xs font-medium hover:text-amber-800"
          >
            <RefreshCw size={15} /> 사진바꾸기
          </button>
          <button
            type="button"
            onClick={() => setCropModalMode('crop')}
            className="flex items-center gap-1 text-xs font-medium hover:text-amber-800"
          >
            <Crop size={15} /> 크롭하기
          </button>
          <button
            type="button"
            onClick={() => setCropModalMode('sticker')}
            className="flex items-center gap-1 text-xs font-medium hover:text-amber-800"
          >
            <Scissors size={15} /> 스티커 만들기
          </button>
        </>
      )}

      {selected.type === 'text' && (
        <>
          <div className="relative">
            <button
              type="button"
              aria-label="글꼴 미리보기 및 선택"
              aria-expanded={isFontPickerOpen}
              onClick={() => setIsFontPickerOpen((open) => !open)}
              className="flex items-center gap-2 max-w-56 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-left hover:bg-neutral-50"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] leading-tight text-neutral-500">{selectedFont.label}</span>
                <span className="block truncate text-base leading-tight text-neutral-900" style={{ fontFamily: selectedFont.value }}>
                  Dream Big · 2027
                </span>
              </span>
              <ChevronDown size={14} className="shrink-0 text-neutral-500" />
            </button>

            {isFontPickerOpen && (
              <div className="absolute bottom-full left-0 z-[100] mb-2 w-[min(370px,calc(100vw-28px))] max-h-[min(62vh,440px)] overflow-y-auto rounded-2xl border border-neutral-200 bg-white p-2 shadow-2xl">
                <div className="sticky top-0 z-10 mb-1 flex items-center justify-between rounded-lg bg-white px-2 py-1.5">
                  <div>
                    <p className="text-xs font-semibold text-neutral-900">폰트 선택</p>
                    <p className="text-[10px] text-neutral-500">글꼴 모양을 미리 보고 선택하세요.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFontPickerOpen(false)}
                    aria-label="폰트 목록 닫기"
                    className="rounded-md px-2 py-1 text-xs text-neutral-500 hover:bg-neutral-100"
                  >
                    닫기
                  </button>
                </div>

                {FONT_GROUPS.map((group) => {
                  const groupFonts = FONT_OPTIONS.filter((font) => font.category === group.category);
                  if (groupFonts.length === 0) return null;

                  return (
                    <section key={group.category} className="mb-2 last:mb-0">
                      <h3 className="sticky top-12 z-[1] border-b border-neutral-100 bg-white px-2 py-1.5 text-[10px] font-semibold tracking-wide text-neutral-500">
                        {group.label}
                      </h3>
                      <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                        {groupFonts.map((font) => {
                          const isSelected = selected.fontFamily === font.value || (!selected.fontFamily && font.value === FONT_OPTIONS[0].value);
                          return (
                            <button
                              key={font.value}
                              type="button"
                              onClick={() => {
                                updateItem(selected.id, { fontFamily: font.value });
                                setIsFontPickerOpen(false);
                              }}
                              aria-pressed={isSelected}
                              className={`min-w-0 rounded-xl border px-2.5 py-2 text-left transition-colors ${
                                isSelected
                                  ? 'border-amber-400 bg-amber-50'
                                  : 'border-neutral-100 bg-white hover:border-neutral-300 hover:bg-neutral-50'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="truncate text-[10px] text-neutral-500">{font.label}</span>
                                {isSelected && <Check size={13} className="shrink-0 text-amber-700" />}
                              </div>
                              <span className="mt-1 block truncate text-lg leading-tight text-neutral-900" style={{ fontFamily: font.value }}>
                                Dream Big, Live Fully
                              </span>
                              <span className="mt-0.5 block truncate text-xs leading-tight text-neutral-600" style={{ fontFamily: font.value }}>
                                나의 2027 비전
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
            )}
          </div>

          <input
            aria-label="글자 크기"
            type="number"
            min={8}
            max={160}
            value={selected.fontSize || 28}
            onChange={(e) => updateItem(selected.id, { fontSize: Math.max(8, Math.min(160, Number(e.target.value) || 8)) })}
            className="w-16 text-xs border border-neutral-200 rounded-lg px-1.5 py-1.5"
          />

          <label className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-1.5 py-1" title="글자 색상">
            <span className="text-[10px] text-neutral-500">글자</span>
            <input
              aria-label="글자 색상"
              type="color"
              value={isHexColor(selected.color) ? selected.color! : '#222222'}
              onChange={(e) => updateItem(selected.id, { color: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>

          <label className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-1.5 py-1" title="텍스트 상자 배경색">
            <span className="text-[10px] text-neutral-500">배경</span>
            <input
              aria-label="텍스트 배경색"
              type="color"
              value={isHexColor(selected.textBackgroundColor) ? selected.textBackgroundColor! : '#fff2cc'}
              onChange={(e) => updateItem(selected.id, { textBackgroundColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <button
              type="button"
              onClick={() => updateItem(selected.id, { textBackgroundColor: 'transparent' })}
              aria-label="텍스트 배경색 제거"
              title="배경 없음"
              aria-pressed={!selected.textBackgroundColor || selected.textBackgroundColor === 'transparent'}
              className={`rounded px-1 text-[10px] ${!selected.textBackgroundColor || selected.textBackgroundColor === 'transparent' ? 'bg-neutral-200 text-neutral-800' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              없음
            </button>
          </label>

          <label className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-1.5 py-1" title="글자 하이라이트 색상">
            <span className="text-[10px] text-neutral-500">형광펜</span>
            <input
              aria-label="텍스트 하이라이트 색상"
              type="color"
              value={isHexColor(selected.highlightColor) ? selected.highlightColor! : '#fff176'}
              onChange={(e) => updateItem(selected.id, { highlightColor: e.target.value })}
              className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <button
              type="button"
              onClick={() => updateItem(selected.id, { highlightColor: 'transparent' })}
              aria-label="하이라이트 제거"
              title="하이라이트 없음"
              aria-pressed={!selected.highlightColor || selected.highlightColor === 'transparent'}
              className={`rounded px-1 text-[10px] ${!selected.highlightColor || selected.highlightColor === 'transparent' ? 'bg-neutral-200 text-neutral-800' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              없음
            </button>
          </label>

          <div className="h-6 w-px bg-neutral-200 mx-0.5" />

          <button
            type="button"
            aria-label="굵게"
            aria-pressed={selected.fontWeight === 'bold' || (typeof selected.fontWeight === 'number' && selected.fontWeight >= 600)}
            title="굵게"
            onClick={() => toggleTextStyle('bold')}
            className={`${TEXT_BUTTON} ${(selected.fontWeight === 'bold' || (typeof selected.fontWeight === 'number' && selected.fontWeight >= 600)) ? activeTextButton : inactiveTextButton}`}
          >
            <Bold size={15} /> <span className="hidden sm:inline">굵게</span>
          </button>
          <button
            type="button"
            aria-label="기울임"
            aria-pressed={!!selected.italic}
            title="기울임"
            onClick={() => toggleTextStyle('italic')}
            className={`${TEXT_BUTTON} ${selected.italic ? activeTextButton : inactiveTextButton}`}
          >
            <Italic size={15} /> <span className="hidden sm:inline">기울임</span>
          </button>
          <button
            type="button"
            aria-label="밑줄"
            aria-pressed={!!selected.underline}
            title="밑줄"
            onClick={() => toggleTextStyle('underline')}
            className={`${TEXT_BUTTON} ${selected.underline ? activeTextButton : inactiveTextButton}`}
          >
            <Underline size={15} /> <span className="hidden sm:inline">밑줄</span>
          </button>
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
      <button
        type="button"
        onClick={() => removeItem(selected.id)}
        className="flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
      >
        <Trash2 size={15} /> 삭제
      </button>
    </div>
  );
};
