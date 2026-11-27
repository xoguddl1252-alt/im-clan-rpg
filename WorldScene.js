import { WuxiaAudio } from '../audio/WuxiaAudio.js';
import { calculateDamage } from '../systems/CombatSystem.js';
import { loadProgress, saveProgress, resetProgress } from '../systems/SaveSystem.js';

export class WorldScene extends Phaser.Scene {
  constructor() { super('WorldScene'); }

  init(data) {
    this.state = loadProgress();
    if (data && data.mapId) {
      this.state.mapId = data.mapId;
      this.state.x = data.x;
      this.state.y = data.y;
    }
    this.joyVec = { x: 0, y: 0 };
    this.isAttacking = false;
    this.dashUntil = 0;
  }

  getPlayerStats() {
    const realms = this.cache.json.get('realmsData');
    const r = realms[`realm_${this.state.realmIdx}`] || realms.realm_1;
    const forgeAtk = this.state.forgeLevel * 6;
    const loopBonus = (this.state.loopCount - 1) * 15;
    return {
      realmName: r.name,
      maxHp: r.hp + this.state.forgeLevel * 12,
      maxSp: r.sp + this.state.forgeLevel * 5,
      atk: r.atk + forgeAtk + loopBonus,
      def: r.def + this.state.forgeLevel * 2,
      crit: Math.min(0.75, r.crit + this.state.forgeLevel * 0.015)
    };
  }

  syncUI() {
    const st = this.getPlayerStats();
    this.state.hp = Math.min(this.state.hp, st.maxHp);
    this.state.sp = Math.min(this.state.sp, st.maxSp);
    saveProgress(this.state);
    this.game.events.emit('hud-update', { state: this.state, stats: st, mapCfg: this.mapCfg });
  }

  create() {
    const maps = this.cache.json.get('mapsData');
    const mapCfg = maps[this.state.mapId] || maps.im_bedroom;
    this.mapCfg = mapCfg;

    WuxiaAudio.startBgm();

    this.add.image(mapCfg.width / 2, mapCfg.height / 2, mapCfg.bgKey)
      .setDisplaySize(mapCfg.width, mapCfg.height);

    const wb = mapCfg.walkableBounds;
    this.physics.world.setBounds(wb.x, wb.y, wb.w, wb.h);
    this.cameras.main.setBounds(0, 0, mapCfg.width, mapCfg.height);

    this.player = this.physics.add.sprite(this.state.x, this.state.y, 'taemaek', 0);
    this.player.setScale(1.22);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(56, 40).setOffset(36, 82);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);

    // Subtle ground threshold runes on real doors/stairs (NO ugly floating circles!)
    this.portalZones = [];
    (mapCfg.portals || []).forEach(p => {
      const rune = this.add.ellipse(p.x, p.y + 10, 68, 28, 0x38bdf8, 0.25).setStrokeStyle(2, 0xfde68a, 0.8);
      this.tweens.add({ targets: rune, scaleX: 1.12, scaleY: 1.12, alpha: 0.65, duration: 1000, yoyo: true, repeat: -1 });
      this.add.text(p.x, p.y - 20, `◈ ${p.label}`, {
        fontFamily: "'Noto Sans KR', sans-serif", fontSize: '15px', fontStyle: 'bold',
        color: '#fde68a', backgroundColor: '#090d16d8', padding: { x: 8, y: 4 }, resolution: 2
      }).setOrigin(0.5);
      this.portalZones.push({ ...p, cooldownUntil: this.time.now + 1200 });
    });

    // NPCs & Enemies
    this.npcEntities = [];
    this.enemies = [];
    (mapCfg.npcs || []).forEach(n => {
      if (n.isBoss && this.state.defeatedBosses.includes(n.id)) return;
      const sp = this.physics.add.sprite(n.x, n.y, n.spriteKey, 0).setScale(1.18).setInteractive({ useHandCursor: true });
      sp.setCollideWorldBounds(true);
      const tagColor = n.enemy ? '#fca5a5' : '#a7f3d0';
      const label = this.add.text(n.x, n.y - 82, n.name, {
        fontFamily: "'Noto Sans KR', sans-serif", fontSize: '14px', fontStyle: 'bold',
        color: tagColor, backgroundColor: '#090d16d8', padding: { x: 7, y: 3 }, resolution: 2
      }).setOrigin(0.5);

      if (n.enemy) {
        const hpBarBg = this.add.rectangle(n.x, n.y - 62, 70, 8, 0x1e293b).setStrokeStyle(1, 0x000000);
        const hpBar = this.add.rectangle(n.x, n.y - 62, 68, 6, 0xef4444);
        this.enemies.push({
          ...n, curHp: n.hp, maxHp: n.hp, sprite: sp, label, hpBarBg, hpBar,
          nextAtk: 0, alive: true
        });
      } else {
        this.tweens.add({ targets: sp, y: n.y - 4, duration: 1100 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        sp.on('pointerdown', () => this.game.events.emit('show-dialogue', {
          speaker: n.name, text: n.line, portrait: n.portraitKey || 'portrait_taemaek'
        }));
        this.npcEntities.push({ data: n, sprite: sp });
      }
    });

    // Subtle pulsing golden ring on actual painted objects (NO ugly yellow stars!)
    this.eggEntities = [];
    (mapCfg.interactables || []).forEach(obj => {
      const ring = this.add.circle(obj.x, obj.y, 24, 0xfbbf24, 0.14).setStrokeStyle(2, 0xfde047, 0.75).setInteractive({ useHandCursor: true });
      this.tweens.add({ targets: ring, scale: 1.18, alpha: 0.45, duration: 1200, yoyo: true, repeat: -1 });
      this.add.text(obj.x, obj.y - 30, `✦ ${obj.label}`, {
        fontFamily: "'Noto Sans KR', sans-serif", fontSize: '14px', fontStyle: 'bold',
        color: '#fef08a', backgroundColor: '#090d16d8', padding: { x: 7, y: 3 }, resolution: 2
      }).setOrigin(0.5);
      ring.on('pointerdown', () => this.triggerEasterEgg(obj));
      this.eggEntities.push({ data: obj, ring });
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.scene.launch('UIScene', { mapName: mapCfg.name });

    this.time.addEvent({
      delay: 2000, loop: true, callback: () => {
        const st = this.getPlayerStats();
        if (this.state.sp < st.maxSp) {
          this.state.sp = Math.min(st.maxSp, this.state.sp + 4);
          this.syncUI();
        }
      }
    });

    this.game.events.off('joy-move');
    this.game.events.off('skill-cast');
    this.game.events.off('interact-press');
    this.game.events.off('use-potion');
    this.game.events.off('try-forge');
    this.game.events.off('new-loop');

    this.game.events.on('joy-move', vec => { this.joyVec = vec; });
    this.game.events.on('skill-cast', skillName => this.castSkill(skillName));
    this.game.events.on('interact-press', () => this.interactNearest());
    this.game.events.on('use-potion', () => this.usePotion());
    this.game.events.on('try-forge', () => this.tryForge());
    this.game.events.on('new-loop', () => this.startNewLoop());

    this.time.delayedCall(160, () => {
      this.syncUI();
      // Auto-trigger story event on first visit to bedroom / courtyard!
      if (mapCfg.introEvent && !this.state.visitedMaps.includes(this.state.mapId)) {
        this.state.visitedMaps.push(this.state.mapId);
        saveProgress(this.state);
        this.game.events.emit('show-dialogue', {
          speaker: mapCfg.introEvent.speaker,
          text: mapCfg.introEvent.text,
          portrait: mapCfg.introEvent.portrait || 'portrait_taemaek'
        });
      }
    });
  }

  showFloatingText(x, y, msg, color = '#fde047') {
    const t = this.add.text(x, y, msg, {
      fontFamily: "'Noto Sans KR', sans-serif", fontSize: '18px', fontStyle: 'bold',
      color, stroke: '#000', strokeThickness: 4, resolution: 2
    }).setOrigin(0.5).setDepth(9999);
    this.tweens.add({ targets: t, y: y - 42, alpha: 0, duration: 800, onComplete: () => t.destroy() });
  }

  grantRewards({ exp = 0, gold = 0, stones = 0, potions = 0, heal = false, unlockSkill = null }) {
    const st = this.getPlayerStats();
    if (heal) { this.state.hp = st.maxHp; this.state.sp = st.maxSp; }
    this.state.gold += gold;
    this.state.stones += stones;
    this.state.potions += potions;
    this.state.exp += exp;
    if (unlockSkill && !this.state.unlockedSkills.includes(unlockSkill)) {
      this.state.unlockedSkills.push(unlockSkill);
      WuxiaAudio.playBreakthrough();
      this.showFloatingText(this.player.x, this.player.y - 90, `신규 비급 해금! [${unlockSkill}]`, '#fde047');
    }

    const reqExp = this.state.realmIdx * 140;
    if (this.state.exp >= reqExp && this.state.realmIdx < 6) {
      this.state.exp -= reqExp;
      this.state.realmIdx += 1;
      const nextSt = this.getPlayerStats();
      this.state.hp = nextSt.maxHp;
      this.state.sp = nextSt.maxSp;
      WuxiaAudio.playBreakthrough();
      this.showFloatingText(this.player.x, this.player.y - 70, `경지 돌파! [${nextSt.realmName}]`, '#38bdf8');
    }
    this.syncUI();
  }

  triggerEasterEgg(obj) {
    WuxiaAudio.playSlash();
    const firstTime = !this.state.collectedEggs.includes(obj.id);
    if (firstTime) {
      this.state.collectedEggs.push(obj.id);
      this.grantRewards(obj);
    } else if (obj.heal) {
      this.grantRewards({ heal: true });
    }
    this.game.events.emit('show-dialogue', {
      speaker: `기연 · ${obj.label}`,
      text: `${obj.line}\n${firstTime ? `[보상 획득: ${obj.reward}]` : '[이미 수령한 기연입니다]'}`,
      portrait: 'portrait_taemaek'
    });
  }

  interactNearest() {
    let best = null, bestDist = 155;
    this.eggEntities.forEach(e => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, e.data.x, e.data.y);
      if (d < bestDist) { bestDist = d; best = { type: 'egg', item: e.data }; }
    });
    this.npcEntities.forEach(n => {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, n.data.x, n.data.y);
      if (d < bestDist) { bestDist = d; best = { type: 'npc', item: n.data }; }
    });
    if (best?.type === 'egg') this.triggerEasterEgg(best.item);
    else if (best?.type === 'npc') {
      this.game.events.emit('show-dialogue', {
        speaker: best.item.name, text: best.item.line, portrait: best.item.portraitKey || 'portrait_taemaek'
      });
    }
  }

  usePotion() {
    if (this.state.potions <= 0) return this.showFloatingText(this.player.x, this.player.y - 50, '회복약 부족!', '#fca5a5');
    this.state.potions -= 1;
    const st = this.getPlayerStats();
    this.state.hp = Math.min(st.maxHp, this.state.hp + Math.round(st.maxHp * 0.5));
    this.state.sp = Math.min(st.maxSp, this.state.sp + Math.round(st.maxSp * 0.4));
    WuxiaAudio.playBreakthrough();
    this.showFloatingText(this.player.x, this.player.y - 50, 'HP/SP 회복!', '#4ade80');
    this.syncUI();
  }

  tryForge() {
    if (this.state.forgeLevel >= 10) return;
    const costGold = (this.state.forgeLevel + 1) * 60;
    if (this.state.gold < costGold || this.state.stones < 1) {
      return this.showFloatingText(this.player.x, this.player.y - 50, '은전/제련석 부족!', '#fca5a5');
    }
    this.state.gold -= costGold;
    this.state.stones -= 1;
    this.state.forgeLevel += 1;
    WuxiaAudio.playBreakthrough();
    this.showFloatingText(this.player.x, this.player.y - 60, `청명검 +${this.state.forgeLevel} 제련 성공!`, '#fde047');
    this.syncUI();
  }

  startNewLoop() {
    const nextLoop = this.state.loopCount + 1;
    const forge = this.state.forgeLevel;
    this.state = resetProgress();
    this.state.loopCount = nextLoop;
    this.state.forgeLevel = forge;
    saveProgress(this.state);
    this.scene.restart({ mapId: 'im_bedroom', x: 680, y: 620 });
  }

  castSkill(skillName) {
    if (!this.state.unlockedSkills.includes(skillName)) {
      return this.showFloatingText(this.player.x, this.player.y - 55, '🔒 기연 비급 미습득!', '#cbd5e1');
    }
    if (this.isAttacking) return;
    const spCost = skillName === '태맥십이식' ? 0 : skillName === '축맥보' ? 10 : 14;
    if (this.state.sp < spCost) {
      return this.showFloatingText(this.player.x, this.player.y - 50, '내공(SP) 부족!', '#38bdf8');
    }
    this.state.sp -= spCost;
    this.syncUI();

    this.isAttacking = true;
    this.player.setFrame(2);
    WuxiaAudio.playSlash();
    const dir = this.player.flipX ? -1 : 1;

    if (skillName === '축맥보') {
      this.dashUntil = this.time.now + 260;
      this.player.setVelocity(dir * 540, 0);
      this.showFloatingText(this.player.x, this.player.y - 55, '축맥보!', '#34d399');
    } else if (skillName === '청명검기') {
      const wave = this.add.circle(this.player.x + dir * 40, this.player.y - 10, 18, 0x38bdf8, 0.85).setStrokeStyle(3, 0xfde047);
      this.tweens.add({
        targets: wave, x: wave.x + dir * 340, duration: 420,
        onUpdate: () => this.hitEnemiesNear(wave.x, wave.y, 68, 1.85, 'ice'),
        onComplete: () => wave.destroy()
      });
    } else {
      const mult = skillName === '단맥일섬' ? 2.0 : 1.15;
      const elem = skillName === '단맥일섬' ? 'fire' : 'none';
      const slash = this.add.arc(this.player.x + dir * 48, this.player.y - 10, 50, -60, 60, false, elem === 'fire' ? 0xf97316 : 0x38bdf8, 0.65);
      if (dir < 0) slash.setScale(-1, 1);
      this.tweens.add({ targets: slash, alpha: 0, scale: 1.5, duration: 260, onComplete: () => slash.destroy() });
      this.hitEnemiesNear(this.player.x + dir * 55, this.player.y, 100, mult, elem);
    }

    this.time.delayedCall(260, () => { this.isAttacking = false; this.player.setFrame(0); });
  }

  hitEnemiesNear(hx, hy, radius, mult, elem) {
    const st = this.getPlayerStats();
    this.enemies.forEach(en => {
      if (!en.alive || en.hitLock > this.time.now) return;
      if (Phaser.Math.Distance.Between(hx, hy, en.sprite.x, en.sprite.y) <= radius) {
        en.hitLock = this.time.now + 240;
        const { damage, isCrit } = calculateDamage(st, en, mult, elem);
        en.curHp = Math.max(0, en.curHp - damage);
        WuxiaAudio.playHit();
        en.sprite.setFrame(3);
        en.sprite.setTint(0xff8888);
        this.time.delayedCall(180, () => { if (en.alive) { en.sprite.clearTint(); en.sprite.setFrame(0); } });
        this.showFloatingText(en.sprite.x, en.sprite.y - 50, `${isCrit ? '치명! ' : ''}-${damage}`, isCrit ? '#fde047' : '#ffffff');
        en.hpBar.width = Math.max(0, 68 * (en.curHp / en.maxHp));

        if (en.curHp <= 0) {
          en.alive = false;
          en.sprite.destroy(); en.label.destroy(); en.hpBarBg.destroy(); en.hpBar.destroy();
          this.grantRewards({ exp: en.exp, gold: en.gold, stones: en.stones, unlockSkill: en.unlockSkill });
          if (en.isBoss) {
            this.state.defeatedBosses.push(en.id);
            if (en.nextChapter) this.state.chapter = Math.max(this.state.chapter, en.nextChapter);
            this.syncUI();
            this.game.events.emit('show-dialogue', {
              speaker: en.isFinal ? '최종 결전 승리!' : `${en.name} 격파!`,
              text: en.isFinal
                ? `${en.line}\n[축하합니다! 제10장 클리어! 가방에서 심마 회귀(2회차)를 시작할 수 있습니다]`
                : `${en.line}\n[보상: EXP +${en.exp}, 은전 +${en.gold}, 제련석 +${en.stones}${en.unlockSkill ? `, 비급 ${en.unlockSkill} 해금!` : ''}]`,
              portrait: 'portrait_taemaek'
            });
          }
        }
      }
    });
  }

  update(time) {
    const speed = 280;
    if (time > this.dashUntil) {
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
        this.player.setFrame(Math.hypot(vx, vy) > 20 ? (Math.floor(time / 180) % 2 === 0 ? 1 : 0) : 0);
      }
    }
    this.player.setDepth(this.player.y);

    const st = this.getPlayerStats();
    this.enemies.forEach(en => {
      if (!en.alive) return;
      const dist = Phaser.Math.Distance.Between(en.sprite.x, en.sprite.y, this.player.x, this.player.y);
      if (dist < 320 && dist > 58) {
        const ang = Math.atan2(this.player.y - en.sprite.y, this.player.x - en.sprite.x);
        en.sprite.setVelocity(Math.cos(ang) * 95, Math.sin(ang) * 95);
        en.sprite.setFlipX(this.player.x < en.sprite.x);
        en.sprite.setFrame(Math.floor(time / 220) % 2 === 0 ? 1 : 0);
      } else {
        en.sprite.setVelocity(0, 0);
        if (dist <= 64 && time > en.nextAtk) {
          en.nextAtk = time + 1400;
          en.sprite.setFrame(2);
          const { damage } = calculateDamage(en, st, 1.0, en.element);
          this.state.hp = Math.max(0, this.state.hp - damage);
          WuxiaAudio.playHit();
          this.player.setFrame(3);
          this.showFloatingText(this.player.x, this.player.y - 45, `-${damage}`, '#f87171');
          this.syncUI();
          if (this.state.hp <= 0) {
            this.state.hp = st.maxHp;
            this.state.sp = st.maxSp;
            saveProgress(this.state);
            this.scene.restart({ mapId: 'im_bedroom', x: 680, y: 620 });
          }
        }
      }
      en.sprite.setDepth(en.sprite.y);
      en.label.setPosition(en.sprite.x, en.sprite.y - 82).setDepth(en.sprite.y + 1);
      en.hpBarBg.setPosition(en.sprite.x, en.sprite.y - 62).setDepth(en.sprite.y + 1);
      en.hpBar.setPosition(en.sprite.x, en.sprite.y - 62).setDepth(en.sprite.y + 2);
    });

    for (const p of this.portalZones) {
      if (time > p.cooldownUntil && Phaser.Math.Distance.Between(this.player.x, this.player.y, p.x, p.y) < 48) {
        this.scene.restart({ mapId: p.target, x: p.spawnX, y: p.spawnY });
        break;
      }
    }
  }
}
