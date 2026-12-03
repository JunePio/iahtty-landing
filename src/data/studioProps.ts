import type { Lang } from './pages';

export interface StudioPropSpec {
  id: string;
  spreadIndex: number;
  side: 'left' | 'right';
  modelPath: string;
  position: [number, number, number];
  rotation: [number, number, number];
  targetScale: number;
  label: Record<Lang, string>;
  note: Record<Lang, string>;
}

const modelUrl = (file: string) => `${import.meta.env.BASE_URL}models/${file}`;

/**
 * 12 signature 3D studio tabletop props generated via Hi3D MCP (v3.0 quality PBR).
 * Positioned within the desktop viewport margins beside the hardcover book so every prop
 * is clearly visible and grounded on the studio surface.
 */
export const STUDIO_PROPS: StudioPropSpec[] = [
  {
    id: 'books-stack',
    spreadIndex: 0,
    side: 'left',
    modelPath: modelUrl('books-stack.glb'),
    position: [-1.85, -0.78, -0.1],
    rotation: [0.06, 0.48, 0],
    targetScale: 0.92,
    label: { ko: '린넨 양장 미니 북', en: 'Linen Hardcover Stack' },
    note: {
      ko: '기획부터 출시까지 한 권의 책처럼 차곡차곡 쌓이는 아이아띠의 개발 아카이브입니다.',
      en: 'Every project is documented and crafted carefully from initial outline to final release.',
    },
  },
  {
    id: 'fountain-pen',
    spreadIndex: 0,
    side: 'right',
    modelPath: modelUrl('fountain-pen.glb'),
    position: [1.85, -0.78, 0.08],
    rotation: [0.06, -0.52, 0],
    targetScale: 0.95,
    label: { ko: '딥 네이비 브라스 만년필', en: 'Navy & Brass Fountain Pen' },
    note: {
      ko: '아이디어를 첫 문장으로 옮기는 순간, 스튜디오의 모든 프로젝트가 시작됩니다.',
      en: 'Every software build starts with a clear sentence written before the first line of code.',
    },
  },
  {
    id: 'cat',
    spreadIndex: 1,
    side: 'left',
    modelPath: modelUrl('cat.glb'),
    position: [-2.22, -0.82, 0.05],
    rotation: [0.04, 0.45, 0],
    targetScale: 0.84,
    label: { ko: '치즈태비 고양이', en: 'Ginger Tabby Studio Cat' },
    note: {
      ko: '1인 개발 스튜디오 작업실의 든든한 감수 담당. 차분하고 따뜻한 소통 분위기를 닮았습니다.',
      en: 'A quiet studio companion reflecting the calm, approachable 1:1 collaboration at iAhtti.',
    },
  },
  {
    id: 'coffee',
    spreadIndex: 1,
    side: 'right',
    modelPath: modelUrl('coffee.glb'),
    position: [2.22, -0.82, 0.08],
    rotation: [0.05, -0.38, 0],
    targetScale: 0.74,
    label: { ko: '테라코타 머그 라떼', en: 'Terracotta Mug Latte' },
    note: {
      ko: '어렵고 딱딱한 외주 상담 대신, 따뜻한 라떼 한 잔처럼 편하게 무료 상담을 시작해 보세요.',
      en: 'Start your free consultation as comfortably as a warm coffee chat.',
    },
  },
  {
    id: 'laptop',
    spreadIndex: 2,
    side: 'left',
    modelPath: modelUrl('laptop.glb'),
    position: [-2.22, -0.82, 0.05],
    rotation: [0.05, 0.52, 0],
    targetScale: 0.84,
    label: { ko: '스튜디오 워크스테이션 노트북', en: 'Studio Laptop' },
    note: {
      ko: '반응형 웹사이트와 반복 업무를 줄여주는 자동화 프로그램이 탄생하는 메인 작업 도구입니다.',
      en: 'The daily workstation behind responsive websites and custom workflow automation tools.',
    },
  },
  {
    id: 'iphone',
    spreadIndex: 2,
    side: 'right',
    modelPath: modelUrl('iphone.glb'),
    position: [2.22, -0.82, 0.08],
    rotation: [0.04, -0.46, 0],
    targetScale: 0.82,
    label: { ko: '아이폰 테스트 디바이스', en: 'iPhone on Brass Stand' },
    note: {
      ko: 'Swift 네이티브 iOS 앱부터 스토어 심사·출시까지 실기기에서 직접 검증하며 완성합니다.',
      en: 'Every iOS and Android interface is verified hands-on before App Store and Play Store launch.',
    },
  },
  {
    id: 'vision-pro',
    spreadIndex: 3,
    side: 'left',
    modelPath: modelUrl('vision-pro.glb'),
    position: [-2.22, -0.82, 0.06],
    rotation: [0.05, 0.48, 0],
    targetScale: 0.82,
    label: { ko: '애플 비전프로', en: 'Apple Vision Pro' },
    note: {
      ko: '새로운 인터페이스와 공간적 시야를 탐구하며 더 나은 사용자 경험을 설계합니다.',
      en: 'Exploring spatial computing and new interfaces to design sharper product flows.',
    },
  },
  {
    id: 'drone',
    spreadIndex: 3,
    side: 'right',
    modelPath: modelUrl('drone.glb'),
    position: [2.22, -0.82, 0.08],
    rotation: [0.06, -0.46, 0],
    targetScale: 0.84,
    label: { ko: '쿼드콥터 드론', en: 'Foldable Studio Drone' },
    note: {
      ko: '높은 시야에서 전체 일정을 조망하듯, 상담·기획·개발·납품 4단계를 투명하게 관리합니다.',
      en: 'An aerial view of the whole timeline keeps every milestone predictable and clear.',
    },
  },
  {
    id: 'polaroid',
    spreadIndex: 4,
    side: 'left',
    modelPath: modelUrl('polaroid.glb'),
    position: [-2.22, -0.82, 0.06],
    rotation: [0.05, 0.5, 0],
    targetScale: 0.82,
    label: { ko: '폴라로이드 즉석카메라', en: 'Instant Polaroid Camera' },
    note: {
      ko: '사진 한 장으로 복습하는 루미오와 포즈 가이드 포즈픽의 카메라 영감이 담긴 오브제입니다.',
      en: 'A nod to the camera-first workflows powering both Lumio and PosePik.',
    },
  },
  {
    id: 'k2-rifle',
    spreadIndex: 5,
    side: 'left',
    modelPath: modelUrl('k2-rifle.glb'),
    position: [-2.24, -0.82, 0.06],
    rotation: [0.04, 0.35, 0],
    targetScale: 0.92,
    label: { ko: 'K2 소총 미니어처 (개머리판 펼침)', en: 'K2 Rifle Collectible Miniature' },
    note: {
      ko: '정교한 디테일과 아케이드 슈팅 게임의 타격감을 상징하는 개발자 개인 컬렉션 오브제입니다.',
      en: 'A personal studio collectible echoing the precision and arcade spirit of Space Rock.',
    },
  },
  {
    id: 'bass-guitar',
    spreadIndex: 6,
    side: 'left',
    modelPath: modelUrl('bass-guitar.glb'),
    position: [-2.22, -0.86, 0.06],
    rotation: [0.03, 0.42, 0],
    targetScale: 1.0,
    label: { ko: '딥 네이비 5현 베이스기타', en: '5-String Deep Navy Bass Guitar' },
    note: {
      ko: '곡의 중심을 단단히 잡는 5현 베이스처럼, 거품 없는 합리적 견적과 기본기를 지킵니다.',
      en: 'Like a steady 5-string bass line, honest pricing and solid fundamentals anchor every build.',
    },
  },
  {
    id: 'bouquet',
    spreadIndex: 7,
    side: 'left',
    modelPath: modelUrl('bouquet.glb'),
    position: [-2.22, -0.84, 0.06],
    rotation: [0.04, 0.42, 0],
    targetScale: 0.86,
    label: { ko: '테라코타 튤립 & 프리지아 꽃다발', en: 'Terracotta Tulip & Freesia Bouquet' },
    note: {
      ko: '끝까지 책장을 넘겨주셔서 감사합니다. 당신의 새로운 프로젝트 이야기를 기다리고 있습니다.',
      en: 'Thank you for reading to the final page. We look forward to hearing about your project.',
    },
  },
];

export function getPropsForSpread(spreadIndex: number): StudioPropSpec[] {
  return STUDIO_PROPS.filter((p) => p.spreadIndex === spreadIndex);
}
