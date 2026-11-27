import { WuxiaAudio } from '../audio/WuxiaAudio.js';

export class WorldScene extends Phaser.Scene {
  constructor() { super('WorldScene'); }

  init(data) {
    this.mapId = data.mapId || 'im_courtyard';
    this.spawnX = data.x || 780;
    this.spawnY = data.y || 560;
    this.joyVec = { x: 0, y: 0 };
    this.isAttacking = false;
  }

  create() {
    const maps = this.cache.json.get('mapsData');
    const mapCfg = maps[this.mapId] || maps.im_courtyard;
    this.mapCfg = mapCfg;

    this.audio = new WuxiaAudio();
    this.audio.init();
    this.audio.startBgm();

    this.add.image(mapCfg.width / 2, mapCfg.height / 2, mapCfg.bgKey)
      .setDisplaySize(mapCfg.width, mapCfg.height);

    const wb = mapCfg.walkableBounds;
    this.physics.world.setBounds(wb.x, wb.y, wb.w, wb.h);
    this.cameras.main.setBounds(0, 0, mapCfg.width, mapCfg.height);

    // Player SD Sprite
    this.player = this.physics.add.sprite(this.spawnX, this.spawnY, 'taemaek', 0);
    this.player.setScale(1.15);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(56, 40).setOffset(36, 82);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // Portal triggers
    this.portalZones = [];
    (mapCfg.portals || []).forEach(p => {
      const marker = this.add.circle(p.x, p.y, 26, 0x38bdf8, 0.35).setStrokeStyle(2, 0xfde68a);
      this.tweens.add({ targets: marker, scale: 1.18, alpha: 0.65, duration: 900, yoyo: true, repeat: -1 });
      this.add.text(p.x, p.y - 38, `▶ ${p.label}`, {
        fontSize: '13px', fontStyle: 'bold', color: '#fde68a', backgroundColor: '#0f172acc', padding: { x: 8, y: 4 }
      }).setOrigin(0.5);
      this.portalZones.push({ ...p, cooldownUntil: this.time.now + 1200 });
    });

    // NPCs & Enemies with real SD spritesheets
    this.npcEntities = [];
    (mapCfg.npcs || []).forEach(n => {
      const sp = this.add.sprite(n.x, n.y, n.spriteKey, 0).setScale(1.12).setInteractive({ useHandCursor: true });
      const tagColor = n.enemy ? '#fca5a5' : '#a7f3d0';
      this.add.text(n.x, n.y - 76, n.name, {
        fontSize: '12px', fontStyle: 'bold', color: tagColor, backgroundColor: '#0f172acc', padding: { x: 6, y: 3 }
      }).setOrigin(0.5);
      this.tweens.add({ targets: sp, y: n.y - 4, duration: 1100 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      sp.on('pointerdown', () => this.triggerTalkOrFight(n, sp));
      this.npcEntities.push({ data: n, sprite: sp });
    });

    // Interactive Easter Eggs
    this.eggEntities = [];
    (mapCfg.interactables || []).forEach(obj => {
      const orb = this.add.star(obj.x, obj.y, 5, 8, 16, 0xfbbf24, 0.9).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: orb, angle: 360, scale: 1.2, duration: 2200, yoyo: true, repeat: -1 });
      this.add.text(obj.x, obj.y - 26, `✨ ${obj.label}`, {
        fontSize: '11px', color: '#fef08a', backgroundColor: '#1e1b4bcc', padding: { x: 6, y: 2 }
      }).setOrigin(0.5);
      orb.on('pointerdown', () => this.triggerEasterEgg(obj));
      this.eggEntities.push({ data: obj, orb });
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.scene.launch('UIScene', { mapName: mapCfg.name });

    // Listen to UI joystick & skill events
    this.game.events.off('joy-move');
    this.game.events.off('skill-cast');
    this.game.events.off('interact-press');
    this.game.events.on('joy-move', vec => { this.joyVec = vec; });
    this.game.events.on('skill-cast', skillName => this.castSkill(skillName));
    this.game.events.on('interact-press', () => this.interactNearest());
  }

  triggerTalkOrFight(npc, sprite) {
    if (npc.enemy) {
      sprite.setFrame(2);
      this.time.delayedCall(350, () => sprite.setFrame(0));
    }
    this.game.events.emit('show-dialogue', { speaker: npc.name, text: npc.line });
  }

  triggerEasterEgg(obj) {
    this.audio.playSlash?.();
    this.game.events.emit('show-dialogue', {
      speaker: `이스터에그 · ${obj.label}`,
      text: `${obj.line}\n[획득: ${obj.reward}]`
    });
  }

  interactNearest() {
    let best = null, bestDist = 140;
    this.eggEntities.forEach(e => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.data.x, e.data.y);
      if (d < bestDist) { bestDist = d; best = { type: 'egg', item: e.data }; }
    });
    this.npcEntities.forEach(n => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, n.data.x, n.data.y);
      if (d < bestDist) { bestDist = d; best = { type: 'npc', item: n.data, sprite: n.sprite }; }
    });
    if (best?.type === 'egg') this.triggerEasterEgg(best.item);
    else if (best?.type === 'npc') this.triggerTalkOrFight(best.item, best.sprite);
  }

  castSkill(skillName) {
    if (this.isAttacking) return;
    this.isAttacking = true;
    this.player.setFrame(2);
    this.audio.playSlash?.();
    const dir = this.player.flipX ? -1 : 1;
    const slash = this.add.arc(this.player.x + dir * 48, this.player.y - 10, 44, -60, 60, false, 0x38bdf8, 0.55);
    if (dir < 0) slash.setScale(-1, 1);
    this.tweens.add({ targets: slash, alpha: 0, scale: 1.5, duration: 280, onComplete: () => slash.destroy() });
    this.time.delayedCall(280, () => { this.isAttacking = false; this.player.setFrame(0); });
  }

  update(time) {
    const speed = 270;
    let vx = this.joyVec.x * speed;
    let vy = this.joyVec.y * speed;
    if (this.cursors.left.isDown) vx = -speed;
    else if (this.cursors.right.isDown) vx = speed;
    if (this.cursors.up.isDown) vy = -speed;
    else if (this.cursors.down.isDown) vy = speed;

    this.player.setVelocity(vx, vy);
    if (vx < -10) this.player.setFlipX(true);
    else if (vx > 10) this.player.setFlipX(false);

    if (!this.isAttacking) {
      if (Math.hypot(vx, vy) > 20) {
        this.player.setFrame(Math.floor(time / 180) % 2 === 0 ? 1 : 0);
      } else {
        this.player.setFrame(0);
      }
    }
    this.player.setDepth(this.player.y);

    // Check portal transitions
    for (const p of this.portalZones) {
      if (time > p.cooldownUntil && Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y) < 42) {
        this.scene.restart({ mapId: p.target, x: p.spawnX, y: p.spawnY });
        break;
      }
    }
  }
}
