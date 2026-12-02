# Languages

태국어, 러시아어, 프랑스어, 중국어를 한국어로 공부하는 개인 학습 앱입니다. 문자와 발음, 이미지 단어 카드, 문장, 짧은 회화와 문법 예문을 들을 수 있습니다.

## 로컬 실행

Node.js 24와 npm을 사용합니다.

```sh
npm ci
npm run dev
```

개발 서버의 `/languages/`를 엽니다. 예를 들어 태국어 문장 화면은 `/languages/#/learn/th-TH/sentences`입니다.

```sh
npm run lint
npm run typecheck
npm test
npm run validate-content
npm run build
```

## 콘텐츠 추가

`public/data/languages.json`에 언어를 등록하고 `public/data/languages/<locale>/config.json`의 모듈에 제목과 데이터 경로를 지정합니다. 새 로케일은 `src/types/content.ts`의 스키마와 음성 생성 설정에도 추가합니다. 단원 파일의 각 항목은 전역 고유 ID, 로케일, 유형, 원문, 한국어 뜻, 레벨과 음원 참조를 갖습니다. 다른 단원의 예문은 ID로 참조합니다. 이미지는 `npm run optimize-image -- <원본 이미지> <이미지 ID>`로 WebP를 생성한 뒤 상대 경로와 대체 텍스트를 기록합니다.

설정은 브라우저 localStorage에, 최근 학습과 듣기, 즐겨찾기, 단어 학습 상태는 버전이 있는 IndexedDB에 저장됩니다. [음원 생성 방법](docs/audio.md)

## GitHub Pages

`.github/workflows/pages.yml`은 `main` 대상 PR에서 검사와 빌드를 실행합니다. `main`에 반영된 뒤에는 동일한 검사에 통과한 `dist/`를 배포합니다. 최초 배포 전에 저장소 관리자 권한으로 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정합니다.

Vite의 기본 경로는 `/languages/`입니다. 콘텐츠와 미디어 URL은 이 경로를 사용하며, 화면 주소는 HashRouter가 처리하므로 단원에서 새로고침할 수 있습니다.
