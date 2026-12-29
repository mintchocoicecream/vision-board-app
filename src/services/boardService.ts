import { supabase } from '../lib/supabase';
import type { CanvasSizePreset } from '../types/board';

const BUCKET_NAME = 'vision-boards';

export interface SharedBoardResult {
  id: string;
  shareUrl: string;
  previewImageUrl: string;
}

/**
 * 최종 캡처된 Data URL을 Supabase Storage의 previews/ 폴더에 업로드합니다.
 */
export async function uploadPreviewImage(dataUrl: string, shareId: string): Promise<string> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const filePath = `previews/${shareId}-${Date.now()}.png`;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, {
      contentType: 'image/png',
      upsert: true,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * SNS 공유 시점에만 호출해 최종 이미지 URL과 캔버스 메타데이터를 DB에 저장합니다.
 */
export async function saveBoardForShare(params: {
  canvasSize: CanvasSizePreset;
  bgColor: string;
  previewDataUrl: string;
}): Promise<SharedBoardResult> {
  const shareId = crypto.randomUUID();
  const previewImageUrl = await uploadPreviewImage(params.previewDataUrl, shareId);

  const { data, error } = await supabase
    .from('vision_boards')
    .insert({
      id: shareId,
      canvas_preset_id: params.canvasSize.id,
      canvas_width: params.canvasSize.width,
      canvas_height: params.canvasSize.height,
      bg_color: params.bgColor,
      items: [], // 편집 상태 전체 대신 최종 공유 이미지만 보관
      preview_image_url: previewImageUrl,
    })
    .select('id, preview_image_url')
    .single();

  if (error) throw error;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    id: data.id,
    previewImageUrl: data.preview_image_url,
    shareUrl: `${origin}/board/${data.id}`,
  };
}