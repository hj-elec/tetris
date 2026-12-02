/**
 * 게임 목록 관리 파일
 * 새로운 게임을 추가할 때는 아래 GAMES 배열에 항목을 추가하기만 하면 메인 화면에 자동 반영됩니다.
 */
export const GAMES = [
  {
    id: 'tetris',
    number: '01',
    title: '네온 테트리스 (NEON TETRIS)',
    description: '고스트 피스, 홀드, 7-Bag 시스템과 네온 이펙트가 적용된 클래식 블록 퍼즐 게임입니다.',
    icon: '🧱',
    path: './games/tetris/index.html',
    ready: true
  },
  {
    id: 'galaga',
    number: '02',
    title: '갤러그 (GALAGA)',
    description: '우주 해충 편대를 격추하고 스테이지를 클리어하는 레트로 아케이드 슈팅 게임입니다.',
    icon: '🚀',
    path: './games/galaga/index.html',
    ready: false // 추후 갤러그 완성 후 true로 변경하면 즉시 실행됩니다!
  }
];
