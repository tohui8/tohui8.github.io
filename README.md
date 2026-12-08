# TOHUI STUDIO — 3D 인터랙티브 스튜디오 사이트

1인 AI 자동화 스튜디오·포트폴리오 사이트. 빌드 도구 없이 정적 파일만으로 동작하며
GitHub Pages / Cloudflare Pages에 그대로 올릴 수 있습니다.

- 목표 주소: https://tohui8.github.io/ (사용자 사이트 루트)
- 구성: `index.html` + `styles.css` + `main.js` + `assets/` + `og.png`
- 3D: Three.js r160 (UMD, unpkg CDN → 실패 시 jsDelivr → 실패 시 CSS 그라데이션 배경)

## 브랜드 바꾸기

`main.js` 맨 위의 `BRAND` 객체만 고치면 헤더·푸터·문서 제목이 함께 바뀝니다.

```js
var BRAND = {
  name: "TOHUI",              // 로고 옆 이름
  sub: "STUDIO",              // 작은 영문 라벨
  tagline: "1인 AI 자동화 스튜디오"
};
```

그 밖에 자주 고치는 곳:

| 무엇 | 파일 | 위치 |
| --- | --- | --- |
| 히어로 제목·소개·수치 | `index.html` | `<section class="hero">` |
| 작품 카드 3개 | `index.html` | `<div class="bento">` 안의 `article.work` |
| 작품 카드 이미지 | `assets/work-*.png` | 1200×675 |
| 서비스 4개 | `index.html` | `<div class="service-grid">` |
| 기술 태그 | `index.html` | `<ul class="stack-tags">` |
| 문의 링크(인스타·리틀리·GitHub) | `index.html` | `<section id="contact">` |
| 색상(시안·퍼플·민트) | `styles.css` | `:root` 의 `--cyan` `--violet` `--mint` |
| 3D 코어 그라데이션 | `main.js` | `paintCore()` 안의 `cA/cB/cC` |
| 3D 색 전환 | `main.js` | `PALETTE` 배열 |

## 3D 씬 구성

- 정이십면체 코어(면마다 시안→퍼플→민트 그라데이션) + 30모서리 와이어 케이지 + 궤도 링 2개
- 별 파티클 1,800개(모바일 900개), 위성 3개, 뒤쪽 글로우
- 마우스·터치 위치로 기울고, 스크롤 진행도에 따라 회전·카메라 거리·색조가 바뀌며
  히어로를 벗어나면 오브젝트가 비켜나고 캔버스가 흐려집니다.

## 로컬에서 보기

```sh
cd projects/ai-studio
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

## 검증 (2026-12-08, Chromium 159 / Playwright)

`tools/verify.py` 로 실제 브라우저에서 확인한 결과:

| 항목 | 결과 |
| --- | --- |
| 콘솔 에러 | 0건 (경고 1건: three.min.js UMD deprecation 안내) |
| pageerror | 0건 |
| WebGL 렌더 | draw call 9 · 삼각형 7,282 · 파티클 1,800 (모바일 900) |
| 데스크톱 1440×900 | 가로 넘침 없음(1440=1440), 히어로·카드·문의 정상 |
| 모바일 390×844 | 가로 넘침 없음(390=390), DPR 2 자동 제한 |
| 1024 / 768 / 1280 / 1920 | 넘침 없음 |
| 3D 틸트 | 카드 hover 시 rotateX 1.35° 적용 확인 |
| 모션 최소화 설정 | 한 프레임만 렌더(draw call 9), 모든 콘텐츠 표시 |
| Three.js CDN 차단 | 에러 0건, CSS 그라데이션 배경으로 자동 대체 |
| 스크롤 반응 | 진행 바 56.8%, 카메라·색조 전환 확인 |

스크린샷: `downloads/ai_studio_preview_desktop.png`, `downloads/ai_studio_preview_mobile.png`
(소프트웨어 렌더러 기준 22~57fps, 실제 GPU에서는 60fps 예상)

```sh
pip install playwright && python3 -m playwright install chromium
python3 tools/verify.py
```

## 배포

`deploy.sh` 가 저장소 확인 → 푸시 → Pages 활성화 → 라이브 확인까지 합니다.

```sh
./deploy.sh
```

**먼저 GitHub에 빈 공개 저장소가 있어야 합니다.** Pickle의 GitHub 연결에는 저장소 생성
권한이 없어서(`Resource not accessible by integration`) 저장소만 직접 만들어 주시면
나머지는 스크립트가 처리합니다.

1. https://github.com/new
2. Repository name: `tohui8.github.io` (Owner: tohui8, **Public**, README 추가 없이 Create)
3. 그 다음 `./deploy.sh` → https://tohui8.github.io/ 로 열립니다.

다른 이름의 저장소(예: `ai-studio`)로 올리면 주소가 `https://tohui8.github.io/ai-studio/` 가
되므로 `deploy.sh` 의 `REPO`·`URL` 과 `index.html` 의 `canonical`/`og:url`/`og:image` 도
함께 바꿔야 합니다.

## 접근성·성능 메모

- `prefers-reduced-motion` 이면 3D는 한 장면만 그리고 애니메이션을 멈춥니다.
- `devicePixelRatio` 는 최대 2로 제한, 모바일은 파티클 수·안티앨리어싱을 줄입니다.
- 탭이 백그라운드로 가면 렌더 루프를 멈춥니다.
- WebGL을 못 쓰는 환경에서는 CSS 그라데이션 배경으로 자동 대체됩니다.
- 캔버스는 `aria-hidden`, 카드는 전부 키보드로 접근 가능한 링크, 스킵 링크 제공.
