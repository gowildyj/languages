# Languages

태국어, 러시아어, 프랑스어, 중국어를 한국어로 공부하는 개인 학습 앱입니다. 듣기가 중심입니다. 모든 원문은 글자나 스피커를 누르면 바로 들을 수 있고, 목록 전체를 원하는 속도·횟수·간격으로 반복해서 들을 수 있습니다.

## 화면 구성

한 번에 한 언어(코스)에 집중합니다. 하단 탭(모바일)·사이드바(PC): **홈 / 듣기 / 퀴즈 / 복습 / 설정**. 언어 목록은 한국어 이름 가나다순입니다.

- **언어 선택** `#/languages`: 국기, 현지어 이름, 한국어 이름
- **코스 홈** `#/learn/<locale>`: 이어서 학습, 오늘의 듣기 목표·연속 학습일, 모듈 타일(문자·문법 / 단어·문장 / 회화·퀴즈), 집중 듣기
- **모듈** `#/learn/<locale>/<module>`: 단원 목록을 레벨별로 묶어 표시(레벨 필터, 단원이 많으면 검색). 문자는 모든 글자를 한 화면에 표시
- **단원** `#/learn/<locale>/<module>/<unitId>`: 단원 설명(문법은 여러 문단 설명 + 핵심 정리), 전체 듣기 / 카드 보기, 학습 카드
  - 카드(또는 회화 말풍선)를 누르면 재생, 별 아래 펼치기로 설명·예문(예문도 눌러서 재생)
  - 상단 막대에서 원문(발음 포함)·한국어 가리기. 가려진 부분은 같은 크기의 회색 블록이며, 누르면 그 항목만 보기/가리기
  - 단어·문장 카드는 오른쪽 테두리 색으로 아는(초록)/모르는(빨강) 항목 표시
- **카드 보기** `#/cards/<locale>/<module>/<unitId>`: 범위(전체/즐겨찾기/아직 안 한/모르는/아는, 다중 선택), 카드 수, 원문 먼저/뜻 먼저, 순서 섞기 → 한 화면 플래시카드(몰라요/알아요, 이전/다음). ‘자동’을 켜면 재생 설정대로 소리를 들려주며 카드가 저절로 넘어가고, 들은 뒤 답이 열립니다.
- **퀴즈** `#/practice/<locale>` → `/setup` → `/play`: ① 범위(단어·문장 단원 여러 개, 모듈 전체, 또는 단원 페이지의 ‘이 단원으로 퀴즈’) ② 문제 언어(학습 언어/한국어/랜덤) × 유형(객관식, 객관식·듣기, 주관식, 주관식·듣기, 다중 선택, 마지막 설정 기억) ③ 풀이. 객관식은 누르면 바로 채점, 주관식은 띄어쓰기·문장부호·악센트를 무시하고 맞게 입력하는 즉시 정답 처리. 결과 칸을 누르면 정답을 들려줍니다.
  - 학습 언어 문제: 읽고 뜻 고르기 / 듣고 뜻 고르기 / 듣고 받아쓰기
  - 한국어 문제: 뜻 보고 원문 고르기 / 뜻 보고 원문 소리 고르기 / 뜻 보고 원문 쓰기
- **집중 듣기** `#/listen`: 언어·모듈 선택, 모듈 전체 또는 단원 하나, 진행률·반복 회차, 이전/다음. 전체 듣기 중 하단 재생바를 누르면 같은 플레이어가 펼쳐집니다.
- **복습** `#/review`: 즐겨찾기, 모르는 항목
- **설정** `#/settings`: 학습 언어, 하루 목표, 재생(속도, 반복 1/2/3/5/10/∞, 간격 0/1/2/3/5/10초, 전체 듣기에서 한국어 뜻 읽기 끄기/원문 앞/원문 뒤, 목록 반복, 순서 랜덤, 발음 보기), 언어별 기기 음성 선택, 백업, 콘텐츠 등록 양식(JSON 복사)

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
public/data/languages.json                        언어 목록: locale, name, nativeName, flag, color?, greeting
public/data/languages/<locale>/config.json        모듈과 단원 manifest(id, title, level, topic, description, path, count)
public/data/languages/<locale>/<module>/<slug>.json  단원 파일: title, level, topic?, description?, explanation?, points?, items
public/media/flags/<flag>.svg                     원형 국기 (flag-icons, MIT)
```

- 로케일은 `ll-CC` 형식이라 `pt-BR`, `pt-PT`처럼 같은 언어의 변형을 따로 등록할 수 있고, 국기도 데이터로 지정합니다. 코드 수정은 필요 없습니다.
- 언어 색은 `color`(예: `#2f6bff`)로 지정할 수 있고, 없으면 로케일에서 일정한 밝기·채도의 고유 색을 자동으로 만듭니다(`src/core/content/colors.ts`).
- 단원의 `group`(예: `HSK 1급`)을 지정하면 모듈 화면에서 레벨 대신 그 이름으로 묶입니다. 중국어 단어에는 HSK 1~3급(HSK 2.0 목록 기준) 단원이 있습니다.
- 단원은 manifest로만 목록을 만들고, 단원 파일은 열 때 하나씩 불러옵니다. 단원이 수천 개여도 목록 화면은 config.json만 읽습니다.
- 항목 ID는 반드시 `<단원 ID>-`로 시작합니다(진행률을 manifest만으로 계산). manifest의 `count`는 항목 수와 같아야 합니다.
- 항목: `text`, `translation`, `pronunciation?`, `note?`(펼치면 보이는 설명), `examples?`([{text, translation, pronunciation?}]), `image?`, `speechText?`(글자 이름처럼 읽을 텍스트가 다를 때), `speaker`(회화), 언어별 `details`.
- 설정 화면의 **콘텐츠 등록 양식**에서 유형별 JSON을 복사할 수 있습니다. 등록 후 `npm run validate-content`가 스키마, 중복 ID, ID 접두사, manifest 일치, 이미지·국기 파일을 검사합니다.
- 이미지는 정사각형으로 준비해 `npm run optimize-image -- <원본 이미지> <이미지 ID>`로 800×800 WebP를 만든 뒤 경로와 대체 텍스트를 기록합니다. 비율과 잘리는 영역은 [이미지 준비](docs/images.md)를 보세요.

## 저장

재생·표시 설정과 학습 언어·하루 목표는 localStorage(버전 포함), 최근 학습·듣기, 즐겨찾기, 단어 상태, 들은 항목, 일별 재생 수는 IndexedDB(`languages` DB, 버전 1)에 저장됩니다. 설정 화면에서 JSON 백업(`schemaVersion: 1`)을 내보내고 불러올 수 있으며, 불러올 때 형식을 검증합니다. [브라우저 음성 재생](docs/audio.md)

## 업데이트와 홈 화면 앱

빌드할 때마다 `version.json`(커밋 + 빌드 시각)이 함께 배포됩니다. 앱은 시작할 때, 다시 화면에 나타날 때(홈 화면 앱을 다시 열 때), 그리고 30분마다 이 파일을 캐시 없이 확인합니다. 새 버전이 있으면 상단에 작은 알림이 뜨고, ‘업데이트’를 누르면 같은 화면으로 새로고침합니다. 업데이트 직후에는 완료 알림이 한 번 표시됩니다. 설정 > 앱 정보에서 현재 버전 확인과 수동 업데이트 확인이 가능합니다. 학습 기록과 설정은 브라우저 저장소에 있어 업데이트해도 유지됩니다.

`public/manifest.webmanifest`와 `public/icons/`가 홈 화면 앱의 이름·아이콘·standalone 모드를 정의합니다.

## GitHub Pages

`.github/workflows/pages.yml`은 `main` 대상 PR에서 검사와 빌드를 실행하고, `main`에 반영되면 같은 검사를 통과한 `dist/`를 배포합니다. 최초 배포 전에 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 설정해야 합니다.

Vite `base`는 `/languages/`입니다. 데이터와 이미지 URL은 `import.meta.env.BASE_URL` 기준으로 만들고, 화면 주소는 HashRouter가 처리하므로 어느 화면에서든 새로고침할 수 있습니다.
