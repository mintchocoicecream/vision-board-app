import { useEffect, useState } from 'react';
import { ArrowLeft, Download, ExternalLink, Loader2 } from 'lucide-react';
import { getSharedBoard, type SharedBoardPreview } from '../services/boardService';

interface SharedBoardPageProps {
  boardId: string;
}

export function SharedBoardPage({ boardId }: SharedBoardPageProps) {
  const [board, setBoard] = useState<SharedBoardPreview | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;
    setIsLoading(true);
    getSharedBoard(boardId)
      .then((result) => {
        if (!isActive) return;
        if (!result) setErrorMessage('공유된 비전보드를 찾을 수 없습니다. 링크가 올바른지 확인해 주세요.');
        else setBoard(result);
      })
      .catch((error: unknown) => {
        if (!isActive) return;
        setErrorMessage(error instanceof Error ? error.message : '비전보드를 불러오지 못했습니다.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [boardId]);

  if (isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-100 text-neutral-600">
        <div className="flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={18} /> 공유된 비전보드를 불러오는 중...</div>
      </main>
    );
  }

  const handleCopyCurrentUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      setErrorMessage('링크를 복사하지 못했습니다. 주소창에서 직접 복사해 주세요.');
    }
  };

  if (!board) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-neutral-100 p-6">
        <div className="max-w-md text-center bg-white rounded-2xl shadow-sm p-8 space-y-4">
          <h1 className="text-xl font-semibold">비전보드를 찾을 수 없어요</h1>
          <p className="text-sm leading-relaxed text-neutral-600">{errorMessage ?? '공유 링크가 만료되었거나 잘못되었을 수 있습니다.'}</p>
          <a href="/" className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 text-white px-4 py-2.5 text-sm"><ArrowLeft size={16} /> Vision Board로 돌아가기</a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4f1ec] text-neutral-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-5">
        <a href="/" className="font-semibold tracking-tight">Vision Board</a>
        <a href="/" className="rounded-full border border-neutral-300 bg-white px-4 py-2 text-sm font-medium hover:bg-neutral-50">나만의 보드 만들기 <ExternalLink className="ml-1 inline" size={14} /></a>
      </header>
      <section className="mx-auto max-w-6xl px-5 pb-12 pt-3">
        <div className="mb-5 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">A little reminder of your dreams</p>
          <h1 className="text-2xl font-semibold sm:text-3xl">My Vision Board</h1>
        </div>
        <div className="mx-auto max-w-4xl rounded-2xl border border-black/5 bg-white p-3 shadow-xl sm:p-5">
          <img
            src={board.previewImageUrl}
            alt="공유된 비전보드 이미지"
            className="mx-auto block h-auto max-h-[78vh] w-auto max-w-full object-contain"
            style={{ backgroundColor: board.bgColor }}
          />
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <a href={board.previewImageUrl} download={`vision-board-${board.id}.png`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-800">
            <Download size={16} /> 이미지 저장
          </a>
          <button type="button" onClick={handleCopyCurrentUrl} className="rounded-xl border border-neutral-300 bg-white px-5 py-3 text-sm font-medium hover:bg-neutral-50">
            링크 복사
          </button>
        </div>
        <p className="mt-5 text-center text-xs text-neutral-500">이 링크를 가진 사람은 누구나 이 비전보드 이미지를 볼 수 있습니다.</p>
      </section>
    </main>
  );
}
