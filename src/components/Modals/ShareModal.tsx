import type React from 'react';
import { useState } from 'react';
import { Share2, Download, Copy, Check, Loader2, X } from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { saveBoardForShare } from '../../services/boardService';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewDataUrl: string | null;
}

function normalizeShareUrl(rawUrl?: string | null): string {
  const fallback =
    typeof window !== 'undefined' ? `${window.location.origin}/` : '/';
  if (!rawUrl) return fallback;

  try {
    const parsed = new URL(rawUrl, fallback);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return fallback;
  } catch {
    return fallback;
  }
}

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  const parts = dataUrl.split(',');
  if (parts.length !== 2) return null;

  const mimeMatch = parts[0].match(/data:(.*?);base64/);
  const mime = mimeMatch?.[1] ?? 'image/png';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new File([bytes], filename, { type: mime });
}

function isInAppBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /KAKAOTALK|Instagram/i.test(navigator.userAgent);
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  previewDataUrl,
}) => {
  const { canvasSize, bgColor } = useBoardStore();
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!previewDataUrl) return;
    const link = document.createElement('a');
    link.href = previewDataUrl;
    link.download = `vision-board-${Date.now()}.png`;
    link.click();
    setStatusMessage('이미지를 저장했어요. 인스타그램·카카오톡에서 직접 첨부해 주세요.');
  };

  const handlePublishAndShare = async () => {
    if (!previewDataUrl) return;

    setIsSaving(true);
    setStatusMessage(null);
    try {
      const result = await saveBoardForShare({
        canvasSize,
        bgColor,
        previewDataUrl,
      });

      const safeUrl = normalizeShareUrl(result?.shareUrl);
      setShareUrl(safeUrl);

      const file = dataUrlToFile(previewDataUrl, 'vision-board.png');
      if (file && navigator.share && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: '내 비전보드',
            text: '내 비전보드를 완성했어요!',
            files: [file],
          });
          setStatusMessage('공유 시트를 열었어요.');
          return;
        } catch (err) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            setStatusMessage('공유를 취소했어요.');
            return;
          }
        }
      }

      if (isInAppBrowser()) {
        handleDownload();
        return;
      }

      const tweetText = encodeURIComponent('내 비전보드를 완성했어요!');
      const urlParam = encodeURIComponent(safeUrl);
      window.open(
        `https://twitter.com/intent/tweet?text=${tweetText}&url=${urlParam}`,
        '_blank',
        'noopener,noreferrer'
      );
    } catch {
      alert('공유 이미지 저장에 실패했습니다. Supabase 설정을 확인해 주세요.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">최종 이미지 SNS 공유</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-neutral-100"
          >
            <X size={18} />
          </button>
        </div>

        {previewDataUrl ? (
          <img
            src={previewDataUrl}
            alt="비전보드 최종 미리보기"
            className="w-full max-h-72 object-contain rounded-xl border border-neutral-200 bg-neutral-50"
          />
        ) : (
          <div className="h-48 rounded-xl border border-dashed border-neutral-300 flex items-center justify-center text-sm text-neutral-500">
            미리보기를 준비 중입니다.
          </div>
        )}

        {statusMessage && (
          <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {statusMessage}
          </p>
        )}

        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewDataUrl}
            className="flex-1 py-2.5 px-3 rounded-xl border border-neutral-300 text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-neutral-50 disabled:opacity-50"
          >
            <Download size={16} /> 이미지 저장
          </button>

          <button
            type="button"
            onClick={handlePublishAndShare}
            disabled={!previewDataUrl || isSaving}
            className="flex-1 py-2.5 px-3 rounded-xl bg-neutral-900 text-white text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-neutral-800 disabled:opacity-50"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Share2 size={16} />
            )}
            {isSaving ? '업로드 중...' : 'SNS 공유하기'}
          </button>
        </div>

        {shareUrl && (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-100 text-xs">
            <input
              readOnly
              value={shareUrl}
              className="flex-1 bg-transparent outline-none text-neutral-700"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 flex items-center gap-1 font-medium"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? '복사됨' : '복사'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};