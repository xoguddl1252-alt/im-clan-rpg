export class CutsceneScene extends Phaser.Scene {
  constructor() { super('CutsceneScene'); }
  create() {
    const scenes = [
      { img: 'cg_rainy_mountain_map', speaker: '전생 · 안향의 심마니', text: '비 내리는 산길, 지게를 메고 약초를 캐던 나는 낡은 기연 지도를 주웠다.' },
      { img: 'cg_crimson_lightning_betrayal', speaker: '임태맥 (전생의 절규)', text: '"바닥에 있어서 주운 것뿐인데… 억울하다…!!"' },
      { img: 'bg_im_courtyard', speaker: '임태맥 (임씨세가 회귀)', text: '눈을 뜨니 3년 전 천하제일 임씨세가 장남! 이번 생엔 기연을 싹쓸이하겠다!' }
    ];
    let idx = 0;
    const bg = this.add.image(480, 270, scenes[0].img).setDisplaySize(960, 540);
    const box = this.add.rectangle(480, 470, 900, 110, 0x0b0e14, 0.92).setStrokeStyle(2, 0xfbbf24);
    const spk = this.add.text(56, 428, scenes[0].speaker, { fontSize: '15px', color: '#fde68a', fontStyle: 'bold' });
    const txt = this.add.text(56, 456, scenes[0].text, { fontSize: '16px', color: '#f8fafc', wordWrap: { width: 840 } });
    const skip = this.add.text(32, 22, 'SKIP ▶▶', { fontSize: '14px', backgroundColor: '#111827', padding: { x: 10, y: 6 }, color: '#f8fafc' }).setInteractive();

    skip.on('pointerdown', () => this.scene.start('WorldScene', { mapId: 'im_courtyard', x: 800, y: 500 }));
    this.input.on('pointerdown', (p, objs) => {
      if (objs.includes(skip)) return;
      idx += 1;
      if (idx >= scenes.length) {
        this.scene.start('WorldScene', { mapId: 'im_courtyard', x: 800, y: 500 });
        return;
      }
      bg.setTexture(scenes[idx].img).setDisplaySize(960, 540);
      spk.setText(scenes[idx].speaker);
      txt.setText(scenes[idx].text);
    });
  }
}
