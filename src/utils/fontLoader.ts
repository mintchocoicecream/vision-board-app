import {
  FONT_OPTION_BY_VALUE,
  type FontOption,
} from '../constants/fonts';

const loadedQueries = new Set<string>();

export async function ensureFontLoaded(
  fontValueOrOption: string | FontOption,
  fontSize = 28,
  fontWeight = 400,
  fontStyle: 'normal' | 'italic' = 'normal'
): Promise<void> {
  const option =
    typeof fontValueOrOption === 'string'
      ? FONT_OPTION_BY_VALUE.get(fontValueOrOption)
      : fontValueOrOption;

  if (option && typeof document !== 'undefined') {
    const query = option.googleQuery;
    const linkId = `gf-${query.replace(/[^a-zA-Z0-9_-]/g, '_')}`;

    if (!loadedQueries.has(query) && !document.getElementById(linkId)) {
      loadedQueries.add(query);
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${query}&display=swap`;
      document.head.appendChild(link);
    }

    if (document.fonts?.load) {
      const spec = `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight} ${fontSize}px "${option.family}"`;
      try {
        await Promise.all([
          document.fonts.load(spec),
          document.fonts.ready,
        ]);
      } catch {
        await document.fonts.ready;
      }
      return;
    }
  }

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
}