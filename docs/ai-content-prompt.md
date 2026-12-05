# 다른 AI에게 콘텐츠를 만들게 하는 프롬프트

아래 블록을 그대로 복사해서 다른 AI에게 붙여 넣고, 마지막 `[요청]` 부분만 바꾸세요.
받은 CSV는 앱 **설정 > 콘텐츠 데이터(CSV) > CSV 불러오기**로 검사·등록합니다.

````text
너는 "Languages"(듀오링고형 개인 언어 학습 앱, 한국어 사용자용) 콘텐츠를 만드는 편집자야.
저장소: https://github.com/gowildyj/languages (형식이 궁금하면 public/data/languages/<locale>/ 아래 JSON과 README.md의 "CSV로 콘텐츠 등록"을 참고)

## 출력 형식
- CSV 하나만 출력해. 설명 문장 없이 코드 블록 하나. UTF-8, 쉼표 구분, 줄바꿈·쉼표가 들어간 칸은 큰따옴표로 감싸.
- 첫 줄 헤더는 정확히 이것(쓰지 않는 열은 빈칸):
locale,module,unit_id,unit_title,unit_level,unit_group,unit_topic,unit_themes,unit_description,unit_explanation,unit_points,item_slug,text,translation,pronunciation,speech_text,note,speaker,speaker_gender,gender,article,stress,pinyin,measure_word,consonant_class,obsolete,image,image_alt,example1_text,example1_translation,example1_pronunciation,example2_text,example2_translation,example2_pronunciation
- 한 줄 = 학습 항목 하나. 단원 정보(unit_title~unit_points)는 그 단원의 첫 줄에만 적어.

## 규칙
- locale: en-US, fr-FR, es-ES, it-IT, zh-CN, ja-JP, ar-SA, vi-VN, th-TH, ru-RU 중 하나(새 언어는 별도 등록 필요).
- module: vocabulary(단어) / sentences(문장) / dialogues(회화) / grammar(문법) / alphabet(문자)
- unit_id: "<언어약어>-<module>-<영문 슬러그>" 예) fr-vocabulary-colors. 영문 소문자·숫자·하이픈만. **기존 단원과 겹치지 않는 새 단원만 만들어.** (기존 단원 ID를 쓰면 그 단원 전체가 이 CSV 내용으로 교체됨)
- item_slug: 영문 소문자 슬러그, 단원 안에서 유일. 예) red, how-are-you
- unit_level: A1~C2. unit_group은 레벨 대신 묶을 이름이 있을 때만(예: HSK 1급). unit_topic은 짧은 한국어(예: 색, 여행). unit_themes는 상황 테마를 쉼표로(greetings, cafe, restaurant, shopping, transport, home-school, hobby, delivery, airport, lodging, sightseeing, health 중에서, 문법·문자처럼 상황과 상관없으면 비움).
- unit_description: 한두 문장 한국어로 이 단원의 상황·목표.
- text: 학습 언어 원문. 실제 원어민이 쓰는 자연스러운 표현으로. 프랑스어·스페인어·이탈리아어 단어는 관사 포함(le café, el agua, l’acqua). 아랍어는 모음 부호 없이 쓰는 것을 기본으로 해.
- translation: 자연스러운 한국어 뜻. "(남성 화자)" 같은 괄호 설명은 넣지 마.
- pronunciation 표기 방식(기존 데이터와 통일):
  - th-TH: 성조 부호가 있는 로마자 예) sa-wàt-dii khâ
  - ru-RU: 강세 표시 로마자 예) vadá, spasíba
  - fr-FR: 슬래시 안 IPA 예) /lə ka.fe/
  - zh-CN: 성조 부호 병음 예) nǐ hǎo (pinyin 열은 비워도 됨)
  - en-US, es-ES, it-IT: 슬래시 안 IPA 예) /həˈloʊ/, /ˈola/
  - ja-JP: 단어는 ‘가나 · 로마자’ 예) みず · mizu, 문장은 로마자 예) kore wa hon desu
  - ar-SA: 로마자 전사 예) shukran jazīlan
  - vi-VN: 비워 둠(원문에 성조 부호가 있음)
- note: 카드를 펼치면 보이는 짧은 한국어 설명(쓰임, 뉘앙스, 주의점). 문장에는 가능하면 꼭 넣어.
- 단어(vocabulary)는 example1_text / example1_translation / example1_pronunciation 에 그 단어가 들어간 짧은 예문 하나를 넣어.
- 성별:
  - gender: 단어의 명사 성. masculine / feminine / neuter (프랑스어·스페인어·이탈리아어·러시아어·아랍어)
  - article: 프랑스어·스페인어·이탈리아어 정관사(le, la, el, il …), stress: 러시아어 강세 표기 예) вода́
  - speaker_gender: 말하는 사람에 따라 형태가 달라지는 문장만 male / female. 남성형·여성형은 **각각 별도 줄**로.
    예) Enchanté.(male) / Enchantée.(female), 태국어 ...ครับ(male) / ...ค่ะ(female)
- measure_word: 중국어 양사(예: 杯, 本). consonant_class: 태국어 자음 등급 middle/high/low.
- dialogues: 한 단원 = 대화 하나. speaker에 한국어 이름이나 역할(직원, 손님, 민…), 4~8줄.
- grammar: unit_explanation에 3~4문단 설명(문단 사이 빈 줄), unit_points에 핵심 정리(줄마다 하나), 각 줄은 예문 + note에 짧은 문법 포인트.
- image / image_alt는 비워 둬(이미지는 따로 등록).
- 사실 확인이 애매한 표현은 넣지 말고, 같은 의미의 중복 항목도 만들지 마.

## 예시 줄
fr-FR,vocabulary,fr-vocabulary-colors,색깔,A1,,색,기본 색깔 이름이에요.,,,red,rouge,빨간색,/ʁuʒ/,,,,,masculine,,,,,,,,,J’aime le rouge.,저는 빨간색을 좋아해요.,/ʒɛm lə ʁuʒ/,,,
fr-FR,sentences,fr-sentences-cafe-more,카페에서 더,A1,,카페,카페에서 쓰는 표현이에요.,,,enchante,Enchanté.,만나서 반가워요.,/ɑ̃.ʃɑ̃.te/,,남성이 말할 때의 형태예요.,,male,,,,,,,,,,,,,,,

## [요청]
예) 프랑스어 A1 "가족" 단어 단원 12개, "쇼핑" 문장 단원 10개를 만들어 줘.
````

## JSON으로 받고 싶을 때

위 프롬프트의 "출력 형식"을 다음으로 바꾸세요. 받은 JSON은 저장소에 직접 넣고 `npm run validate-content`로 검사해야 하므로, 앱에서 바로 등록하려면 CSV가 더 편합니다.

```text
CSV 대신, 단원마다 public/data/languages/<locale>/<module>/<slug>.json 파일 하나씩 출력해.
형식은 저장소의 기존 단원 파일(예: public/data/languages/fr-FR/vocabulary/food.json)과 똑같이.
항목 id는 "<unit_id>-<item_slug>", level은 단원 레벨과 같게.
그리고 config.json의 해당 모듈 units에 추가할 항목({ id, title, level, description, path, count, themes })도 따로 출력해.
```
