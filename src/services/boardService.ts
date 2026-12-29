import { supabase } from '../lib/supabase';
import type { BoardItem, CanvasSizePreset } from '../types/board';

const BUCKET_NAME = 'vision-boards';

export interface VisionBoardRecord {
  id: string;
  canvas_preset_id: string;
  canvas_width: number;
  canvas_height: number;
  bg_color: string;
  items: BoardItem[];
  preview_image_url: string | null;
  created_at?: string;
  updated_at?: string;
}

/**
 * 원본 사진·교체 이미지·크롭 결과를 Storage에 업로드하고 공개 URL을 반환합니다.
 */
export async function uploadBoardAsset(
  file: File | Blob,
  folder: 'uploads' | 'stickers' = 'uploads'
): Promise<string> {
  const mimeExt = file.type.split('/')[1]?.split('+')[0];
  const nameExt = file instanceof File ? file.name.split('.').pop()?.toLowerCase() : undefined;
  const ext = nameExt || mimeExt || 'png';
  const filePath = `${folder}/${crypto.randomUUID()}.${ext}`;

  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, file, {
      contentType: file.type || 'image/png',
      upsert: false,
    });

  if (error) throw error;

  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

/**
 * Data URL(미리보기 캡처)을 Blob으로 변환해 previews 폴더에 업로드합니다.
 */
export async function uploadPreviewImage(dataUrl: string, boardId: string): Promise<string> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const filePath = `previews/${boardId}-${Date.now()}.png`;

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
 * 비전보드 상태를 vision_boards 테이블에 저장(또는 갱신)하고 공유 URL을 반환합니다.
 */
export async function saveVisionBoard(params: {
  boardId?: string | null;
  canvasSize: CanvasSizePreset;
  bgColor: string;
  items: BoardItem[];
  previewDataUrl?: string | null;
}): Promise<{ id: string; shareUrl: string; previewImageUrl: string | null }> {
  const boardId = params.boardId || crypto.randomUUID();
  let previewImageUrl: string | null = null;

  if (params.previewDataUrl) {
    previewImageUrl = await uploadPreviewImage(params.previewDataUrl, boardId);
  }

  const payload = {
    id: boardId,
    canvas_preset_id: params.canvasSize.id,
    canvas_width: params.canvasSize.width,
    canvas_height: params.canvasSize.height,
    bg_color: params.bgColor,
    items: params.items,
    preview_image_url: previewImageUrl,
  };

  const { data, error } = await supabase
    .from('vision_boards')
    .upsert(payload, { onConflict: 'id' })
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

/**
 * ID로 저장된 비전보드를 조회합니다.
 */
export async function getVisionBoardById(id: string): Promise<VisionBoardRecord | null> {
  const { data, error } = await supabase
    .from('vision_boards')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  return data as VisionBoardRecord | null;
}