# Languages

태국어, 러시아어, 프랑스어, 중국어를 한국어로 공부하는 개인 학습 앱입니다. 듣기가 중심입니다. 모든 원문은 글자나 스피커를 누르면 바로 들을 수 있고, 목록 전체를 원하는 속도·횟수·간격으로 반복해서 들을 수 있습니다.

## 화면 구성

한 번에 한 언어(코스)에 집중하는 구조입니다. 하단 탭(모바일)·사이드바(PC): **홈 / 듣기 / 복습 / 설정**.

- **언어 선택** `#/languages`: 첫 방문 시 표시. 홈 상단의 언어 이름을 눌러 언제든 변경
- **코스 홈** `#/learn/<locale>`: 이어서 학습 카드, 오늘의 듣기 목표·연속 학습일·최근 7일, 모듈 타일(들은 항목 진행률), 퀴즈·집중 듣기
- **모듈** `#/learn/<locale>/<module>`: 상단 고정 도구 막대(전체 듣기, 원문/뜻 숨기기, 재생 설정)
  - 문장: 주제별 묶음, 검색 · 단어: 목록 ↔ 플래시카드(뒤집기, 스와이프, 알아요/다시 볼게요)
  - 문자·발음: 글자 타일(태국어 자음 등급 색, 미사용 문자 표시) · 회화: 화자별 말풍선·음성 · 문법: 설명, 핵심 정리, 예문
- **듣기 퀴즈** `#/practice/<locale>`: 소리를 듣고 뜻 고르기 10문제, 느리게 듣기, 틀린 항목은 복습 목록에 자동 추가
- **집중 듣기** `#/listen`: 현재 항목, 진행률·반복 회차, 이전/다음, 재생 설정, 재생 목록
- **복습** `#/review`: 즐겨찾기, 다시 볼 항목
- **설정** `#/settings`: 학습 언어, 하루 목표, 재생, 발음 표기, 기기 음성 확인, 백업 내보내기/불러오기, 기록 초기화

목록 행은 원문·뜻·스피커·즐겨찾기만 표시하며 재생 상태는 스피커 아이콘으로만 나타냅니다. 미니 플레이어는 전체 듣기 중에만 나타납니다. 오늘의 목표와 연속 학습일은 실제로 재생이 시작된 횟수로만 계산합니다.

## 로컬 실행

Node.js 22.18 이상(CI는 24)과 npm을 사용합니다.

```sh
npm ci
npm run dev
```

개발 서버의 `/languages/`를 엽니다.

```sh
npm run lint
npm run typecheck
npm test
npm run validate-content
npm run build
```

## 콘텐츠 추가

```
public/data/languages.json                       언어 목록(이름, 대표 글자, 인사말)
public/data/languages/<locale>/config.json       모듈 순서·제목·설명과 묶음(collection) 경로
public/data/languages/<locale>/<module>/*.json   묶음 파일: title, intro?, points?, items
```

- 모듈은 `collections` 배열로 여러 묶음 파일을 가집니다. 예: `sentences/greetings.json`, `sentences/everyday.json`.
- 항목은 전역 고유 `id`, `locale`, `type`, `text`, `translation`, `level`을 갖고, 선택적으로 `pronunciation`, `speechText`(글자 이름·대표 단어처럼 읽을 텍스트가 다를 때), `note`, `image`, `speaker`(회화 필수), 언어별 `details`(태국어 consonantClass/obsolete, 러시아어 stress/gender, 프랑스어 gender/article, 중국어 pinyin/measureWord)를 가집니다.
- 새 로케일은 `src/types/content.ts`의 스키마에 추가합니다. `npm run validate-content`가 스키마, 중복 ID, 로케일·유형 불일치, 이미지와 예문 참조를 검사합니다.
- 이미지는 `npm run optimize-image -- <원본 이미지> <이미지 ID>`로 WebP를 만든 뒤 `media/images/<id>.webp` 경로와 대체 텍스트를 기록합니다.

## 저장

재생·표시 설정과 학습 언어·하루 목표는 localStorage(버전 포함), 최근 학습·듣기, 즐겨찾기, 단어 상태, 들은 항목, 일별 재생 수는 IndexedDB(`languages` DB, 버전 1)에 저장됩니다. 설정 화면에서 JSON 백업(`schemaVersion: 1`)을 내보내고 불러올 수 있으며, 불러올 때 형식을 검증합니다. [브라우저 음성 재생](docs/audio.md)

## GitHub Pages

`.github/workflows/pages.yml`은 `main` 대상 PR에서 검사와 빌드를 실행하고, `main`에 반영되면 같은 검사를 통과한 `dist/`를 배포합니다. 최초 배포 전에 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정해야 합니다.

Vite `base`는 `/languages/`입니다. 데이터와 이미지 URL은 `import.meta.env.BASE_URL` 기준으로 만들고, 화면 주소는 HashRouter가 처리하므로 어느 화면에서든 새로고침할 수 있습니다.
