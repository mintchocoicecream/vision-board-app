const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function errorPage(origin: string, title: string, message: string, status = 404) {
  const safeTitle = escapeHtml(title);
  const safeMessage = escapeHtml(message);
  return new Response(`<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle} · Vision Board</title><meta name="robots" content="noindex"></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f4f1ec;color:#242424;font-family:Arial,sans-serif">
<main style="max-width:460px;padding:32px;text-align:center;background:white;border-radius:20px;margin:24px">
<h1>${safeTitle}</h1><p>${safeMessage}</p><a href="${escapeHtml(origin)}/">Vision Board로 돌아가기</a>
</main></body></html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    const requestUrl = new URL(request.url);
    const origin = requestUrl.origin;
    const id = requestUrl.searchParams.get('id') ?? '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      return errorPage(origin, '비전보드를 찾을 수 없어요', '공유 링크의 형식이 올바르지 않습니다.');
    }

    const env = (globalThis as typeof globalThis & {
      process?: { env?: Record<string, string | undefined> };
    }).process?.env ?? {};
    const supabaseUrl = env.SUPABASE_URL ?? env.VITE_SUPABASE_URL;
    const supabaseAnonKey = env.SUPABASE_ANON_KEY ?? env.VITE_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseAnonKey) {
      return errorPage(origin, '공유 페이지 설정이 필요해요', 'Vercel 환경변수에 Supabase URL과 anon key를 설정해 주세요.', 500);
    }

    const endpoint = new URL('/rest/v1/vision_boards', supabaseUrl);
    endpoint.searchParams.set('id', `eq.${id}`);
    endpoint.searchParams.set('select', 'id,preview_image_url,social_preview_image_url,canvas_width,canvas_height,bg_color,created_at');
    endpoint.searchParams.set('limit', '1');

    try {
      const response = await fetch(endpoint, {
        headers: {
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
          Accept: 'application/json',
        },
      });
      if (!response.ok) {
        return errorPage(origin, '비전보드를 불러오지 못했어요', 'Supabase에서 공유 이미지 정보를 읽지 못했습니다.', 502);
      }

      const rows = await response.json() as Array<{
        id: string;
        preview_image_url: string;
        social_preview_image_url?: string | null;
        canvas_width: number;
        canvas_height: number;
        bg_color: string;
      }>;
      const board = rows[0];
      if (!board?.preview_image_url) {
        return errorPage(origin, '비전보드를 찾을 수 없어요', '공유 링크가 만료되었거나 이미지가 삭제되었습니다.');
      }

      const shareUrl = `${origin}/board/${board.id}`;
      const originalImage = escapeHtml(board.preview_image_url);
      const hasSocialPreview = Boolean(board.social_preview_image_url);
      const socialImage = escapeHtml(board.social_preview_image_url || board.preview_image_url);
      const socialImageType = hasSocialPreview ? 'image/jpeg' : 'image/png';
      const socialImageWidth = hasSocialPreview ? 1200 : Number(board.canvas_width) || 1080;
      const socialImageHeight = hasSocialPreview ? 630 : Number(board.canvas_height) || 1350;
      const title = 'My Vision Board';
      const description = 'A vision board made with photos, words, and dreams. Open the link to view the full image.';
      const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title><meta name="description" content="${description}">
<link rel="canonical" href="${escapeHtml(shareUrl)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Vision Board">
<meta property="og:title" content="${title}"><meta property="og:description" content="${description}">
<meta property="og:url" content="${escapeHtml(shareUrl)}"><meta property="og:image" content="${socialImage}">
<meta property="og:image:secure_url" content="${socialImage}"><meta property="og:image:type" content="${socialImageType}">
<meta property="og:image:width" content="${socialImageWidth}"><meta property="og:image:height" content="${socialImageHeight}">
<meta property="og:image:alt" content="A preview of a personalized vision board">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${socialImage}">
<meta name="theme-color" content="${escapeHtml(board.bg_color || '#f4f1ec')}">
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f1ec;color:#242424;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
header{max-width:1120px;margin:auto;padding:22px 24px;display:flex;align-items:center;justify-content:space-between;gap:16px}
a{color:inherit}.brand{font-weight:700;text-decoration:none;letter-spacing:-.03em}.create{padding:10px 16px;background:white;border:1px solid #ddd;border-radius:999px;text-decoration:none;font-size:14px}
main{max-width:1120px;margin:0 auto;padding:14px 24px 56px}.intro{text-align:center;margin:8px 0 24px}.eyebrow{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:#777}.intro h1{font-size:30px;margin:8px 0 0}.art{background:#fff;border:1px solid #0000000d;padding:16px;border-radius:20px;box-shadow:0 18px 50px #00000012}.art img{display:block;max-width:100%;max-height:78vh;width:auto;height:auto;margin:auto;object-fit:contain}.actions{display:flex;justify-content:center;gap:12px;margin-top:22px;flex-wrap:wrap}.button{border:1px solid #d4d4d4;border-radius:12px;background:white;padding:12px 18px;text-decoration:none;font-size:14px;font-weight:600}.button.primary{background:#171717;color:white;border-color:#171717}.note{text-align:center;font-size:12px;color:#737373;margin-top:18px}
@media(max-width:600px){header{padding:16px}.create{font-size:12px;padding:9px 12px}main{padding:8px 14px 36px}.intro h1{font-size:24px}.art{padding:8px;border-radius:14px}}
</style>
</head>
<body>
<header><a class="brand" href="/">Vision Board</a><a class="create" href="/">Create your own</a></header>
<main><div class="intro"><div class="eyebrow">A little reminder of your dreams</div><h1>My Vision Board</h1></div>
<div class="art"><img src="${originalImage}" alt="Shared vision board" width="${Number(board.canvas_width) || 1080}" height="${Number(board.canvas_height) || 1350}"></div>
<div class="actions"><a class="button primary" href="${originalImage}" download="vision-board-${escapeHtml(board.id)}.png" target="_blank" rel="noopener">Download image</a><a class="button" href="/">Create your own vision board</a></div>
<p class="note">Anyone with this link can view the shared vision board.</p></main>
</body></html>`;

      return new Response(request.method === 'HEAD' ? null : html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
          'X-Content-Type-Options': 'nosniff',
        },
      });
    } catch {
      return errorPage(origin, '일시적인 오류가 발생했어요', '잠시 후 다시 공유 링크를 열어 주세요.', 500);
    }
  },
};
