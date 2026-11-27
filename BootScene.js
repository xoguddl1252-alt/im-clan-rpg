export class BootScene extends Phaser.Scene {
  constructor() { super('BootScene'); }
  preload() {
    const bgs = [
      'bg_im_bedroom', 'bg_im_courtyard', 'bg_secret_cave',
      'bg_heukpung_mountain', 'bg_suhwon_arena', 'bg_blood_palace', 'bg_shaolin_hall'
    ];
    bgs.forEach(k => this.load.image(k, `./assets/backgrounds/${k}.jpg`));

    const sprites = [
      'taemaek', 'ansoorin', 'juminhyu', 'leejeung', 'kimgeom',
      'kimseungyeok', 'kimjaeheon', 'butler', 'bandit',
      'cheolwan', 'hyeombin', 'cheonma', 'imgwang'
    ];
    sprites.forEach(k => {
      this.load.spritesheet(k, `./assets/sprites/${k}_sheet.png`, {
        frameWidth: 128,
        frameHeight: 128
      });
    });

    for (let i = 0; i < 4; i++) {
      this.load.image(`skill_${i}`, `./assets/ui/skill_${i}.png`);
    }

    const portraits = ['taemaek', 'ansoorin', 'juminhyu', 'leejeung', 'kimgeom'];
    portraits.forEach(p => this.load.image(`portrait_${p}`, `./assets/portraits/portrait_${p}.jpg`));

    this.load.image('cg_rainy_mountain_map', './assets/cutscenes/cg_rainy_mountain_map.jpg');
    this.load.image('cg_crimson_lightning_betrayal', './assets/cutscenes/cg_crimson_lightning_betrayal.jpg');
    this.load.json('mapsData', './data/maps.json');
    this.load.json('realmsData', './data/realms.json');
  }
  create() {
    this.scene.start('CutsceneScene');
  }
}
