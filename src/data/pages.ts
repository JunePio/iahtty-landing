export type Lang = 'ko' | 'en';

export const TOTAL_SPREADS = 7;

export const STUDIO_BACKGROUNDS: readonly string[] = [
  '#EFECE6', // Cover
  '#ECE9E1', // Spread 1
  '#E8ECE7', // Spread 2
  '#EDE8E0', // Spread 3
  '#E7EAE8', // Spread 4
  '#EBE8E0', // Spread 5
  '#EAE6DE', // Spread 6
  '#E6E2D8', // Spread 7
];

export interface PainPointItem {
  number: string;
  title: string;
  description: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  badge?: string;
  comingSoon?: boolean;
}

export interface ProcessStepItem {
  step: string;
  title: string;
  description: string;
}

export interface AppPortfolioItem {
  id: 'lumio' | 'posepik';
  name: string;
  badge: string;
  quote?: string;
  description: string;
  tags: string[];
  cta: string;
  url: string;
}

export interface GamePortfolioItem {
  id: 'coindash' | 'spacerock';
  name: string;
  description: string;
  tags: string[];
  cta: string;
  url: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface TocItem {
  spreadIndex: number;
  label: string;
  title: string;
}

export interface BookCopy {
  meta: {
    title: string;
    brandShort: string;
    brandEn: string;
  };
  hud: {
    returnToCoverAria: string;
    indexLabel: string;
    indexCloseAria: string;
    indexTitle: string;
    soundOn: string;
    soundOff: string;
    soundToggleAria: string;
    prevPage: string;
    nextPage: string;
    coverIndicator: string;
    openBook: string;
    keyboardHint: string;
    loadingBook: string;
    inspectObjectLabel: string;
    closeObjectCardAria: string;
    mobileSwipeHint: string;
    fallbackBanner: string;
  };
  toc: TocItem[];
  cover: {
    eyebrow: string;
    title: string;
    titleEn: string;
    subtitle: string;
    footerLine: string;
    cta: string;
    edition: string;
  };
  spread1: {
    chapter: string;
    runningHead: string;
    title: string;
    description: string;
    rightTitle: string;
    painPoints: PainPointItem[];
  };
  spread2: {
    chapter: string;
    runningHead: string;
    title: string;
    subtitle: string;
    servicesLeft: ServiceItem[];
    servicesRight: ServiceItem[];
  };
  spread3: {
    chapter: string;
    runningHead: string;
    title: string;
    lead: string;
    note: string;
    steps: ProcessStepItem[];
  };
  spread4: {
    chapter: string;
    runningHead: string;
    apps: [AppPortfolioItem, AppPortfolioItem];
  };
  spread5: {
    chapter: string;
    runningHead: string;
    title: string;
    description: string;
    note: string;
    games: GamePortfolioItem[];
  };
  spread6: {
    chapter: string;
    runningHead: string;
    pricingTitle: string;
    priceValue: string;
    priceCurrency: string;
    priceCaption: string;
    checklist: string[];
    pricingCta: string;
    faqTitle: string;
    faqs: FaqItem[];
  };
  spread7: {
    chapter: string;
    runningHead: string;
    title: string;
    contactLabels: {
      phone: string;
      email: string;
      hours: string;
      address: string;
    };
    contactValues: {
      phone: string;
      email: string;
      hours: string;
      address: string;
    };
    businessInfo: string;
    copyright: string;
    formTitle: string;
    fields: {
      nameLabel: string;
      namePlaceholder: string;
      contactLabel: string;
      contactPlaceholder: string;
      categoryLabel: string;
      categoryPlaceholder: string;
      categories: { value: string; label: string }[];
      messageLabel: string;
      messagePlaceholder: string;
    };
    submitCta: string;
    submittingLabel: string;
    validationError: string;
    successTitle: string;
    successBody: string;
    sendAnother: string;
    fallbackNotice: string;
    openMailClient: string;
    closeBookCta: string;
  };
}

export const BOOK_DATA: Record<Lang, BookCopy> = {
  ko: {
    meta: {
      title: '아이아띠 (iAhtti) | iOS·안드로이드 앱 & 웹사이트 개발',
      brandShort: '아이아띠',
      brandEn: 'iAhtti',
    },
    hud: {
      returnToCoverAria: '아이아띠 표지로 돌아가기',
      indexLabel: '목차',
      indexCloseAria: '목차 닫기',
      indexTitle: '목차 Index',
      soundOn: '효과음 켜짐',
      soundOff: '효과음 꺼짐',
      soundToggleAria: '종이 넘김 효과음 전환',
      prevPage: '이전 페이지',
      nextPage: '다음 페이지',
      coverIndicator: '표지',
      openBook: '책 펼치기',
      keyboardHint: '방향키 또는 드래그로 페이지를 넘길 수 있습니다',
      loadingBook: '양장본 페이지를 준비하고 있습니다...',
      inspectObjectLabel: '소품 보기',
      closeObjectCardAria: '소품 설명 닫기',
      mobileSwipeHint: '좌우로 넘겨 책장을 살펴보세요',
      fallbackBanner: '현재 환경에서는 가벼운 2.5D 에디토리얼 북 뷰로 표시됩니다.',
    },
    toc: [
      { spreadIndex: 0, label: 'Cover', title: '표지: 아이아띠 (iAhtti)' },
      { spreadIndex: 1, label: 'Ch. 01', title: '왜 아이아띠인가요?' },
      { spreadIndex: 2, label: 'Ch. 02', title: '제공하는 서비스' },
      { spreadIndex: 3, label: 'Ch. 03', title: '작업 진행 절차' },
      { spreadIndex: 4, label: 'Ch. 04', title: '앱 포트폴리오 (루미오 · 포즈픽)' },
      { spreadIndex: 5, label: 'Ch. 05', title: '웹 게임 포트폴리오' },
      { spreadIndex: 6, label: 'Ch. 06', title: '합리적인 가격 & 자주 묻는 질문' },
      { spreadIndex: 7, label: 'Ch. 07', title: '문의하기 & 회사 정보' },
    ],
    cover: {
      eyebrow: 'iOS · Android 앱 & 웹 개발 전문',
      title: '아이아띠',
      titleEn: 'iAhtti',
      subtitle: '당신의 아이디어를 현실로 만듭니다',
      footerLine: '10만원부터 시작하는 1인 개발 스튜디오',
      cta: '책 펼치기',
      edition: 'Studio Monograph · 2026',
    },
    spread1: {
      chapter: 'Chapter 01',
      runningHead: 'Why iAhtti',
      title: '혼자 고민하지 마세요.\n아이아띠가 현실로 만듭니다.',
      description:
        'iOS·안드로이드 앱, 웹사이트 제작, 업무자동화 프로그램까지. 합리적인 비용으로 당신만의 서비스를 제작합니다. 1인 개발자의 장점 그대로, 처음부터 끝까지 한 사람이 책임지고 소통합니다.',
      rightTitle: '이런 고민 있으신가요?',
      painPoints: [
        {
          number: '01',
          title: '개발 비용이 부담돼요',
          description:
            '대행사에 맡기자니 수백만 원은 기본이고, 직접 만들기엔 기술이 부족할 때.',
        },
        {
          number: '02',
          title: '어디서 맡겨야 할지 모르겠어요',
          description:
            '프리랜서, 에이전시, 플랫폼 사이에서 누구를 믿어야 할지 막막할 때.',
        },
        {
          number: '03',
          title: '소통이 안 되면 어쩌죠?',
          description:
            '대형 업체처럼 담당자가 바뀌어 내 의도와 다른 결과물이 나올까 걱정될 때.',
        },
      ],
    },
    spread2: {
      chapter: 'Chapter 02',
      runningHead: 'Services',
      title: '제공하는 서비스',
      subtitle: '기획부터 출시까지 한 사람이 직접 설계하고 개발합니다.',
      servicesLeft: [
        {
          id: 'mobile-app',
          title: 'iOS & 안드로이드 앱 개발',
          description:
            'iOS(Swift) 및 안드로이드 모바일 앱. 기획부터 앱스토어·구글플레이 출시까지 전 과정을 지원합니다.',
          tags: ['#iOS', '#Android', '#Swift'],
        },
        {
          id: 'website',
          title: '웹사이트 제작',
          description:
            '홍보 페이지, 랜딩 페이지, 기업 홈페이지 등 깔끔하고 반응형에 최적화된 웹을 제작합니다.',
          tags: ['#HTML/CSS', '#Responsive', '#SEO'],
        },
      ],
      servicesRight: [
        {
          id: 'automation',
          title: '업무자동화 프로그램 제작',
          description:
            '엑셀 매크로부터 데이터 수집·정리, 커스텀 자동화 솔루션까지 반복 업무를 효율화합니다.',
          tags: ['#맞춤개발', '#업무효율화', '#자동화'],
        },
        {
          id: 'game',
          title: '게임 제작',
          description:
            '재미있고 중독성 있는 웹 및 모바일 게임을 제작합니다. 정식 외주 서비스는 추후 오픈 예정입니다.',
          tags: ['#Web Game', '#추후오픈'],
          badge: '추후 오픈 예정',
          comingSoon: true,
        },
      ],
    },
    spread3: {
      chapter: 'Chapter 03',
      runningHead: 'Process',
      title: '심플하고 투명한\n4단계 프로세스',
      lead: '중간 단계 없는 1:1 직접 소통으로 기획 의도를 그대로 결과물에 담습니다.',
      note: '모든 단계마다 현재 진행 상황과 결과물을 직접 공유하며, 궁금한 점은 24시간 내에 답변드립니다.',
      steps: [
        {
          step: '01',
          title: '상담',
          description: '원하시는 서비스와 요구사항을 듣고 무료로 견적을 안내드립니다.',
        },
        {
          step: '02',
          title: '기획',
          description: '구체적인 기능, 디자인, 일정을 함께 정합니다.',
        },
        {
          step: '03',
          title: '개발',
          description: '중간 확인을 거치며 개발을 진행하고, 피드백을 유연하게 반영합니다.',
        },
        {
          step: '04',
          title: '납품',
          description: '최종 확인 후 결과물을 전달하고, 이후 유지보수까지 안내드립니다.',
        },
      ],
    },
    spread4: {
      chapter: 'Chapter 04',
      runningHead: 'Featured Apps',
      apps: [
        {
          id: 'lumio',
          name: '루미오 (Lumio)',
          badge: 'AI 기반 플래시카드 & 워치 연동 학습 앱',
          quote: '사진 한 장, 내일의 복습',
          description:
            '노트나 책을 카메라로 찍기만 하면 AI가 핵심 내용을 분석해 플래시카드를 자동 생성합니다. 망각곡선 기반 복습 알림과 Apple Watch 연동으로 이동 중에도 손목에서 간편하게 학습할 수 있습니다.',
          tags: ['카메라 AI 카드 생성', '애플워치 연동', 'iOS / watchOS', 'Swift', '망각곡선 복습'],
          cta: '루미오 자세히 보기',
          url: 'https://lumioapp.win',
        },
        {
          id: 'posepik',
          name: '포즈픽 (PosePik)',
          badge: 'AI 기반 솔로 & 커플 포즈 가이드 앱',
          description:
            '혼자 찍는 인생샷부터 둘이 찍는 커플 스냅까지 더 자연스럽고 예쁘게 촬영할 수 있습니다. 솔로(1인)와 커플(2인) 촬영 모드를 모두 지원하며 AI가 상황에 맞는 최적의 포즈를 추천하는 iOS 앱입니다.',
          tags: ['AI 포즈 추천', '1인 솔로 & 2인 커플', 'iOS', 'Swift'],
          cta: '포즈픽 자세히 보기',
          url: 'https://posepik.com',
        },
      ],
    },
    spread5: {
      chapter: 'Chapter 05',
      runningHead: 'Web Games',
      title: '직접 제작한\n웹 게임',
      description:
        '클릭해서 브라우저에서 바로 플레이해 볼 수 있는 아이아띠의 오리지널 웹 게임입니다.',
      note: '별도 설치 없이 데스크톱과 모바일 브라우저에서 즉시 실행됩니다.',
      games: [
        {
          id: 'coindash',
          name: '코인대시 (Coin Dash)',
          description:
            '제한 시간 안에 최대한 많은 코인을 수집하는 스피드 액션 게임입니다. 빠른 판단과 반사신경이 점수를 가릅니다.',
          tags: ['#액션', '#캐주얼', '#Web'],
          cta: '코인대시 플레이하기',
          url: 'https://junepio.github.io/coindash/',
        },
        {
          id: 'spacerock',
          name: '스페이스락 (Space Rock)',
          description:
            '우주를 배경으로 쏟아지는 소행성을 피하고 파괴하는 아케이드 슈팅 게임입니다. 끝없는 우주에서 최고 기록에 도전해 보세요.',
          tags: ['#슈팅', '#아케이드', '#Web'],
          cta: '스페이스락 플레이하기',
          url: 'https://junepio.github.io/SpaceRock/',
        },
      ],
    },
    spread6: {
      chapter: 'Chapter 06',
      runningHead: 'Pricing & FAQ',
      pricingTitle: '합리적인 가격',
      priceValue: '100,000',
      priceCurrency: 'KRW ~',
      priceCaption: '부터 시작',
      checklist: [
        '프로젝트 범위에 따른 맞춤 견적',
        '1:1 직접 소통 (중간 단계 없음)',
        '무료 초기 상담 및 견적 안내',
        '전자세금계산서 및 현금영수증 발행 가능 (정식 등록 사업자)',
        '개발 완료 후 수정 지원 및 기본 유지보수 안내',
      ],
      pricingCta: '무료 견적 문의하기',
      faqTitle: '자주 묻는 질문',
      faqs: [
        {
          id: 'faq-1',
          question: '사업자등록이 없어도 의뢰할 수 있나요?',
          answer:
            '네, 개인 프로젝트, 사이드 프로젝트, 스타트업 준비 등 어떤 경우든 편하게 의뢰하실 수 있습니다.',
        },
        {
          id: 'faq-2',
          question: '개발 기간은 얼마나 걸리나요?',
          answer:
            '간단한 웹사이트는 1~2주, 앱 개발은 4~8주 소요되며 상담 시 프로젝트 범위에 맞춘 정확한 일정을 안내드립니다.',
        },
        {
          id: 'faq-3',
          question: '중간에 수정 요청이 가능한가요?',
          answer:
            '네, 중간 확인 단계를 거치며 1인 개발자 특성상 빠르고 유연하게 피드백을 반영합니다.',
        },
        {
          id: 'faq-4',
          question: '결제 및 세금계산서 발행은 어떻게 하나요?',
          answer:
            '기본 계약 시 50%, 납품 시 50%(소규모 협의 가능)로 진행되며, 정식 등록 사업자(261-76-00594)로 전자세금계산서와 현금영수증 발행이 가능해 기업 및 정부지원사업 과제도 안심하고 의뢰할 수 있습니다.',
        },
        {
          id: 'faq-5',
          question: '업무자동화는 어떤 것들이 가능한가요?',
          answer:
            '엑셀/구글시트 자동화, 데이터 수집·정리, 반복 업무 자동 처리, 알림 시스템 구축 등 업무 환경에 맞는 솔루션을 제안드립니다.',
        },
      ],
    },
    spread7: {
      chapter: 'Chapter 07',
      runningHead: 'Contact & Colophon',
      title: '프로젝트에 대해\n편하게 이야기해 주세요',
      contactLabels: {
        phone: '전화 문의',
        email: '이메일',
        hours: '응답 시간',
        address: '사업장 소재지',
      },
      contactValues: {
        phone: '010-9591-0630',
        email: 'contact@iahtti.com',
        hours: '평일 09:00 - 18:00 (24시간 내 답변)',
        address:
          '경기도 안양시 동안구 시민대로327번길 11-41, 3층 4036호 (관양동, 안양창업지원센터 동안 청년오피스)',
      },
      businessInfo:
        '상호명: 아이아띠 (iAhtti) | 대표: 이준영 | 사업자등록번호: 261-76-00594',
      copyright: '© 2026 아이아띠 (iAhtti). All rights reserved.',
      formTitle: '간편 문의하기',
      fields: {
        nameLabel: '이름 / 업체명',
        namePlaceholder: '성함 또는 업체명을 입력해 주세요',
        contactLabel: '연락처 또는 이메일',
        contactPlaceholder: '이메일 또는 전화번호 (예: name@company.com)',
        categoryLabel: '관심 분야',
        categoryPlaceholder: '분야를 선택해 주세요',
        categories: [
          { value: 'app', label: '앱 개발 (iOS / Android)' },
          { value: 'web', label: '웹사이트 제작' },
          { value: 'automation', label: '업무자동화 프로그램' },
          { value: 'other', label: '기타 문의' },
        ],
        messageLabel: '프로젝트 내용',
        messagePlaceholder: '만들고 싶은 서비스, 희망 일정, 예산 범위 등을 자유롭게 적어 주세요',
      },
      submitCta: '문의 보내기',
      submittingLabel: '문의 전송 중...',
      validationError: '이름, 연락처/이메일, 관심 분야, 프로젝트 내용을 모두 입력해 주세요.',
      successTitle: '문의가 정상적으로 접수되었습니다',
      successBody: '남겨주신 내용을 확인한 뒤 평일 기준 24시간 내에 직접 회신드리겠습니다.',
      sendAnother: '새 문의 작성하기',
      fallbackNotice:
        '자동 전송에 일시적인 오류가 발생했습니다. 아래 버튼으로 메일 앱을 열어 바로 보내실 수 있습니다.',
      openMailClient: '이메일 앱으로 보내기',
      closeBookCta: '표지로 돌아가기',
    },
  },
  en: {
    meta: {
      title: 'iAhtti | iOS, Android App & Web Development Studio',
      brandShort: 'iAhtti',
      brandEn: '아이아띠',
    },
    hud: {
      returnToCoverAria: 'Return to iAhtti cover',
      indexLabel: 'Index',
      indexCloseAria: 'Close index drawer',
      indexTitle: 'Table of Contents',
      soundOn: 'Sound On',
      soundOff: 'Sound Off',
      soundToggleAria: 'Toggle page flip sound',
      prevPage: 'Previous',
      nextPage: 'Next',
      coverIndicator: 'Cover',
      openBook: 'Open Book',
      keyboardHint: 'Use arrow keys or drag to turn pages',
      loadingBook: 'Preparing hardcover pages...',
      inspectObjectLabel: 'Studio Prop',
      closeObjectCardAria: 'Close prop note',
      mobileSwipeHint: 'Swipe left or right to flip pages',
      fallbackBanner: 'Displaying the lightweight 2.5D editorial book view for this device.',
    },
    toc: [
      { spreadIndex: 0, label: 'Cover', title: 'Cover: iAhtti Studio' },
      { spreadIndex: 1, label: 'Ch. 01', title: 'Why iAhtti?' },
      { spreadIndex: 2, label: 'Ch. 02', title: 'Services' },
      { spreadIndex: 3, label: 'Ch. 03', title: '4-Step Process' },
      { spreadIndex: 4, label: 'Ch. 04', title: 'Featured Apps (Lumio & PosePik)' },
      { spreadIndex: 5, label: 'Ch. 05', title: 'Playable Web Games' },
      { spreadIndex: 6, label: 'Ch. 06', title: 'Pricing & FAQ' },
      { spreadIndex: 7, label: 'Ch. 07', title: 'Contact & Colophon' },
    ],
    cover: {
      eyebrow: 'iOS · Android Apps & Web Development',
      title: 'iAhtti',
      titleEn: '아이아띠',
      subtitle: 'Turning your ideas into working software',
      footerLine: 'Independent solo studio starting from ₩100,000',
      cta: 'Open Book',
      edition: 'Studio Monograph · 2026',
    },
    spread1: {
      chapter: 'Chapter 01',
      runningHead: 'Why iAhtti',
      title: 'Stop wrestling with it alone.\niAhtti builds it with you.',
      description:
        'iOS and Android apps, responsive websites, and workflow automation tools built at clear, honest rates. You work directly with one engineer from initial sketch to final delivery.',
      rightTitle: 'Sound familiar?',
      painPoints: [
        {
          number: '01',
          title: 'Agency quotes feel out of reach',
          description:
            'Traditional agencies start at millions of won, while building everything solo requires technical time you do not have.',
        },
        {
          number: '02',
          title: 'Hard to know whom to trust',
          description:
            'Between marketplaces, freelancers, and studios, choosing a reliable partner for your project can feel overwhelming.',
        },
        {
          number: '03',
          title: 'Worried about lost context',
          description:
            'When account managers hand off specs to rotating developers, the shipped product rarely matches what you imagined.',
        },
      ],
    },
    spread2: {
      chapter: 'Chapter 02',
      runningHead: 'Services',
      title: 'Services',
      subtitle: 'Direct end-to-end engineering by one dedicated studio founder.',
      servicesLeft: [
        {
          id: 'mobile-app',
          title: 'iOS & Android App Development',
          description:
            'Native iOS (Swift) and Android mobile applications. Full support from specification through App Store and Google Play release.',
          tags: ['#iOS', '#Android', '#Swift'],
        },
        {
          id: 'website',
          title: 'Website Development',
          description:
            'Landing pages, promotional sites, and company homepages built for crisp typography, responsive layouts, and search visibility.',
          tags: ['#HTML/CSS', '#Responsive', '#SEO'],
        },
      ],
      servicesRight: [
        {
          id: 'automation',
          title: 'Workflow Automation Tools',
          description:
            'Custom scripts and desktop tools covering spreadsheet macros, data collection, report formatting, and automated alerts.',
          tags: ['#Custom', '#Efficiency', '#Automation'],
        },
        {
          id: 'game',
          title: 'Game Development',
          description:
            'Playful browser and mobile games built for quick sessions. Dedicated client commissions will open soon.',
          tags: ['#Web Game', '#ComingSoon'],
          badge: 'Coming Soon',
          comingSoon: true,
        },
      ],
    },
    spread3: {
      chapter: 'Chapter 03',
      runningHead: 'Process',
      title: 'A simple, clear\n4-step process',
      lead: 'Direct 1:1 communication with zero middle layers keeps your intent intact through delivery.',
      note: 'Progress builds are shared at every milestone, with direct replies within 24 hours on weekdays.',
      steps: [
        {
          step: '01',
          title: 'Consultation',
          description: 'Share your goals and requirements to receive a free, transparent estimate.',
        },
        {
          step: '02',
          title: 'Planning',
          description: 'Define exact features, visual structure, and delivery schedule together.',
        },
        {
          step: '03',
          title: 'Development',
          description: 'Build with scheduled check-ins so your feedback shapes the product early.',
        },
        {
          step: '04',
          title: 'Delivery',
          description: 'Complete final review, hand over all deliverables, and outline ongoing support.',
        },
      ],
    },
    spread4: {
      chapter: 'Chapter 04',
      runningHead: 'Featured Apps',
      apps: [
        {
          id: 'lumio',
          name: 'Lumio',
          badge: 'AI Flashcard & Apple Watch Study App',
          quote: 'One photo, tomorrow’s review',
          description:
            'Take a photo of your notes or textbook and let AI distill key points into flashcards automatically. Forgetting-curve reminders and direct Apple Watch sync let you review cards right from your wrist.',
          tags: ['Camera AI Cards', 'Apple Watch Sync', 'iOS / watchOS', 'Swift', 'Spaced Repetition'],
          cta: 'View Lumio',
          url: 'https://lumioapp.win',
        },
        {
          id: 'posepik',
          name: 'PosePik',
          badge: 'AI Solo & Couple Pose Guide App',
          description:
            'Natural, confident framing for both solo portraits and couple snapshots. PosePik supports 1-person and 2-person shooting modes on iOS, recommending fitting poses for each setting.',
          tags: ['AI Pose Guide', 'Solo & Couple Modes', 'iOS', 'Swift'],
          cta: 'View PosePik',
          url: 'https://posepik.com',
        },
      ],
    },
    spread5: {
      chapter: 'Chapter 05',
      runningHead: 'Web Games',
      title: 'Original\nWeb Games',
      description:
        'Playable browser games designed and coded in-house at iAhtti. Click either edition to launch directly in your browser.',
      note: 'No installation required. Built to run smoothly in modern desktop and mobile browsers.',
      games: [
        {
          id: 'coindash',
          name: 'Coin Dash',
          description:
            'A brisk speed-action game where you collect as many coins as possible before the clock expires. Sharp reflexes decide your high score.',
          tags: ['#Action', '#Casual', '#Web'],
          cta: 'Play Coin Dash',
          url: 'https://junepio.github.io/coindash/',
        },
        {
          id: 'spacerock',
          name: 'Space Rock',
          description:
            'An arcade space shooter where you weave through and shatter incoming asteroid fields. Survive as long as you can in deep space.',
          tags: ['#Shooter', '#Arcade', '#Web'],
          cta: 'Play Space Rock',
          url: 'https://junepio.github.io/SpaceRock/',
        },
      ],
    },
    spread6: {
      chapter: 'Chapter 06',
      runningHead: 'Pricing & FAQ',
      pricingTitle: 'Honest Pricing',
      priceValue: '100,000',
      priceCurrency: 'KRW ~',
      priceCaption: 'Starting from',
      checklist: [
        'Custom quote tailored to exact project scope',
        'Direct 1:1 communication with the developer',
        'Free initial consultation and written estimate',
        'Electronic tax invoices & cash receipts (Registered Business)',
        'Post-delivery revision support and maintenance guide',
      ],
      pricingCta: 'Request a Free Quote',
      faqTitle: 'Frequently Asked Questions',
      faqs: [
        {
          id: 'faq-1',
          question: 'Can I commission a project without a business license?',
          answer:
            'Yes. Personal apps, side projects, and early startup prototypes are all welcome.',
        },
        {
          id: 'faq-2',
          question: 'How long does development usually take?',
          answer:
            'Simple websites typically take 1 to 2 weeks, and mobile apps take 4 to 8 weeks. Exact milestones are confirmed during consultation.',
        },
        {
          id: 'faq-3',
          question: 'Can I request adjustments during development?',
          answer:
            'Yes. Regular check-in builds are included, and working directly with one engineer keeps revisions fast and clear.',
        },
        {
          id: 'faq-4',
          question: 'How do payments and tax invoices work?',
          answer:
            'Standard terms are 50% upon contract and 50% upon delivery (flexible for smaller scopes). As a registered Korean business (261-76-00594), electronic tax invoices and cash receipts are issued for corporate and government-funded projects.',
        },
        {
          id: 'faq-5',
          question: 'What kinds of workflow automation can you build?',
          answer:
            'Excel and Google Sheets automation, web data collection and cleanup, scheduled batch tasks, and custom notification systems tailored to your daily routine.',
        },
      ],
    },
    spread7: {
      chapter: 'Chapter 07',
      runningHead: 'Contact & Colophon',
      title: 'Let us talk about\nyour next project',
      contactLabels: {
        phone: 'Phone',
        email: 'Email',
        hours: 'Response Hours',
        address: 'Studio Office',
      },
      contactValues: {
        phone: '+82-10-9591-0630',
        email: 'contact@iahtti.com',
        hours: 'Weekdays 09:00 - 18:00 KST (Reply within 24h)',
        address:
          '#4036, 3F, 11-41, Simin-daero 327beon-gil, Dongan-gu, Anyang-si, Gyeonggi-do, Republic of Korea',
      },
      businessInfo:
        'Company: iAhtti | Representative: Junyoung Lee | Business Reg.: 261-76-00594',
      copyright: '© 2026 iAhtti. All rights reserved.',
      formTitle: 'Quick Inquiry',
      fields: {
        nameLabel: 'Name / Company',
        namePlaceholder: 'Your name or organization',
        contactLabel: 'Email or Phone',
        contactPlaceholder: 'email@example.com or phone number',
        categoryLabel: 'Project Type',
        categoryPlaceholder: 'Select a category',
        categories: [
          { value: 'app', label: 'Mobile App (iOS / Android)' },
          { value: 'web', label: 'Website Development' },
          { value: 'automation', label: 'Workflow Automation' },
          { value: 'other', label: 'Other Inquiry' },
        ],
        messageLabel: 'Project Details',
        messagePlaceholder: 'Share what you want to build, target timeline, and rough budget',
      },
      submitCta: 'Send Inquiry',
      submittingLabel: 'Sending inquiry...',
      validationError: 'Please fill in your name, contact info, project type, and message.',
      successTitle: 'Inquiry received',
      successBody: 'Thank you for reaching out. You will receive a direct reply within 24 hours on weekdays.',
      sendAnother: 'Send Another Inquiry',
      fallbackNotice:
        'Direct submission hit a temporary issue. Use the button below to send via your email app.',
      openMailClient: 'Open in Email App',
      closeBookCta: 'Close Book',
    },
  },
};
