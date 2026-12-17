'use strict';

const MAX_HEALTH = 5;

const HERO_ART = 'assets/knight_512.png';
const EFFECT_ART = { slash: 'assets/blue_sword_slash_512.png', miss: 'assets/missed_attack_512.png' };

const ENEMIES = [
    { name: 'Zombie Zwiadowca', hp: 30, art: 'assets/zombie_scout_512.png' },
    { name: 'Szkielet Wojownik', hp: 40, art: 'assets/skeleton_warrior_512.png' },
    { name: 'Pancerny Zombie', hp: 50, art: 'assets/armored_zombie_512.png' }
];
const BOSS = { name: 'Król Szkieletów (boss)', hp: 85, art: 'assets/skeleton_king_512.png' };
