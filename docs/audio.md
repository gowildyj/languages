# 시범 음원

저장소에 포함된 MP3는 eSpeak NG 합성음입니다. 문자 카드는 글자 이름이나 대표 단어를 재생할 수 있도록 `speechText`를 사용합니다. 음원 ID가 매니페스트에 없으면 지원되는 언어에 한해 브라우저의 기기 음성을 임시로 사용합니다. 재생 오류가 발생하면 화면에서 다시 시도할 수 있습니다.

## 로컬 음원 생성

eSpeak NG와 FFmpeg를 설치하고 `npm run generate-audio`를 실행합니다. 다른 위치의 eSpeak NG 실행 파일은 `LANGUAGES_ESPEAK`에 지정합니다. 매니페스트는 로케일, 음성, 출력 경로와 입력 해시를 기록하며 변경되지 않은 MP3가 있으면 그대로 사용합니다.

## Google Cloud Chirp 3 HD로 교체

필요할 때 권한과 결제가 설정된 프로젝트에서 ADC를 구성합니다. Google Cloud Text-to-Speech의 음성 목록에서 각 로케일이 지원되는지 확인하고, `LANGUAGES_GOOGLE_PROJECT`와 `LANGUAGES_VOICE_TH_TH`, `LANGUAGES_VOICE_RU_RU`, `LANGUAGES_VOICE_FR_FR`, `LANGUAGES_VOICE_ZH_CN`을 설정한 뒤 `npm run generate-audio -- --google`을 실행합니다. 브라우저는 사전 생성 파일만 사용합니다.

개별 재생과 전체 듣기는 재생 속도, 항목 반복 횟수, 간격을 공유합니다. 전체 듣기는 목록 반복을 켤 수 있습니다. 항목 반복이 무한이면 정지하거나 다른 항목을 선택할 때까지 같은 항목에 머무릅니다. 잠금 화면과 백그라운드 재생은 실기기 검증 대상입니다.
