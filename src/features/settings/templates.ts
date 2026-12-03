/** Copy-ready JSON templates for registering content. Keep in sync with src/types/content.ts. */
export const TEMPLATES: { id: string; title: string; file: string; body: unknown }[] = [
  {
    id: 'language', title: '언어 등록', file: 'public/data/languages.json → languages[]',
    body: { locale: 'pt-BR', name: '브라질 포르투갈어', nativeName: 'Português (Brasil)', flag: 'br', greeting: { text: 'Olá!', translation: '안녕하세요', pronunciation: 'o.ˈla' } },
  },
  {
    id: 'unit', title: '단원 manifest', file: 'public/data/languages/<locale>/config.json → modules[].units[]',
    body: { id: 'pt-vocabulary-food', title: '음식과 음료', level: 'A1', topic: '음식', description: '식당과 카페에서 쓰는 기본 단어예요.', path: 'data/languages/pt-BR/vocabulary/food.json', count: 1 },
  },
  {
    id: 'vocabulary', title: '단어 단원', file: 'public/data/languages/<locale>/vocabulary/<slug>.json',
    body: { schemaVersion: 1, id: 'pt-vocabulary-food', title: '음식과 음료', level: 'A1', topic: '음식', description: '식당과 카페에서 쓰는 기본 단어예요.', items: [
      { id: 'pt-vocabulary-food-water', locale: 'pt-BR', type: 'vocabulary', level: 'A1', text: 'a água', translation: '물', pronunciation: 'a ˈa.ɡwɐ',
        note: '여성 명사예요.', image: { path: 'media/images/water.webp', alt: '유리잔에 담긴 물' },
        examples: [{ text: 'Um copo de água, por favor.', translation: '물 한 잔 주세요.', pronunciation: 'ũ ˈkɔ.pu dʒi ˈa.ɡwɐ' }] },
    ] },
  },
  {
    id: 'sentences', title: '문장 단원', file: 'public/data/languages/<locale>/sentences/<slug>.json',
    body: { schemaVersion: 1, id: 'pt-sentences-greetings', title: '인사', level: 'A1', topic: '인사', description: '매일 나누는 기본 인사예요.', items: [
      { id: 'pt-sentences-greetings-hello', locale: 'pt-BR', type: 'sentences', level: 'A1', text: 'Obrigado!', translation: '감사합니다.', pronunciation: 'o.bɾi.ˈɡa.du', speakerGender: 'male',
        note: '말하는 사람이 여성이면 Obrigada!' },
    ] },
  },
  {
    id: 'dialogues', title: '회화 단원', file: 'public/data/languages/<locale>/dialogues/<slug>.json',
    body: { schemaVersion: 1, id: 'pt-dialogues-cafe', title: '카페에서 주문하기', level: 'A1', topic: '일상', description: '커피를 주문하고 계산해 봐요.', items: [
      { id: 'pt-dialogues-cafe-1', locale: 'pt-BR', type: 'dialogues', level: 'A1', speaker: '직원', text: 'O que vai ser?', translation: '뭐 드릴까요?' },
      { id: 'pt-dialogues-cafe-2', locale: 'pt-BR', type: 'dialogues', level: 'A1', speaker: '손님', text: 'Um café, por favor.', translation: '커피 한 잔 주세요.' },
    ] },
  },
  {
    id: 'grammar', title: '문법 단원', file: 'public/data/languages/<locale>/grammar/<slug>.json',
    body: { schemaVersion: 1, id: 'pt-grammar-articles', title: '정관사 o · a', level: 'A1', topic: '명사', description: '명사의 성과 정관사',
      explanation: ['포르투갈어 명사는 남성 또는 여성입니다.', '정관사는 남성 o, 여성 a입니다.'], points: ['남성: o / os', '여성: a / as'], items: [
        { id: 'pt-grammar-articles-m', locale: 'pt-BR', type: 'grammar', level: 'A1', text: 'O livro é bom.', translation: '그 책은 좋아요.', note: '남성 명사 → o' },
      ] },
  },
  {
    id: 'alphabet', title: '문자 단원', file: 'public/data/languages/<locale>/alphabet/<slug>.json',
    body: { schemaVersion: 1, id: 'pt-alphabet-sounds', title: '철자와 소리', level: 'A1', topic: '문자', description: '대표 단어로 소리를 들어 보세요.', items: [
      { id: 'pt-alphabet-sounds-ao', locale: 'pt-BR', type: 'alphabet', level: 'A1', text: 'ão', translation: '코로 울리는 아웅', pronunciation: '/ɐ̃w̃/', speechText: 'pão', note: 'pão · 빵' },
    ] },
  },
]
