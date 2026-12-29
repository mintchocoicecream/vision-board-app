import React from 'react';
import { X, Copy } from 'lucide-react';

interface Props {
  dataUrl: string | null;
  onClose: () => void;
}

export const ShareModal: React.FC<Props> = ({ dataUrl, onClose }) => {
  if (!dataUrl) return null;

  const siteUrl = window.location.href;
  const shareText = '나만의 비전보드를 만들었어요! ✨';

  const handleNativeShare = async () => {
    try {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], 'vision-board.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Vision Board Studio',
          text: `${shareText} ${siteUrl}`,
          files: [file],
        });
      } else {
        alert('모바일 브라우저에서 이미지와 함께 인스타 스토리/카카오톡에 바로 공유할 수 있습니다. 이미지를 먼저 저장해 주세요!');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleXShare = () => {
    const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(siteUrl)}`;
    window.open(xUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(siteUrl);
    alert('사이트 링크가 복사되었습니다!');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-lg">비전보드 공유하기</h3>
          <button onClick={onClose} className="p-1 hover:bg-neutral-100 rounded-lg">
            <X size={20} />
          </button>
        </div>

        <img src={dataUrl} alt="미리보기" className="w-full max-h-56 object-contain rounded-xl bg-neutral-100" />

        <div className="flex flex-col gap-2">
          <button
            onClick={handleNativeShare}
            className="w-full py-2.5 rounded-xl bg-yellow-400 hover:bg-yellow-500 text-neutral-900 font-semibold text-sm"
          >
            카카오톡 / 인스타 스토리 공유 (모바일)
          </button>
          <button
            onClick={handleXShare}
            className="w-full py-2.5 rounded-xl bg-black hover:bg-neutral-800 text-white font-semibold text-sm"
          >
            X (트위터)에 공유하기
          </button>
          <button
            onClick={handleCopyLink}
            className="w-full py-2.5 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 font-medium text-sm flex items-center justify-center gap-1.5"
          >
            <Copy size={16} /> 사이트 링크 복사
          </button>
        </div>
      </div>
    </div>
  );
};