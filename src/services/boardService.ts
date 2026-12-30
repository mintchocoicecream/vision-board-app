import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type { CanvasSizePreset } from '../types/board';

const BUCKET_NAME = 'vision-boards';

export interface SharedBoardResult {
  id: string;
  shareUrl: string;
  previewImageUrl: string;
  socialPreviewImageUrl: string;
}

export interface SharedBoardPreview {
  id: string;
  previewImageUrl: string;
  socialPreviewImageUrl: string;
  canvasWidth: number;
  canvasHeight: number;
  bgColor: string;
  createdAt: string | null;
}

/**
 * Create a wide social preview without cropping the original board.
 * The original PNG is still shown and downloadable on the shared-board page.
 */
export async function createSocialPreview(dataUrl: string, bgColor: string): Promise<string> {
  const image = new Image();
  image.src = dataUrl;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('공유 미리보기 이미지를 읽을 수 없습니다.'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('공유 미리보기 캔버스를 만들 수 없습니다.');

  context.fillStyle = bgColor || '#F5EFE6';
  context.fillRect(0, 0, canvas.width, canvas.height);

  const padding = 34;
  const scale = Math.min(
    (canvas.width - padding * 2) / image.naturalWidth,
    (canvas.height - padding * 2) / image.naturalHeight
  );
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  context.drawImage(
    image,
    (canvas.width - width) / 2,
    (canvas.height - height) / 2,
    width,
    height
  );

  return canvas.toDataURL('image/jpeg', 0.9);
}

async function uploadImage(dataUrl: string, filePath: string): Promise<string> {
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const { error } = await supabase.storage
    .from(BUCKET_NAME)
    .upload(filePath, blob, {
      contentType: blob.type || 'image/png',
      upsert: true,
      cacheControl: '31536000',
    });

  if (error) throw error;
  const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(filePath);
  return data.publicUrl;
}

/** Uploads the full-resolution board and a social-card image, then creates a public record. */
export async function saveBoardForShare(params: {
  canvasSize: CanvasSizePreset;
  bgColor: string;
  previewDataUrl: string;
}): Promise<SharedBoardResult> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase 환경변수를 먼저 설정해 주세요.');
  }

  const shareId = crypto.randomUUID();
  const socialPreviewDataUrl = await createSocialPreview(params.previewDataUrl, params.bgColor);
  const previewImageUrl = await uploadImage(
    params.previewDataUrl,
    `previews/${shareId}-original.png`
  );
  const socialPreviewImageUrl = await uploadImage(
    socialPreviewDataUrl,
    `previews/${shareId}-social.jpg`
  );

  const { data, error } = await supabase
    .from('vision_boards')
    .insert({
      id: shareId,
      canvas_preset_id: params.canvasSize.id,
      canvas_width: params.canvasSize.width,
      canvas_height: params.canvasSize.height,
      bg_color: params.bgColor,
      items: [],
      preview_image_url: previewImageUrl,
      social_preview_image_url: socialPreviewImageUrl,
    })
    .select('id, preview_image_url, social_preview_image_url')
    .single();

  if (error) throw error;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return {
    id: data.id,
    previewImageUrl: data.preview_image_url,
    socialPreviewImageUrl: data.social_preview_image_url,
    shareUrl: `${origin}/board/${data.id}`,
  };
}

/** Fetches the public image record for the client-side viewer used by Vite during development. */
export async function getSharedBoard(id: string): Promise<SharedBoardPreview | null> {
  if (!isSupabaseConfigured) {
    throw new Error('이 공유 페이지를 보려면 Supabase 환경변수가 필요합니다.');
  }

  const { data, error } = await supabase
    .from('vision_boards')
    .select('id, canvas_width, canvas_height, bg_color, preview_image_url, social_preview_image_url, created_at')
    .eq('id', id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    previewImageUrl: data.preview_image_url,
    socialPreviewImageUrl: data.social_preview_image_url || data.preview_image_url,
    canvasWidth: data.canvas_width,
    canvasHeight: data.canvas_height,
    bgColor: data.bg_color,
    createdAt: data.created_at,
  };
}
