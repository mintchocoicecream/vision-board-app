import type React from 'react';
import { useEffect, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Loader2,
  X,
  Camera,
  MessageCircle,
  ExternalLink,
  Link2,
} from 'lucide-react';
import { useBoardStore } from '../../store/useBoardStore';
import { saveBoardForShare, type SharedBoardResult } from '../../services/boardService';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewDataUrl: string | null;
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

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  previewDataUrl,
}) => {
  const { canvasSize, bgColor } = useBoardStore();
  const [publishedBoard, setPublishedBoard] = useState<SharedBoardResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPublishedBoard(null);
      setStatusMessage(null);
      setCopied(false);
    }
  }, [isOpen, previewDataUrl]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!previewDataUrl) return;
    const link = document.createElement('a');
    link.href = previewDataUrl;
    link.download = `vision-board-${Date.now()}.png`;
    link.click();
    setStatusMessage('이미지를 저장했어요. 인스타그램 스토리에서 사진을 선택해 공유할 수 있어요.');
  };

  const handleCreateLink = async () => {
    if (!previewDataUrl) return;
    setIsSaving(true);
    setStatusMessage(null);

    try {
      const result = await saveBoardForShare({
        canvasSize,
        bgColor,
        previewDataUrl,
      });
      setPublishedBoard(result);
      const shareHost = new URL(result.shareUrl).hostname;
      const isLocalUrl = shareHost === 'localhost' || shareHost === '127.0.0.1';
      setStatusMessage(
        isLocalUrl
          ? '링크가 생성됐어요. 다만 현재 localhost 주소라 다른 사람이나 SNS에서는 열 수 없습니다. Vercel에 배포한 사이트에서 다시 링크를 생성해 주세요.'
          : '공유 링크를 만들었어요. 링크를 열면 저장된 비전보드 이미지가 표시됩니다.'
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      setStatusMessage(`공유 링크를 만들지 못했어요. ${message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!publishedBoard) return;
    try {
      await navigator.clipboard.writeText(publishedBoard.shareUrl);
      setCopied(true);
      setStatusMessage('공유 링크를 복사했어요.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMessage('링크를 복사하지 못했어요. 주소를 길게 눌러 직접 복사해 주세요.');
    }
  };

  const handleShareToX = () => {
    if (!publishedBoard) return;
    const text = encodeURIComponent('내 비전보드를 완성했어요! ✨');
    const url = encodeURIComponent(publishedBoard.shareUrl);
    window.open(
      `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareToKakao = () => {
    if (!publishedBoard) return;
    const kakaoKey = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined;
    if (!kakaoKey) {
      setStatusMessage('카카오톡 공유를 사용하려면 .env.local에 VITE_KAKAO_JS_KEY를 설정하고 카카오 개발자 콘솔에 사이트 도메인을 등록해 주세요.');
      return;
    }

    try {
      const kakao = window.Kakao;
      if (!kakao) throw new Error('카카오 SDK가 초기화되지 않았습니다.');
      if (!kakao.isInitialized()) kakao.init(kakaoKey);

      kakao.Share.sendDefault({
        objectType: 'feed',
        content: {
          title: '내 비전보드',
          description: '나의 목표와 꿈을 담은 비전보드를 확인해 보세요!',
          imageUrl: publishedBoard.socialPreviewImageUrl,
          link: {
            webUrl: publishedBoard.shareUrl,
            mobileWebUrl: publishedBoard.shareUrl,
          },
        },
        buttons: [
          {
            title: '비전보드 보기',
            link: {
              webUrl: publishedBoard.shareUrl,
              mobileWebUrl: publishedBoard.shareUrl,
            },
          },
        ],
      });
      setStatusMessage('카카오톡 공유 창을 열었어요. 이미지와 보드 링크가 함께 포함됩니다.');
    } catch (error) {
      const message = error instanceof Error ? error.message : '카카오톡 공유에 실패했습니다.';
      setStatusMessage(message);
    }
  };

  const handleShareToInstagram = async () => {
    if (!publishedBoard || !previewDataUrl) return;
    const file = dataUrlToFile(previewDataUrl, 'my-vision-board.png');

    const clipboardPromise = navigator.clipboard
      ? navigator.clipboard.writeText(publishedBoard.shareUrl).catch(() => undefined)
      : Promise.resolve();

    if (file && navigator.share && navigator.canShare?.({ files: [file] })) {
      try {
        const sharePromise = navigator.share({
          title: 'My Vision Board',
          text: '내 비전보드를 확인해 보세요!',
          files: [file],
        });
        await Promise.all([sharePromise, clipboardPromise]);
        setStatusMessage('이미지 공유 창을 열었어요. Instagram을 선택해 스토리에 올린 다음, 복사된 주소를 링크 스티커에 붙여 넣어 주세요.');
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          setStatusMessage('공유를 취소했어요. 이미지와 링크는 아래에서 다시 사용할 수 있어요.');
          return;
        }
      }
    }

    await clipboardPromise;
    handleDownload();
    setStatusMessage('이미지를 저장하고 링크를 복사했어요. Instagram 스토리에서 저장한 이미지를 선택한 뒤 링크 스티커에 주소를 붙여 넣어 주세요.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">비전보드 공유하기</h2>
          <button type="button" onClick={onClose} className="p-1 rounded-lg hover:bg-neutral-100" aria-label="닫기">
            <X size={18} />
          </button>
        </div>

        {previewDataUrl ? (
          <img
            src={previewDataUrl}
            alt="비전보드 최종 미리보기"
            className="w-full max-h-64 object-contain rounded-xl border border-neutral-200 bg-neutral-50"
          />
        ) : (
          <div className="h-48 rounded-xl border border-dashed border-neutral-300 flex items-center justify-center text-sm text-neutral-500">
            미리보기를 준비 중입니다.
          </div>
        )}

        {statusMessage && (
          <p role="status" className="text-xs leading-relaxed text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
            {statusMessage}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!previewDataUrl}
            className="py-2.5 px-3 rounded-xl border border-neutral-300 text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-neutral-50 disabled:opacity-50"
          >
            <Download size={16} /> 이미지 저장
          </button>
          <button
            type="button"
            onClick={handleCreateLink}
            disabled={!previewDataUrl || isSaving}
            className="py-2.5 px-3 rounded-xl bg-neutral-900 text-white text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-neutral-800 disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Link2 size={16} />}
            {isSaving ? '링크 생성 중...' : publishedBoard ? '새 링크 만들기' : '공유 링크 만들기'}
          </button>
        </div>

        {publishedBoard && (
          <div className="space-y-3 border-t border-neutral-200 pt-4">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-neutral-100 text-xs">
              <input readOnly value={publishedBoard.shareUrl} className="min-w-0 flex-1 bg-transparent outline-none text-neutral-700" aria-label="공유 링크" />
              <button type="button" onClick={handleCopyLink} className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white border border-neutral-200 flex items-center gap-1 font-medium">
                {copied ? <Check size={14} /> : <Copy size={14} />}
                {copied ? '복사됨' : '링크 복사'}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={handleShareToX} className="rounded-xl border border-neutral-200 py-3 px-2 text-sm font-medium hover:bg-neutral-50 flex flex-col items-center gap-1">
                <span className="text-lg font-bold">𝕏</span>
                X 공유
              </button>
              <button type="button" onClick={handleShareToKakao} className="rounded-xl border border-neutral-200 py-3 px-2 text-sm font-medium hover:bg-neutral-50 flex flex-col items-center gap-1">
                <MessageCircle size={19} />
                카카오톡
              </button>
              <button type="button" onClick={handleShareToInstagram} className="rounded-xl border border-neutral-200 py-3 px-2 text-sm font-medium hover:bg-neutral-50 flex flex-col items-center gap-1">
                <Camera size={19} />
                스토리 공유
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-neutral-500">
              X는 링크 미리보기 이미지로 표시되고, 카카오톡은 이미지가 포함된 피드 메시지를 보냅니다. Instagram 스토리는 이미지 공유 후 링크 스티커에 복사된 URL을 붙여 넣어야 합니다.
            </p>
            <a href={publishedBoard.shareUrl} target="_blank" rel="noreferrer" className="text-xs text-neutral-600 underline underline-offset-2 inline-flex items-center gap-1">
              공개 페이지 미리보기 <ExternalLink size={12} />
            </a>
          </div>
        )}
      </div>
    </div>
  );
};
