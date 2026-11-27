import { WuxiaAudio } from '../audio/WuxiaAudio.js';
import { loadProgress } from '../systems/SaveSystem.js';

export class CutsceneScene extends Phaser.Scene {
  constructor() { super('CutsceneScene'); }

  create() {
    const F = "'Noto Sans KR', sans-serif";
    const saved = loadProgress();
    const scenes = [
      {
        img: 'bg_shaolin_hall',
        speaker: '서막 0-0 · 약육강식의 중원 무림',
        text: '이 세상에서 목숨값은 검의 무게로 정해진다. 하늘 아래 가장 높은 곳에는 6대세가(임·안·주·이·김·조)와 무림맹이 군림하고, 어둠 속에서는 사파와 천마신교, 그리고 혈교가 숨을 쉬고 있었다.'
      },
      {
        img: 'bg_heukpung_mountain',
        speaker: '프롤로그 0-1A · 안향의 심마니 전생',
        text: '전생의 나는 내공 한 줌 없는 안향의 심마니였다. 비단옷을 걸친 6대세가 공자님들이 지나갈 때면 길바닥에 엎드려 숨을 죽여야 했던, 개미처럼 밟혀도 할 말이 없던 하층민이었다.'
      },
      {
        img: 'cg_rainy_mountain_map',
        speaker: '프롤로그 0-1B · 빗속의 기연 지도',
        text: '폭우가 쏟아지던 안향의 산길, 식어가는 낯선 무인 옆 진흙 바닥에서 금빛 문양이 번지는 낡은 양피지 지도를 주웠다. 십 년간 산을 탄 내 발바닥은 그 지도의 모든 절벽과 동굴을 단번에 알아보고 말았다.'
      },
      {
        img: 'cg_crimson_lightning_betrayal',
        speaker: '프롤로그 0-2 · 피로 물든 억울한 죽음',
        text: '"바닥에 있어서 주운 것뿐인데… 억울하다…!!" 영약을 독식하려던 정파 원로와 사파의 검이 내 심장을 꿰뚫던 그날, 나는 피를 토하며 눈을 감았다.'
      },
      {
        img: 'bg_im_bedroom',
        speaker: '프롤로그 0-3 · 3년 전, 천하제일 임씨세가로의 회귀',
        text: '다시 눈을 뜨니 비극이 일어나기 딱 3년 전! 천하제일 임씨세가의 장남 임태맥의 몸으로 돌아왔다. 전생의 기억과 심마니의 눈으로, 이번 생엔 내가 먼저 모든 기연을 싹쓸이하겠다!'
      }
    ];

    let idx = 0;
    const bg = this.add.image(640, 360, scenes[0].img).setDisplaySize(1280, 720);
    this.add.rectangle(640, 360, 1280, 720, 0x000000, 0.28);

    // Crisp large subtitle box (NO skip button - story is mandatory!)
    this.add.rectangle(640, 590, 1180, 205, 0x090d16, 0.93).setStrokeStyle(3, 0xfbbf24);
    const stepTxt = this.add.text(1190, 514, `1 / ${scenes.length}`, {
      fontFamily: F, fontSize: '15px', fontStyle: 'bold', color: '#94a3b8', resolution: 2
    }).setOrigin(1, 0.5);
    const spk = this.add.text(90, 514, scenes[0].speaker, {
      fontFamily: F, fontSize: '22px', fontStyle: 'bold', color: '#fde68a', resolution: 2
    });
    const txt = this.add.text(90, 554, scenes[0].text, {
      fontFamily: F, fontSize: '20px', color: '#f8fafc', lineSpacing: 8, wordWrap: { width: 1090 }, resolution: 2
    });
    const nextHint = this.add.text(1190, 668, '화면 터치: 다음 장면 ▶', {
      fontFamily: F, fontSize: '16px', fontStyle: 'bold', color: '#93c5fd', resolution: 2
    }).setOrigin(1, 0.5);

    WuxiaAudio.init();
    WuxiaAudio.speakNarration(scenes[0].text);

    this.input.on('pointerdown', () => {
      WuxiaAudio.startBgm();
      idx += 1;
      if (idx >= scenes.length) {
        WuxiaAudio.stopNarration();
        const startMap = saved.visitedMaps && saved.visitedMaps.length > 0 ? saved.mapId : 'im_bedroom';
        const startX = saved.visitedMaps && saved.visitedMaps.length > 0 ? saved.x : 680;
        const startY = saved.visitedMaps && saved.visitedMaps.length > 0 ? saved.y : 620;
        this.scene.start('WorldScene', { mapId: startMap, x: startX, y: startY });
        return;
      }
      bg.setTexture(scenes[idx].img).setDisplaySize(1280, 720);
      stepTxt.setText(`${idx + 1} / ${scenes.length}`);
      spk.setText(scenes[idx].speaker);
      txt.setText(scenes[idx].text);
      WuxiaAudio.speakNarration(scenes[idx].text);
      if (idx === scenes.length - 1) nextHint.setText('터치하여 침실에서 깨어나기 ▶');
    });
  }
}
