interface KakaoShareContentLink {
  webUrl: string;
  mobileWebUrl: string;
}

interface KakaoShareDefaultOptions {
  objectType: 'feed';
  content: {
    title: string;
    description: string;
    imageUrl: string;
    link: KakaoShareContentLink;
  };
  buttons?: Array<{
    title: string;
    link: KakaoShareContentLink;
  }>;
}

interface KakaoSdkGlobal {
  isInitialized: () => boolean;
  init: (javascriptKey: string) => void;
  Share: {
    sendDefault: (options: KakaoShareDefaultOptions) => void;
  };
}

interface Window {
  Kakao?: KakaoSdkGlobal;
}
