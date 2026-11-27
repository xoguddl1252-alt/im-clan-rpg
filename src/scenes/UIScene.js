export class UIScene extends Phaser.Scene {
  constructor() { super('UIScene'); }
  init(data) { this.mapName = data.mapName || ''; }

  create() {
    // Top-left map badge + HP/SP bars
    this.add.text(18, 14, this.mapName, {
      fontSize: '14px', fontStyle: 'bold', color: '#fde68a', backgroundColor: '#0f172add', padding: { x: 10, y: 6 }
    });
    this.add.rectangle(108, 56, 180, 12, 0x1e293b, 0.9).setStrokeStyle(1, 0xfbbf24);
    this.add.rectangle(108, 56, 176, 8, 0xef4444);
    this.add.rectangle(108, 72, 180, 10, 0x1e293b, 0.9).setStrokeStyle(1, 0x38bdf8);
    this.add.rectangle(108, 72, 160, 6, 0x38bdf8);

    // Left-hand Mobile Virtual Joystick
    const joyX = 115, joyY = 425, joyR = 54;
    this.add.circle(joyX, joyY, joyR, 0x0f172a, 0.45).setStrokeStyle(2, 0xfbbf24, 0.65);
    const thumb = this.add.circle(joyX, joyY, 24, 0xfde68a, 0.85);
    const joyZone = this.add.zone(joyX, joyY, 170, 170).setInteractive();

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
        x: dist > 8 ? Math.cos(ang) * (dist / joyR) : 0,
        y: dist > 8 ? Math.sin(ang) * (dist / joyR) : 0
      });
    };

    // Right-hand Ornate Wuxia Skill Wheel + Interact Button
    const skills = [
      { label: '태맥\n십이식', x: 730, y: 465, color: 0x1e3a8a, border: 0x38bdf8 },
      { label: '단맥\n일섬', x: 805, y: 405, color: 0x7c2d12, border: 0xfb923c },
      { label: '축맥보', x: 885, y: 380, color: 0x064e3b, border: 0x34d399 },
      { label: '청명\n검기', x: 885, y: 470, color: 0x312e81, border: 0xfde047 }
    ];
    skills.forEach(s => {
      const btn = this.add.circle(s.x, s.y, 33, s.color, 0.92).setStrokeStyle(3, s.border).setInteractive({ useHandCursor: true });
      this.add.text(s.x, s.y, s.label, { fontSize: '11px', fontStyle: 'bold', color: '#f8fafc', align: 'center' }).setOrigin(0.5);
      btn.on('pointerdown', () => {
        btn.setScale(0.9);
        this.game.events.emit('skill-cast', s.label.replace('\n', ''));
        this.time.delayedCall(120, () => btn.setScale(1));
      });
    });

    const actBtn = this.add.circle(805, 485, 28, 0x0f172a, 0.92).setStrokeStyle(2, 0xfbbf24).setInteractive({ useHandCursor: true });
    this.add.text(805, 485, '대화\n조사', { fontSize: '10px', fontStyle: 'bold', color: '#fde68a', align: 'center' }).setOrigin(0.5);
    actBtn.on('pointerdown', () => this.game.events.emit('interact-press'));

    // Dialogue Overlay Box
    const dlgBox = this.add.container(480, 445).setVisible(false);
    const bg = this.add.rectangle(0, 0, 620, 120, 0x0f172a, 0.94).setStrokeStyle(2, 0xfbbf24).setInteractive();
    const spkTxt = this.add.text(-290, -46, '', { fontSize: '14px', fontStyle: 'bold', color: '#fde68a' });
    const bodyTxt = this.add.text(-290, -20, '', { fontSize: '13px', color: '#f8fafc', wordWrap: { width: 580 } });
    const hintTxt = this.add.text(285, 42, '터치하여 닫기 ▼', { fontSize: '11px', color: '#94a3b8' }).setOrigin(1, 0.5);
    dlgBox.add([bg, spkTxt, bodyTxt, hintTxt]);
    bg.on('pointerdown', () => dlgBox.setVisible(false));

    this.game.events.off('show-dialogue');
    this.game.events.on('show-dialogue', ({ speaker, text }) => {
      spkTxt.setText(speaker);
      bodyTxt.setText(text);
      dlgBox.setVisible(true);
    });
  }
}
