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
    heroArt: byId('hero-art'),
    heroName: byId('hero-name'),
    reward: byId('reward'),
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
    finalNick: byId('final-nick'),
    finalScore: byId('final-score'),
    finalKills: byId('final-kills'),
    finalStreak: byId('final-streak'),
    finalAccuracy: byId('final-accuracy'),
    finalCorrection: byId('final-correction'),
    restart: byId('restart')
};

// Podstawowe grafiki

function applyStaticArt() {
    ui.heroArt.src = HERO_ART;
    ui.slash.querySelector('img').src = EFFECT_ART.slash;
    ui.miss.querySelector('img').src = EFFECT_ART.miss;
}

applyStaticArt();

// Wstępne ładowanie grafik przeciwników

const enemyImages = new Map();

function prepareEnemyArt({ art }) {
    if (enemyImages.has(art)) return;

    const img = ui.enemyArt.cloneNode(false);
    img.src = art;

    enemyImages.set(art, img);
}

[...ENEMIES, BOSS].forEach(prepareEnemyArt);

const START_MESSAGE =
    'Wpisz wynik i naciśnij Enter lub użyj przycisku ATAK.';

let mode = 'medium';
let isRankedMatch = false;
let matchNickname = '';
let question;
let enemy;
let game;
let gifts;

const sound = new SoundEffects();

const delay = (milliseconds) =>
    new Promise((resolve) => setTimeout(resolve, milliseconds));

// Pobieranie odpowiedzi gracza

function getAnswer() {
    const value = ui.input.value.trim();
    const answer = Number(value);

    return /^[0-9]+$/.test(value) &&
        Number.isSafeInteger(answer)
        ? answer
        : null;
}

// Sterowanie dostępnością przycisków

function updateControls() {
    if (!game) return;

    const locked = game.takingTurn || game.over;

    if (ui.reward) {
        ui.reward.disabled = locked;
    }

    ui.input.readOnly = locked;
    ui.attack.disabled = locked || getAnswer() === null;
    ui.openSettings.disabled = locked || isRankedMatch;
}

// Generowanie zadania

function generateQuestion() {
    question = nextQuestion(mode);

    ui.question.textContent = `${question.expression} = ?`;
    ui.input.value = '';

    updateControls();
}

// Aktualizacja poziomu trudności

function updateDifficulty() {
    if (typeof mode === 'number') {
        ui.difficulty.textContent = isDivision
            ? `Trening: Dzielenie przez ${mode}`
            : `Trening: Tabliczka ×${mode}`;
    } else {
        const { name, min, max } = DIFFICULTIES[mode];

        const rankedLabel = isRankedMatch
            ? ' Gra Rankingowa'
            : '';

        ui.difficulty.textContent =
            `Poziom: ${name} (${min}–${max})${rankedLabel}`;
    }

    for (const button of ui.settings.querySelectorAll('[data-mode]')) {
        button.setAttribute(
            'aria-pressed',
            String(button.dataset.mode === String(mode))
        );
    }
}

// Tworzenie przeciwnika

function spawnEnemy() {
    const isBoss = game.wave % 5 === 0;

    const type = isBoss
        ? BOSS
        : ENEMIES[randomInt(ENEMIES.length) - 1];

    const maxHp = type.hp + (game.wave - 1) * 5;

    enemy = {
        type,
        maxHp,
        hp: maxHp,
        isBoss
    };

    refreshAppearance();

    ui.enemySprite.classList.remove('defeated');

    updateEnemyHealth();
}

// Aktualizacja wyglądu bohatera i przeciwnika
// Zachowuje aktualne życie, falę i statystyki walki

function refreshAppearance() {

    const hero = gifts?.selected?.hero;
    const heroArt = hero?.art ?? HERO_ART;

    if (ui.heroArt.getAttribute('src') !== heroArt) {
        ui.heroArt.src = heroArt;
    }

    if (ui.heroName) {
        ui.heroName.textContent = hero?.name ?? 'Rycerz';
    }

    const skin = gifts?.selected?.enemy ?? enemy.type;

    prepareEnemyArt(skin);

    enemy.name = skin.name;

    ui.enemyName.textContent = skin.name;

    ui.enemyName.classList.toggle(
        'boss',
        enemy.isBoss
    );

    const nextArt = enemyImages.get(skin.art);

    if (ui.enemyArt !== nextArt) {
        ui.enemyArt.replaceWith(nextArt);
        ui.enemyArt = nextArt;
    }
}

// Aktualizacja życia przeciwnika

function updateEnemyHealth() {
    ui.enemyHpText.textContent =
        `${enemy.hp}/${enemy.maxHp}`;

    ui.enemyHpBar.style.width =
        `${100 * enemy.hp / enemy.maxHp}%`;
}

// Aktualizacja statystyk i dostępnych nagród

function updateHud() {
    ui.wave.textContent = `#${game.wave}`;
    ui.kills.textContent = game.kills;
    ui.score.textContent = game.score;

    gifts?.update();

    ui.combo.textContent = `${game.combo}×`;

    ui.comboBox.classList.toggle(
        'critical',
        game.combo >= 3
    );

    ui.heroHealth.textContent =
        '♥'.repeat(game.hp) +
        '♡'.repeat(MAX_HEALTH - game.hp);

    ui.heroHealth.setAttribute(
        'aria-label',
        `Życie rycerza: ${game.hp} z ${MAX_HEALTH}`
    );
}

// Komunikaty podczas walki

function showBanner(text, tone = 'neutral') {
    ui.banner.dataset.tone = tone;
    ui.banner.textContent = text;
}

// Animowane informacje o obrażeniach

function showPopup(sprite, text, tone = '') {
    sprite.querySelector('.popup')?.remove();

    const popup = document.createElement('span');

    popup.className = 'popup';
    popup.dataset.tone = tone;
    popup.textContent = text;

    sprite.append(popup);

    setTimeout(() => popup.remove(), 850);
}

// Prawidłowa odpowiedź i atak bohatera

async function hitEnemy(solution) {

    const combo = game.combo + 1;
    const critical = combo >= 3;
    const damage = 15 + Math.min(20, (combo - 1) * 3);

    showBanner(
        critical
            ? `Cios krytyczny! ${solution}`
            : `Trafienie! ${solution}`,
        'hit'
    );

    sound.play([
        [critical ? 520 : 340, 'sawtooth', 0.16, 0, 95],
        [critical ? 880 : 620, 'triangle', 0.18, 0.06, 1200]
    ]);

        if (isRankedMatch) {

        game.score += 10 + combo * 5;
        await delay(200);

        } else {
    
            const defeated = enemy.hp > damage
                ? 'none'
                : enemy.isBoss ? 'boss' : 'enemy';
    
            try {
    
                const [saved] = await Promise.all([
                    saveHit(combo, defeated),
                    delay(200)
                ]);
    
                game.score = saved.points;
    
            } catch (error) {
    
                game.attempts--;
                ui.heroSprite.classList.remove('attack');
                showBanner(error.message, 'miss');
                return;
            }
        }

    game.correct++;
    game.combo = combo;
    game.bestCombo = Math.max(game.bestCombo, combo);

    ui.slash.hidden = false;
    ui.enemySprite.classList.add('hit');

    enemy.hp = Math.max(0, enemy.hp - damage);

    updateEnemyHealth();
    updateHud();

    showPopup(
        ui.enemySprite,
        critical ? `−${damage} KRYT!` : `−${damage}`,
        critical ? 'critical' : ''
    );

    await delay(450);

    ui.heroSprite.classList.remove('attack');
    ui.enemySprite.classList.remove('hit');
    ui.slash.hidden = true;

    if (enemy.hp > 0) return;

    // Pokonanie przeciwnika

    game.kills++;
    if (isRankedMatch) game.score += enemy.isBoss ? 100 : 25;

    updateHud();

    showBanner(
        `Pokonano: ${enemy.name}. Nadchodzi kolejny wróg!`,
        'hit'
    );

    ui.enemySprite.classList.add('defeated');

    sound.play([
        [330, 'triangle', 0.12],
        [440, 'triangle', 0.12, 0.1],
        [660, 'triangle', 0.28, 0.2]
    ]);

    await delay(700);

    game.wave++;

    spawnEnemy();
    updateHud();
}

// Błędna odpowiedź i kontratak przeciwnika

async function missEnemy(solution) {

    game.combo = 0;

    updateHud();

    showBanner(
        `Pudło! ${solution}. Wróg kontratakuje!`,
        'miss'
    );

    sound.play([
        [460, 'sine', 0.24, 0.2, 130]
    ]);

    await delay(200);

    ui.miss.hidden = false;

    showPopup(ui.enemySprite, 'PUDŁO!');

    await delay(450);

    ui.miss.hidden = true;

    ui.heroSprite.classList.remove('attack');
    ui.enemySprite.classList.add('attack');

    sound.play([
        [160, 'sawtooth', 0.32, 0.2, 55]
    ]);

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

// Zakończenie gry

function finishGame(solution) {

    game.over = true;

    updateControls();

    ui.finalScore.textContent = game.score;
    ui.finalKills.textContent = game.kills;
    ui.finalStreak.textContent = `${game.bestCombo}×`;

    ui.finalAccuracy.textContent =
        `${Math.round(game.correct / game.attempts * 100)}%`;

    ui.finalCorrection.textContent =
        `Ostatnie działanie: ${solution}.`;

    ui.finalCorrection.hidden = isRankedMatch;

    if (ui.finalNick) {
        ui.finalNick.parentElement.hidden = !isRankedMatch;
        ui.finalNick.textContent = matchNickname;
    }

    for (const result of ui.gameover.querySelectorAll(
        '[data-casual-result]'
    )) {
        result.hidden = isRankedMatch;
    }

    const gameoverIcon =
        ui.gameover.querySelector('.gameover-icon');

    gameoverIcon.textContent = isRankedMatch
        ? 'Top 10'
        : '💀';

    gameoverIcon.setAttribute(
        'aria-hidden',
        String(!isRankedMatch)
    );

    byId('gameover-title').textContent = isRankedMatch
        ? 'Ranking'
        : 'Poległeś w walce!';

    // Obsługa rankingu

    const leaderboard = byId('ranked-leaderboard');

    if (
        isRankedMatch &&
        leaderboard &&
        typeof showTopTen === 'function'
    ) {
        leaderboard.hidden = false;

        const operation = isDivision
            ? 'dzielenie'
            : 'mnozenie';

        submitScore(
            operation,
            mode,
            matchNickname,
            game.score
        ).then(response => showTopTen(
            leaderboard,
            operation,
            mode,
            response
        ));
    }

    ui.gameover.showModal();

    sound.play([
        [260, 'sawtooth', 0.25, 0, 220],
        [220, 'sawtooth', 0.25, 0.22, 180],
        [175, 'sawtooth', 0.5, 0.44, 90]
    ]);
}

// Obsługa pojedynczej tury

async function playTurn(event) {

    event.preventDefault();

    if (!game) return;

    const answer = getAnswer();

    if (
        answer === null ||
        game.takingTurn ||
        game.over ||
        ui.settings.open ||
        gifts?.isOpen()
    ) {
        return;
    }

    game.takingTurn = true;
    game.attempts++;

    updateControls();

    ui.heroSprite.classList.add('attack');

    const solution =
        `${question.expression} = ${question.answer}`;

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

    if (
        document.activeElement === document.body ||
        document.activeElement === ui.attack
    ) {
        ui.input.focus({ preventScroll: true });
    }
}

// Rozpoczęcie nowej rozgrywki

async function resetGame() {

    let progress = null;

    if (!isRankedMatch) {

        const buttons = [
            byId('start-play'),
            byId('start-ranked'),
            ui.restart,
            ui.openSettings
        ].filter(Boolean);

        const status = ui.gameover.open
            ? ui.finalCorrection
            : document.querySelector('.match-status');

        buttons.forEach(button => button.disabled = true);

        if (status) {
            status.textContent = 'Wczytuję postępy…';
        }

        try {

            progress = await loadProgress();

            if (status) status.textContent = '';

        } catch (error) {

            if (status) {
                status.textContent =
                    'Nie udało się wczytać postępów. Spróbuj ponownie.';
            }

            return false;

        } finally {

            buttons.forEach(button => button.disabled = false);
        }
    }
    
    game = {
        hp: MAX_HEALTH,
        wave: 1,
        kills: 0,
        score: progress?.points ?? 0,
        combo: 0,
        bestCombo: 0,
        attempts: 0,
        correct: 0,
        takingTurn: false,
        over: false
    };

    // Nagrody wyłącznie w zwykłej rozgrywce

    if (
        !isRankedMatch &&
        ui.reward &&
        typeof createRewards === 'function' &&
        typeof CHRISTMAS_PAIRS !== 'undefined'
    ) {
        gifts ??= createRewards(
            CHRISTMAS_PAIRS,
            refreshAppearance,
            updateHud
        );

        gifts.reset(game, progress);
    }

    ui.heroSprite.querySelector('.popup')?.remove();
    ui.enemySprite.querySelector('.popup')?.remove();

    ui.input.disabled = false;

    showBanner(START_MESSAGE);

    spawnEnemy();
    updateHud();
    generateQuestion();

    return true;
}

// Generowanie gwiazd na niebie

for (let index = 0; index < 28; index++) {

    const star = document.createElement('span');
    const size = `${Math.random() * 2.5 + 1}px`;

    star.className = 'star';
    star.style.width = size;
    star.style.height = size;
    star.style.left = `${Math.random() * 100}%`;
    star.style.top = `${Math.random() * 55}%`;

    star.style.setProperty(
        '--duration',
        `${2 + Math.random() * 3}s`
    );

    star.style.setProperty(
        '--delay',
        `${-Math.random() * 3}s`
    );

    ui.stars.append(star);
}

// Generowanie przycisków treningowych

for (let table = 2; table <= 10; table++) {

    const button = document.createElement('button');

    button.type = 'button';
    button.dataset.mode = table;

    button.textContent = isDivision
        ? `÷${table}`
        : `×${table}`;

    button.setAttribute(
        'aria-label',
        isDivision
            ? `Dzielenie przez ${table}`
            : `Tabliczka mnożenia przez ${table}`
    );

    ui.tables.append(button);
}

// Obsługa formularza odpowiedzi

ui.input.addEventListener('input', updateControls);

ui.form.addEventListener('submit', playTurn);

// Obsługa dźwięku

ui.sound.addEventListener('click', () => {

    sound.toggle();

    ui.sound.setAttribute(
        'aria-pressed',
        String(sound.enabled)
    );

    ui.soundIcon.textContent = sound.enabled
        ? '🔊'
        : '🔇';
});

// Otwieranie ustawień

ui.openSettings.addEventListener('click', () => {

    ui.settings.showModal();

    ui.settings.querySelector(
        '[aria-pressed="true"]'
    ).focus();
});

// Zmiana poziomu trudności

ui.settings.addEventListener('click', (event) => {

    const option = event.target.closest('button[data-mode]');

    if (!option || isRankedMatch) return;

    const selected = option.dataset.mode;

    mode = Object.hasOwn(DIFFICULTIES, selected)
        ? selected
        : Number(selected);

    updateDifficulty();

    ui.settings.close();

    if (!game) return;

    showBanner(START_MESSAGE);

    generateQuestion();

    ui.input.focus({ preventScroll: true });
});

// Ponowne rozpoczęcie gry

ui.gameover.addEventListener('cancel', (event) => {
    event.preventDefault();
});

ui.restart.addEventListener('click', async () => {

    if (!await resetGame()) return;

    ui.gameover.close();

    ui.input.focus({ preventScroll: true });
});

// Obsługa pełnego ekranu

const fullscreenButton = byId('fullscreen');
const fullscreenStatus = byId('fullscreen-status');

const fullscreenElement = () =>
    document.fullscreenElement ||
    document.webkitFullscreenElement;

function updateFullscreenButton() {
    fullscreenButton.setAttribute(
        'aria-pressed',
        String(Boolean(fullscreenElement()))
    );
}

fullscreenButton.addEventListener('click', async () => {

    fullscreenStatus.hidden = true;

    const active = Boolean(fullscreenElement());

    const target = active
        ? document
        : document.documentElement;

    const toggle = active
        ? document.exitFullscreen ||
          document.webkitExitFullscreen
        : target.requestFullscreen ||
          target.webkitRequestFullscreen;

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

document.addEventListener(
    'fullscreenchange',
    updateFullscreenButton
);

document.addEventListener(
    'webkitfullscreenchange',
    updateFullscreenButton
);

// Obsługa trybu dzielenia

if (isDivision) {

    const title = 'Dzielenie vs Nieumarli';

    document.title = `${title} | Math Heroes`;

    byId('game-title').textContent = title;

    byId('range-description').textContent =
        'Wybierz zakres dzielników i wyników.';

    byId('tables-title').textContent =
        'Trening dzielenia przez wybraną liczbę';
}

updateDifficulty();

// Wybór rodzaju rozgrywki

const matchStart = byId('match-start');

async function startMatch(ranked = false, nickname = '') {

    if (game) return;

    isRankedMatch = ranked;
    matchNickname = nickname;

    updateDifficulty();
    if (!await resetGame()) return;

    matchStart.hidden = true;

    for (const element of ui.game.querySelectorAll(
        '[data-match-content]'
    )) {
        element.hidden = false;
    }

    ui.question.focus({ preventScroll: true });
}

if (matchStart) {

    byId('start-play').addEventListener(
        'click',
        () => startMatch()
    );

} else {
    resetGame();
}

// Powrót do menu bez pozostawiania gry w historii przeglądarki

document.querySelector('.game-home').addEventListener('click', event => {

    if (
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
    ) return;

    event.preventDefault();

    window.location.replace(event.currentTarget.href);
});

// Zabezpieczenie przed przywróceniem poprzedniej rozgrywki

window.addEventListener('pageshow', event => {

    if (event.persisted && game) {
        window.location.reload();
    }

});

// Pobieranie postępów gracza

async function loadProgress() {

    try {

        return await PlayerProgress.load();

    } catch (error) {

        if (
            error.status === 401 ||
            !sessionStorage.getItem('math-heroes-session')
        ) {
            location.replace(
                document.querySelector('.game-home').href
            );
        }

        throw error;
    }
}

// Zapisywanie punktów za trafienie

async function saveHit(combo, defeated) {

    try {

        return await PlayerProgress.hit(combo, defeated);

    } catch (error) {

        const saved = await loadProgress();

        const bonus = defeated === 'boss'
            ? 100
            : defeated === 'enemy' ? 25 : 0;

        if (
            !error.status &&
            saved.points === game.score + 10 + combo * 5 + bonus
        ) {
            return saved;
        }

        if (
            saved.points !== game.score ||
            error.status === 409
        ) {

            game.score = saved.points;

            gifts?.reset(game, saved);

            refreshAppearance();
            updateHud();
        }

        throw new Error(
            'Nie zapisano trafienia. Spróbuj ponownie.'
        );
    }
}
