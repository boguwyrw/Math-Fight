'use strict';

const byId = (id) => document.getElementById(id);
const ui = {
    game: byId('game'),
    stars: byId('stars'),
    difficulty: byId('difficulty'),
    wave: byId('wave'),
    kills: byId('kills'),
    score: byId('score'),
    combo: byId('combo'),
    comboBox: byId('combo-box'),
    sound: byId('sound'),
    soundIcon: byId('sound-icon'),
    banner: byId('banner'),
    heroHealth: byId('hero-health'),
    heroSprite: byId('hero-sprite'),
    enemyName: byId('enemy-name'),
    enemyHpText: byId('enemy-hp-text'),
    enemyHpBar: byId('enemy-hp-bar'),
    enemySprite: byId('enemy-sprite'),
    enemyArt: byId('enemy-art'),
    slash: byId('slash'),
    miss: byId('miss'),
    question: byId('question'),
    form: byId('answer-form'),
    input: byId('answer-input'),
    attack: byId('attack'),
    openSettings: byId('open-settings'),
    settings: byId('settings'),
    tables: byId('tables'),
    gameover: byId('gameover'),
    finalScore: byId('final-score'),
    finalKills: byId('final-kills'),
    finalStreak: byId('final-streak'),
    finalAccuracy: byId('final-accuracy'),
    finalCorrection: byId('final-correction'),
    restart: byId('restart')
};

const MAX_HEALTH = 5;
const START_MESSAGE = 'Wpisz wynik i naciśnij Enter lub użyj przycisku ATAK.';
const isDivision = new URLSearchParams(location.search).get('tryb') === 'dzielenie';
const DIFFICULTIES = {
    easy: { name: 'Łatwy', min: 1, max: 5 },
    medium: { name: 'Standardowy', min: 5, max: 10 },
    hard: { name: 'Trudny', min: 8, max: 12 }
};
const ENEMIES = [
    { name: 'Zombie Zwiadowca', hp: 30, art: byId('zombie-art') },
    { name: 'Szkielet Wojownik', hp: 40, art: byId('skeleton-art') },
    { name: 'Pancerny Zombie', hp: 50, art: byId('armored-zombie-art') }
];
const BOSS = { name: 'Król Szkieletów (boss)', hp: 85, art: byId('boss-art') };

let mode = 'medium';
let question;
let enemy;
let game;

class SoundEffects {
    enabled = true;
    context = null;
    output = null;

    toggle() {
        this.enabled = !this.enabled;
        if (this.output) this.output.gain.value = this.enabled ? 0.6 : 0;
        if (this.enabled) this.play([[520, 'triangle', 0.1]]);
    }

    play(notes) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!this.enabled || !Audio) return;

        try {
            if (!this.context) {
                this.context = new Audio();
                this.output = this.context.createGain();
                this.output.gain.value = 0.6;
                this.output.connect(this.context.destination);
            }
            const context = this.context;
            if (context.state === 'suspended') context.resume().catch(() => {});
            const start = context.currentTime;

            for (const [frequency, type, duration, offset = 0, slide = frequency] of notes) {
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                const from = start + offset;
                const to = from + duration;
                oscillator.type = type;
                oscillator.frequency.setValueAtTime(frequency, from);
                oscillator.frequency.exponentialRampToValueAtTime(slide, to);
                gain.gain.setValueAtTime(0.22, from);
                gain.gain.exponentialRampToValueAtTime(0.001, to);
                oscillator.connect(gain);
                gain.connect(this.output);
                oscillator.addEventListener('ended', () => {
                    oscillator.disconnect();
                    gain.disconnect();
                }, { once: true });
                oscillator.start(from);
                oscillator.stop(to);
            }
        } catch {
            // Gra działa także wtedy, gdy przeglądarka blokuje dźwięk.
        }
    }
}

const sound = new SoundEffects();
const delay = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const randomInt = (max, min = 1) => Math.floor(Math.random() * (max - min + 1)) + min;

function getAnswer() {
    const value = ui.input.value.trim();
    const answer = Number(value);
    return /^[0-9]+$/.test(value) && Number.isSafeInteger(answer) ? answer : null;
}

function updateControls() {
    const locked = game.takingTurn || game.over;
    ui.input.readOnly = locked;
    ui.attack.disabled = locked || getAnswer() === null;
    ui.openSettings.disabled = locked;
}

const recentQuestions = [];

function generateQuestion() {
    const isTraining = typeof mode === 'number';
    const { min = 1, max } = isTraining ? { max: 10 } : DIFFICULTIES[mode];
    const [firstMin, firstMax] = isTraining ? [mode, mode] : [min, max];
    const availableQuestions = [];

    for (let a = firstMin; a <= firstMax; a++) {
        for (let b = min; b <= max; b++) {
            const key = isDivision ? `${a * b} ÷ ${a}` : `${Math.min(a, b)} × ${Math.max(a, b)}`;
            if (!recentQuestions.includes(key)) {
                availableQuestions.push({ a, b, key });
            }
        }
    }

    let { a, b, key } = availableQuestions[randomInt(availableQuestions.length) - 1];
    if (isTraining && !isDivision && Math.random() < 0.5) [a, b] = [b, a];

    recentQuestions.push(key);
    if (recentQuestions.length > 2) recentQuestions.shift();

    question = isDivision
        ? { expression: key, answer: b }
        : { expression: `${a} × ${b}`, answer: a * b };
    ui.question.textContent = `${question.expression} = ?`;
    ui.input.value = '';
    updateControls();
}

function updateDifficulty() {
    if (typeof mode === 'number') {
        ui.difficulty.textContent = isDivision ? `Trening: Dzielenie przez ${mode}` : `Trening: Tabliczka ×${mode}`;
    } else {
        const { name, min, max } = DIFFICULTIES[mode];
        ui.difficulty.textContent = `Poziom: ${name} (${min}–${max})`;
    }

    for (const button of ui.settings.querySelectorAll('[data-mode]')) {
        button.setAttribute('aria-pressed', String(button.dataset.mode === String(mode)));
    }
}

function spawnEnemy() {
    const isBoss = game.wave % 5 === 0;
    const type = isBoss ? BOSS : ENEMIES[randomInt(ENEMIES.length) - 1];
    const maxHp = type.hp + (game.wave - 1) * 5;
    enemy = { name: type.name, maxHp, hp: maxHp, isBoss };
    ui.enemyName.textContent = enemy.name;
    ui.enemyName.classList.toggle('boss', isBoss);
    ui.enemyArt.replaceChildren(type.art.content.cloneNode(true));
    ui.enemySprite.classList.remove('defeated');
    updateEnemyHealth();
}

function updateEnemyHealth() {
    ui.enemyHpText.textContent = `${enemy.hp}/${enemy.maxHp}`;
    ui.enemyHpBar.style.width = `${100 * enemy.hp / enemy.maxHp}%`;
}

function updateHud() {
    ui.wave.textContent = `#${game.wave}`;
    ui.kills.textContent = game.kills;
    ui.score.textContent = game.score;
    ui.combo.textContent = `${game.combo}×`;
    ui.comboBox.classList.toggle('critical', game.combo >= 3);
    ui.heroHealth.textContent = '♥'.repeat(game.hp) + '♡'.repeat(MAX_HEALTH - game.hp);
    ui.heroHealth.setAttribute('aria-label', `Życie rycerza: ${game.hp} z ${MAX_HEALTH}`);
}

function showBanner(text, tone = 'neutral') {
    ui.banner.dataset.tone = tone;
    ui.banner.textContent = text;
}

function showPopup(sprite, text, tone = '') {
    sprite.querySelector('.popup')?.remove();
    const popup = document.createElement('span');
    popup.className = 'popup';
    popup.dataset.tone = tone;
    popup.textContent = text;
    sprite.append(popup);
    setTimeout(() => popup.remove(), 850);
}

async function hitEnemy(solution) {
    game.correct++;
    game.combo++;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    game.score += 10 + game.combo * 5;

    const critical = game.combo >= 3;
    const damage = 15 + Math.min(20, (game.combo - 1) * 3);
    showBanner(critical ? `Cios krytyczny! ${solution}` : `Trafienie! ${solution}`, 'hit');
    sound.play([
        [critical ? 520 : 340, 'sawtooth', 0.16, 0, 95],
        [critical ? 880 : 620, 'triangle', 0.18, 0.06, 1200]
    ]);
    await delay(200);

    ui.slash.hidden = false;
    ui.enemySprite.classList.add('hit');
    enemy.hp = Math.max(0, enemy.hp - damage);
    updateEnemyHealth();
    updateHud();
    showPopup(ui.enemySprite, critical ? `−${damage} KRYT!` : `−${damage}`, critical ? 'critical' : '');
    await delay(450);

    ui.heroSprite.classList.remove('attack');
    ui.enemySprite.classList.remove('hit');
    ui.slash.hidden = true;
    if (enemy.hp > 0) return;

    game.kills++;
    game.score += enemy.isBoss ? 100 : 25;
    updateHud();
    showBanner(`Pokonano: ${enemy.name}. Nadchodzi kolejny wróg!`, 'hit');
    ui.enemySprite.classList.add('defeated');
    sound.play([[330, 'triangle', 0.12], [440, 'triangle', 0.12, 0.1], [660, 'triangle', 0.28, 0.2]]);
    await delay(700);

    game.wave++;
    spawnEnemy();
    updateHud();
}

async function missEnemy(solution) {
    game.combo = 0;
    updateHud();
    showBanner(`Pudło! ${solution}. Wróg kontratakuje!`, 'miss');
    sound.play([[460, 'sine', 0.24, 0.2, 130]]);
    await delay(200);

    ui.miss.hidden = false;
    showPopup(ui.enemySprite, 'PUDŁO!');
    await delay(450);

    ui.miss.hidden = true;
    ui.heroSprite.classList.remove('attack');
    ui.enemySprite.classList.add('attack');
    sound.play([[160, 'sawtooth', 0.32, 0.2, 55]]);
    await delay(200);

    game.hp--;
    updateHud();
    ui.heroSprite.classList.add('hit');
    ui.game.classList.add('shake');
    showPopup(ui.heroSprite, '−1 ♥', 'hurt');
    await delay(450);

    ui.enemySprite.classList.remove('attack');
    ui.heroSprite.classList.remove('hit');
    ui.game.classList.remove('shake');
}

function finishGame(solution) {
    game.over = true;
    updateControls();
    ui.finalScore.textContent = game.score;
    ui.finalKills.textContent = game.kills;
    ui.finalStreak.textContent = `${game.bestCombo}×`;
    ui.finalAccuracy.textContent = `${Math.round(game.correct / game.attempts * 100)}%`;
    ui.finalCorrection.textContent = `Ostatnie działanie: ${solution}.`;
    ui.gameover.showModal();
    sound.play([
        [260, 'sawtooth', 0.25, 0, 220],
        [220, 'sawtooth', 0.25, 0.22, 180],
        [175, 'sawtooth', 0.5, 0.44, 90]
    ]);
}

async function playTurn(event) {
    event.preventDefault();
    const answer = getAnswer();
    if (answer === null || game.takingTurn || game.over || ui.settings.open) return;

    game.takingTurn = true;
    game.attempts++;
    updateControls();
    ui.heroSprite.classList.add('attack');
    const solution = `${question.expression} = ${question.answer}`;

    if (answer === question.answer) {
        await hitEnemy(solution);
    } else {
        await missEnemy(solution);
    }

    game.takingTurn = false;
    if (game.hp === 0) {
        finishGame(solution);
        return;
    }
    generateQuestion();
    if (document.activeElement === document.body || document.activeElement === ui.attack) {
        ui.input.focus({ preventScroll: true });
    }
}

function resetGame() {
    game = { hp: MAX_HEALTH, wave: 1, kills: 0, score: 0, combo: 0, bestCombo: 0, attempts: 0, correct: 0, takingTurn: false, over: false };
    ui.heroSprite.querySelector('.popup')?.remove();
    ui.enemySprite.querySelector('.popup')?.remove();
    ui.input.disabled = false;
    showBanner(START_MESSAGE);
    spawnEnemy();
    updateHud();
    generateQuestion();
}

for (let index = 0; index < 28; index++) {
    const star = document.createElement('span');
    const size = `${Math.random() * 2.5 + 1}px`;
    star.style.width = size;
    star.style.height = size;
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 55}%`;
    star.style.setProperty('--duration', `${2 + Math.random() * 3}s`);
    star.style.setProperty('--delay', `${-Math.random() * 3}s`);
    ui.stars.append(star);
}

for (let table = 2; table <= 10; table++) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.mode = table;
    button.textContent = isDivision ? `÷${table}` : `×${table}`;
    button.setAttribute('aria-label', isDivision ? `Dzielenie przez ${table}` : `Tabliczka mnożenia przez ${table}`);
    ui.tables.append(button);
}

ui.input.addEventListener('input', updateControls);
ui.form.addEventListener('submit', playTurn);
ui.sound.addEventListener('click', () => {
    sound.toggle();
    ui.sound.setAttribute('aria-pressed', String(sound.enabled));
    ui.soundIcon.textContent = sound.enabled ? '🔊' : '🔇';
});
ui.openSettings.addEventListener('click', () => {
    ui.settings.showModal();
    ui.settings.querySelector('[aria-pressed="true"]').focus();
});
ui.settings.addEventListener('click', (event) => {
    const option = event.target.closest('button[data-mode]');
    if (!option) return;

    const selected = option.dataset.mode;
    mode = Object.hasOwn(DIFFICULTIES, selected) ? selected : Number(selected);
    updateDifficulty();
    showBanner(START_MESSAGE);
    generateQuestion();
    ui.settings.close();
    ui.input.focus({ preventScroll: true });
});
ui.gameover.addEventListener('cancel', (event) => event.preventDefault());
ui.restart.addEventListener('click', () => {
    resetGame();
    ui.gameover.close();
    ui.input.focus({ preventScroll: true });
});

const fullscreenButton = byId('fullscreen');
const fullscreenStatus = byId('fullscreen-status');
const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;

function updateFullscreenButton() {
    fullscreenButton.setAttribute('aria-pressed', String(Boolean(fullscreenElement())));
}

fullscreenButton.addEventListener('click', async () => {
    fullscreenStatus.hidden = true;
    const active = Boolean(fullscreenElement());
    const target = active ? document : document.documentElement;
    const toggle = active
        ? document.exitFullscreen || document.webkitExitFullscreen
        : target.requestFullscreen || target.webkitRequestFullscreen;

    if (!toggle) {
        fullscreenStatus.hidden = false;
        return;
    }

    try {
        await toggle.call(target);
    } catch {
        fullscreenStatus.hidden = false;
    }
});

document.addEventListener('fullscreenchange', updateFullscreenButton);
document.addEventListener('webkitfullscreenchange', updateFullscreenButton);

if (isDivision) {
    const title = 'Dzielenie vs Nieumarli';
    document.title = `${title} | Math Heroes`;
    byId('game-title').textContent = title;
    byId('range-description').textContent = 'Wybierz zakres dzielników i wyników.';
    byId('tables-title').textContent = 'Trening dzielenia przez wybraną liczbę';
}

updateDifficulty();
resetGame();
