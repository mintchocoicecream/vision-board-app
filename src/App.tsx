import { useRef, useState } from 'react';
import { TopToolbar } from './components/Toolbar/TopToolbar';
import { SideToolbar } from './components/Toolbar/SideToolbar';
import { FloatingItemMenu } from './components/Toolbar/FloatingItemMenu';
import { BoardCanvas } from './components/Canvas/BoardCanvas';
import { ImageCropModal } from './components/Modals/ImageCropModal';
import { ShareModal } from './components/Modals/ShareModal';

export default function App() {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [shareImageUrl, setShareImageUrl] = useState<string | null>(null);

  return (
    <div className="h-screen w-screen flex flex-col bg-neutral-100 overflow-hidden">
      <TopToolbar canvasRef={canvasRef} onOpenShare={setShareImageUrl} />

      <div className="flex-1 flex overflow-hidden">
        <SideToolbar />
        <BoardCanvas canvasRef={canvasRef} />
      </div>

      <FloatingItemMenu />
      <ImageCropModal />
      <ShareModal dataUrl={shareImageUrl} onClose={() => setShareImageUrl(null)} />
    </div>
  );
}