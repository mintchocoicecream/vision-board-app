export interface FontOption {
  label: string;
  value: string;
  category: 'Korean' | 'English' | 'Display';
}

export const FONT_OPTIONS: FontOption[] = [
  // 한국어: 본문·깔끔한 스타일
  { label: '노토 산스 KR · 깔끔한 고딕', value: "'Noto Sans KR', sans-serif", category: 'Korean' },
  { label: '고운 돋움 · 부드러운 고딕', value: "'Gowun Dodum', sans-serif", category: 'Korean' },
  { label: '나눔스퀘어 네오 · 모던', value: "'NanumSquare Neo', sans-serif", category: 'Korean' },
  { label: 'IBM Plex Sans KR · 에디토리얼', value: "'IBM Plex Sans KR', sans-serif", category: 'Korean' },
  { label: '주아 · 둥글고 귀여운', value: "'Jua', sans-serif", category: 'Korean' },
  { label: '도현 · 굵고 선명한', value: "'Do Hyeon', sans-serif", category: 'Korean' },

  // 한국어: 감성·명조·손글씨
  { label: '고운 바탕 · 따뜻한 명조', value: "'Gowun Batang', serif", category: 'Korean' },
  { label: '나눔명조 · 클래식', value: "'Nanum Myeongjo', serif", category: 'Korean' },
  { label: '송명 · 빈티지 명조', value: "'Song Myung', serif", category: 'Korean' },
  { label: '나눔 손글씨 펜 · 자연스러운 손글씨', value: "'Nanum Pen Script', cursive", category: 'Korean' },
  { label: '나눔 붓글씨 · 개성 있는 손글씨', value: "'Nanum Brush Script', cursive", category: 'Korean' },
  { label: '구기 · 레트로 포인트', value: "'Gugi', cursive", category: 'Korean' },
  { label: '블랙 한 산스 · 포스터 느낌', value: "'Black Han Sans', sans-serif", category: 'Korean' },

  // 영문: 세리프·에디토리얼
  { label: 'Playfair Display · 클래식 세리프', value: "'Playfair Display', serif", category: 'English' },
  { label: 'Cormorant Garamond · 우아한 매거진', value: "'Cormorant Garamond', serif", category: 'English' },
  { label: 'DM Serif Display · 감각적인 제목', value: "'DM Serif Display', serif", category: 'English' },
  { label: 'Lora · 차분한 세리프', value: "'Lora', serif", category: 'English' },
  { label: 'Libre Baskerville · 책 느낌', value: "'Libre Baskerville', serif", category: 'English' },

  // 영문: 모던·레트로·손글씨
  { label: 'Inter · 미니멀', value: "'Inter', sans-serif", category: 'English' },
  { label: 'Montserrat · 깔끔한 타이틀', value: "'Montserrat', sans-serif", category: 'English' },
  { label: 'Poppins · 둥근 모던', value: "'Poppins', sans-serif", category: 'English' },
  { label: 'Oswald · condensed 타이틀', value: "'Oswald', sans-serif", category: 'English' },
  { label: 'Bebas Neue · 포스터 타이틀', value: "'Bebas Neue', sans-serif", category: 'English' },
  { label: 'Space Mono · 타자기', value: "'Space Mono', monospace", category: 'English' },
  { label: 'Caveat · 캐주얼 손글씨', value: "'Caveat', cursive", category: 'English' },
  { label: 'Dancing Script · 필기체', value: "'Dancing Script', cursive", category: 'English' },
  { label: 'Great Vibes · 우아한 캘리그래피', value: "'Great Vibes', cursive", category: 'English' },
  { label: 'Bagel Fat One · 귀여운 디스플레이', value: "'Bagel Fat One', system-ui", category: 'Display' },
];
