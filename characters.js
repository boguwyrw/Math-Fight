'use strict';

const MAX_HEALTH = 5;

const HERO_ART = 'assets/knight_512.png';

const EFFECT_ART = {
    slash: 'assets/blue_sword_slash_512.png',
    miss: 'assets/missed_attack_512.png'
};

// Przeciwnicy podstawowi
const ENEMIES = [
    {
        name: 'Zombie Zwiadowca',
        hp: 30,
        art: 'assets/zombie_scout_512.png'
    },
    {
        name: 'Szkielet Wojownik',
        hp: 40,
        art: 'assets/skeleton_warrior_512.png'
    },
    {
        name: 'Pancerny Zombie',
        hp: 50,
        art: 'assets/armored_zombie_512.png'
    }
];

const BOSS = {
    name: 'Król Szkieletów (boss)',
    hp: 85,
    art: 'assets/skeleton_king_512.png'
};

// Pakiet świąteczny
// Kolejność par określa kolejność odblokowywania nagród.
const CHRISTMAS_PAIRS = [

    // Pierwszy prezent
    {
        cost: 250,
        hero: {
            name: 'Bałwan',
            art: 'assets/snowman_hero_512.png'
        },
        enemy: {
            name: 'Chochlik',
            art: 'assets/christmas_thief_imp_512.png'
        }
    },

    // Drugi prezent
    {
        cost: 500,
        hero: {
            name: 'Mikołaj',
            art: 'assets/santa_hero_512.png'
        },
        enemy: {
            name: 'Złodziej prezentów',
            art: 'assets/christmas_thief_512.png'
        }
    },

    // Trzeci prezent
    {
        cost: 1000,
        hero: {
            name: 'Pani Mikołajowa',
            art: 'assets/mrs_claus_512.png'
        },
        enemy: {
            name: 'Matriarcha',
            art: 'assets/christmas_thief_matriarch_512.png'
        }
    }
];
