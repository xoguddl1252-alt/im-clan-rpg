# 《천하제일 임씨세가: 심마니의 회귀》 — Phaser 3 정식 프로젝트

## 폴더 구조
- `index.html`: 모바일·태블릿 전용 가로 모드 진입점 및 무협 HUD/스킬 아이콘 바
- `data/`: 10장 장편 콘텐츠를 코드와 분리해 관리하는 JSON 데이터 (`realms`, `skills`, `items`, `monsters`, `dialogues`, `maps`)
- `src/scenes/`: `BootScene`, `CutsceneScene`, `WorldScene`(넓은 스크롤 맵 + 충돌 벽), `UIScene`
- `src/systems/`: `CombatSystem.js`(전투 공식·숙련도), `SaveSystem.js`(로컬 자동 저장)
- `src/audio/`: `WuxiaAudio.js`(5음계 동양풍 BGM 및 필터링된 타격음)
- `assets/`: 배경·컷신·초상화·스프라이트 시트 리소스

## GitHub Pages 무료 배포 방법 (0원)
1. GitHub에서 새 Public 저장소(예: `im-clan-rpg`) 생성 후 이 폴더 전체를 업로드합니다.
2. 저장소 `Settings → Pages → Branch: main / (root)` 선택 후 Save 합니다.
3. 생성된 `https://<아이디>.github.io/im-clan-rpg/` 주소를 친구들에게 공유하면 모바일 브라우저에서 즉시 실행됩니다.
