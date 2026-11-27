import { WuxiaAudio } from '../audio/WuxiaAudio.js';

export class UIScene extends Phaser.Scene {
  constructor() { super('UIScene'); }
  init(data) { this.mapName = data.mapName || ''; }

  create() {
    const F = "'Noto Sans KR', sans-serif";

    // Top-left HUD (1280x720 HD layout, resolution: 2 for razor-sharp text)
    this.mapTxt = this.add.text(22, 16, this.mapName, {
      fontFamily: F, fontSize: '18px', fontStyle: 'bold', color: '#fde68a',
      backgroundColor: '#090d16dd', padding: { x: 12, y: 6 }, resolution: 2
    });
    this.questTxt = this.add.text(22, 54, '', {
      fontFamily: F, fontSize: '14px', fontStyle: 'bold', color: '#bae6fd',
      backgroundColor: '#090d16cc', padding: { x: 10, y: 4 }, resolution: 2
    });

    this.add.rectangle(152, 96, 260, 16, 0x1e293b, 0.92).setStrokeStyle(2, 0xfbbf24);
    this.hpBar = this.add.rectangle(24, 96, 256, 12, 0xef4444).setOrigin(0, 0.5);
    this.add.rectangle(152, 118, 260, 12, 0x1e293b, 0.92).setStrokeStyle(1, 0x38bdf8);
    this.spBar = this.add.rectangle(24, 118, 256, 8, 0x38bdf8).setOrigin(0, 0.5);
    this.statTxt = this.add.text(22, 132, '', {
      fontFamily: F, fontSize: '14px', fontStyle: 'bold', color: '#f8fafc',
      stroke: '#000', strokeThickness: 3, resolution: 2
    });

    // Top-right quick buttons: Mute, Potion, Bag/Forge
    const muteBtn = this.add.rectangle(945, 36, 90, 42, 0x1e293b, 0.92).setStrokeStyle(2, 0x94a3b8).setInteractive({ useHandCursor: true });
    const muteTxt = this.add.text(945, 36, '소리 ON', { fontFamily: F, fontSize: '14px', fontStyle: 'bold', color: '#e2e8f0', resolution: 2 }).setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      const m = WuxiaAudio.toggleMute();
      muteTxt.setText(m ? '음소거' : '소리 ON');
    });

    const potBtn = this.add.rectangle(1058, 36, 108, 42, 0x064e3b, 0.94).setStrokeStyle(2, 0x34d399).setInteractive({ useHandCursor: true });
    this.potTxt = this.add.text(1058, 36, '물약 (3)', { fontFamily: F, fontSize: '15px', fontStyle: 'bold', color: '#ecfdf5', resolution: 2 }).setOrigin(0.5);
    potBtn.on('pointerdown', () => this.game.events.emit('use-potion'));

    const bagBtn = this.add.rectangle(1188, 36, 122, 42, 0x312e81, 0.94).setStrokeStyle(2, 0xfbbf24).setInteractive({ useHandCursor: true });
    this.add.text(1188, 36, '가방·제련', { fontFamily: F, fontSize: '15px', fontStyle: 'bold', color: '#fde68a', resolution: 2 }).setOrigin(0.5);

    // Left-hand Mobile Virtual Joystick
    const joyX = 140, joyY = 565, joyR = 68;
    this.add.circle(joyX, joyY, joyR, 0x090d16, 0.48).setStrokeStyle(3, 0xfbbf24, 0.7);
    const thumb = this.add.circle(joyX, joyY, 28, 0xfde68a, 0.88);
    const joyZone = this.add.zone(joyX, joyY, 220, 220).setInteractive();

    let dragging = false;
    joyZone.on('pointerdown', p => { dragging = true; updateJoy(p); });
    this.input.on('pointermove', p => { if (dragging) updateJoy(p); });
    this.input.on('pointerup', () => {
      if (!dragging) return;
      dragging = false;
      thumb.setPosition(joyX, joyY);
      this.game.events.emit('joy-move', { x: 0, y: 0 });
    });

    const updateJoy = (p) => {
      const dx = p.x - joyX, dy = p.y - joyY;
      const dist = Math.min(joyR, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      thumb.setPosition(joyX + Math.cos(ang) * dist, joyY + Math.sin(ang) * dist);
      this.game.events.emit('joy-move', {
        x: dist > 10 ? Math.cos(ang) * (dist / joyR) : 0,
        y: dist > 10 ? Math.sin(ang) * (dist / joyR) : 0
      });
    };

    // Right-hand Ornate Wuxia Skill Wheel using real generated icon PNGs + Lock state
    const skills = [
      { key: '태맥십이식', tex: 'skill_0', x: 965, y: 615 },
      { key: '단맥일섬', tex: 'skill_1', x: 1055, y: 525 },
      { key: '축맥보', tex: 'skill_2', x: 1175, y: 490 },
      { key: '청명검기', tex: 'skill_3', x: 1175, y: 615 }
    ];
    this.skillWidgets = skills.map(s => {
      const icon = this.add.image(s.x, s.y, s.tex).setDisplaySize(86, 86).setInteractive({ useHandCursor: true });
      const label = this.add.text(s.x, s.y + 46, s.key, {
        fontFamily: F, fontSize: '13px', fontStyle: 'bold', color: '#fde68a',
        backgroundColor: '#090d16dd', padding: { x: 5, y: 2 }, resolution: 2
      }).setOrigin(0.5);
      const lockTxt = this.add.text(s.x, s.y, '🔒', { fontSize: '24px', resolution: 2 }).setOrigin(0.5).setVisible(false);
      icon.on('pointerdown', () => {
        icon.setScale(icon.scaleX * 0.9);
        this.game.events.emit('skill-cast', s.key);
        this.time.delayedCall(120, () => icon.setDisplaySize(86, 86));
      });
      return { key: s.key, icon, lockTxt };
    });

    const actBtn = this.add.circle(1065, 635, 36, 0x090d16, 0.94).setStrokeStyle(3, 0xfbbf24).setInteractive({ useHandCursor: true });
    this.add.text(1065, 635, '대화\n조사', { fontFamily: F, fontSize: '14px', fontStyle: 'bold', color: '#fde68a', align: 'center', resolution: 2 }).setOrigin(0.5);
    actBtn.on('pointerdown', () => this.game.events.emit('interact-press'));

    // Bag & +10 Forge Modal
    const bagModal = this.add.container(640, 360).setVisible(false).setDepth(50);
    const bagBg = this.add.rectangle(0, 0, 660, 400, 0x090d16, 0.96).setStrokeStyle(3, 0xfbbf24).setInteractive();
    const bagTitle = this.add.text(0, -162, '가방 & 청명검 제련 (+10)', { fontFamily: F, fontSize: '22px', fontStyle: 'bold', color: '#fde68a', resolution: 2 }).setOrigin(0.5);
    const bagBody = this.add.text(-290, -110, '', { fontFamily: F, fontSize: '17px', color: '#f8fafc', lineSpacing: 10, resolution: 2 });
    const forgeBtn = this.add.rectangle(-120, 140, 220, 50, 0x991b1b).setStrokeStyle(2, 0xfde047).setInteractive({ useHandCursor: true });
    const forgeTxt = this.add.text(-120, 140, '청명검 제련 (+1)', { fontFamily: F, fontSize: '16px', fontStyle: 'bold', color: '#fde68a', resolution: 2 }).setOrigin(0.5);
    const loopBtn = this.add.rectangle(135, 140, 220, 50, 0x1e293b).setStrokeStyle(2, 0x38bdf8).setInteractive({ useHandCursor: true });
    this.add.text(135, 140, '심마 회귀 (다회차)', { fontFamily: F, fontSize: '16px', fontStyle: 'bold', color: '#bae6fd', resolution: 2 }).setOrigin(0.5);
    const closeBag = this.add.text(295, -165, '✕', { fontFamily: F, fontSize: '26px', color: '#fca5a5', resolution: 2 }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    bagModal.add([bagBg, bagTitle, bagBody, forgeBtn, forgeTxt, loopBtn, closeBag]);

    bagBtn.on('pointerdown', () => bagModal.setVisible(!bagModal.visible));
    closeBag.on('pointerdown', () => bagModal.setVisible(false));
    forgeBtn.on('pointerdown', () => this.game.events.emit('try-forge'));
    loopBtn.on('pointerdown', () => { bagModal.setVisible(false); this.game.events.emit('new-loop'); });

    // Large Crisp Dialogue Overlay Box with Standing Portrait
    const dlgBox = this.add.container(640, 580).setVisible(false).setDepth(60);
    const dlgBg = this.add.rectangle(0, 0, 860, 175, 0x090d16, 0.95).setStrokeStyle(3, 0xfbbf24).setInteractive();
    const portraitImg = this.add.image(-345, 0, 'portrait_taemaek').setDisplaySize(136, 136);
    const spkTxt = this.add.text(-256, -66, '', { fontFamily: F, fontSize: '19px', fontStyle: 'bold', color: '#fde68a', resolution: 2 });
    const bodyTxt = this.add.text(-256, -32, '', { fontFamily: F, fontSize: '18px', color: '#f8fafc', lineSpacing: 6, wordWrap: { width: 650 }, resolution: 2 });
    const hintTxt = this.add.text(405, 65, '터치하여 닫기 ▼', { fontFamily: F, fontSize: '14px', color: '#94a3b8', resolution: 2 }).setOrigin(1, 0.5);
    dlgBox.add([dlgBg, portraitImg, spkTxt, bodyTxt, hintTxt]);
    dlgBg.on('pointerdown', () => dlgBox.setVisible(false));

    this.game.events.off('show-dialogue');
    this.game.events.on('show-dialogue', ({ speaker, text, portrait }) => {
      if (portrait && this.textures.exists(portrait)) portraitImg.setTexture(portrait).setDisplaySize(136, 136);
      spkTxt.setText(speaker);
      bodyTxt.setText(text);
      dlgBox.setVisible(true);
    });

    this.game.events.off('hud-update');
    this.game.events.on('hud-update', ({ state, stats, mapCfg }) => {
      if (mapCfg) {
        this.mapTxt.setText(mapCfg.name);
        this.questTxt.setText(mapCfg.chapterHint || '');
      }
      this.hpBar.width = Math.max(0, 256 * (state.hp / stats.maxHp));
      this.spBar.width = Math.max(0, 256 * (state.sp / stats.maxSp));
      this.statTxt.setText(`[${stats.realmName} · ${state.loopCount}회차] ATK ${stats.atk} | 은전 ${state.gold} | 제련석 ${state.stones}`);
      this.potTxt.setText(`물약 (${state.potions})`);

      // Update skill lock visuals based on unlockedSkills
      this.skillWidgets.forEach(w => {
        const unlocked = state.unlockedSkills.includes(w.key);
        if (unlocked) {
          w.icon.clearTint().setAlpha(1);
          w.lockTxt.setVisible(false);
        } else {
          w.icon.setTint(0x334155).setAlpha(0.65);
          w.lockTxt.setVisible(true);
        }
      });

      const nextCost = (state.forgeLevel + 1) * 60;
      bagBody.setText(
        `• 현재 경지: ${stats.realmName} (${state.loopCount}회차)\n` +
        `• 청명검 강화: +${state.forgeLevel}강 (공격력 +${state.forgeLevel * 6})\n` +
        `• 보유 자원: 은전 ${state.gold}냥 / 제련석 ${state.stones}개 / 회복약 ${state.potions}개\n` +
        `• 습득 무공: ${state.unlockedSkills.join(', ')}\n` +
        `• 격파한 보스: ${state.defeatedBosses.length}명 | 수집한 기연: ${state.collectedEggs.length}개\n` +
        `• 다음 제련 비용: ${state.forgeLevel >= 10 ? '최고 강화 달성!' : `은전 ${nextCost}냥 + 제련석 1개`}`
      );
      forgeTxt.setText(state.forgeLevel >= 10 ? '최대 강화(+10)' : `청명검 제련 (+${state.forgeLevel + 1})`);
    });
  }
}
