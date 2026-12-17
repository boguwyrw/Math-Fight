'use strict';

function createRewards(pairs, changeAppearance, updateHud) {

    const chest = document.getElementById('reward');
    const dialog = document.getElementById('rewards');
    const balance = document.getElementById('gift-balance');
    const notice = document.getElementById('gift-notice');
    const basic = document.getElementById('gift-basic');

    const owned = new Set();

    let match;
    let selected = null;

    let linked = false;
    let saving = false;
    
    // Przywracanie postępów gracza
    
    function applyProgress(progress) {
    
        match.score = progress.points;
    
        owned.clear();
    
        for (const pair of pairs.slice(0, progress.reward_level)) {
            owned.add(pair);
        }
    }
    
    // Zakup nagrody z zapisem w Cloudflare
    
    async function buySaved(pair) {
    
        const currentMatch = match;
        const level = pairs.indexOf(pair) + 1;
    
        saving = true;
    
        renderDialog();
    
        balance.textContent = 'Zapisuję zakup…';
    
        let progress;
        let message = '';
    
        try {
    
            progress = await PlayerProgress.buy(level);
    
        } catch (error) {
    
            message = error.message;
    
            // Ponowne pobranie salda bez powtarzania zakupu
    
            if (error.status !== 401 && match === currentMatch) {
    
                try {
    
                    progress = await PlayerProgress.load();
    
                } catch (readError) {
    
                    message = readError.message;
                }
            }
        }
    
        if (match !== currentMatch) return;
    
        saving = false;
    
        if (progress) {
            applyProgress(progress);
        }
    
        updateHud();
    
        if (progress && owned.has(pair)) {
    
            balance.textContent =
                `Kupiono parę. Pozostało ${match.score} pkt.`;
    
        } else {
    
            balance.textContent = message;
        }
    }
    
    // Sprawdzenie dostępności nagród
    function canUse() {
        return match &&
            !saving &&
            !match.takingTurn &&
            !match.over;
    }

    // Kolejność odblokowywania: 250 → 500 → 1000
    function nextPair() {
        return pairs.find(pair => !owned.has(pair));
    }

    // Sprawdzenie możliwości zakupu
    function canBuy(pair) {
        return !!pair &&
            pair === nextPair() &&
            match.score >= pair.cost;
    }

    // Wybór odblokowanej pary postaci
    function choose(pair) {
        if (!canUse() || !dialog.open) return;
        if (pair && !owned.has(pair)) return;

        selected = pair;

        changeAppearance();
        update();
        dialog.close();
    }

    // Zakup prezentu
    function buy(pair) {
        if (!canUse() || !dialog.open || !canBuy(pair)) {
            return;
        }
    
        // Zakup z zapisem na koncie gracza
    
        if (linked) return buySaved(pair);
    
        // Dotychczasowa obsługa lokalna
    
        match.score -= pair.cost;
        owned.add(pair);
    
        updateHud();
    
        balance.textContent =
            `Kupiono parę. Pozostało ${match.score} pkt.`;
    }

    // Tworzenie kart prezentów
    const cards = pairs.map(pair => {

        const card = document.createElement('section');
        card.className = 'gift-pair';

        const art = document.createElement('div');
        art.className = 'gift-art';

        const title = document.createElement('h3');
        title.textContent =
            `${pair.hero.name} i ${pair.enemy.name}`;

        const details = document.createElement('div');

        const button = document.createElement('button');
        button.type = 'button';

        button.addEventListener('click', () => {
            if (owned.has(pair)) {
                choose(pair);
            } else {
                buy(pair);
            }
        });

        details.append(title, button);
        card.append(art, details);

        document.getElementById('gift-pairs').append(card);

        return { pair, card, art, button, title };
    });

    // Aktualizacja okna prezentów
    function renderDialog() {

        balance.textContent = `Masz ${match.score} pkt`;

        basic.hidden = !selected;
        basic.disabled = saving;

        for (const { pair, card, button, title } of cards) {

            const purchased = owned.has(pair);
            const current = pair === selected;
            const locked = !purchased && pair !== nextPair();

            button.disabled =
                saving || current || (!purchased && !canBuy(pair));

            card.classList.toggle('chosen', current);
            card.classList.toggle('locked', locked);

            if (current) {
                button.textContent = 'Wybrano';
            } else if (purchased) {
                button.textContent = 'Wybierz parę';
            } else if (locked) {
                button.textContent = `🔒 ${pair.cost} pkt`;
            } else {
                button.textContent = `Odbierz za ${pair.cost} pkt`;
            }

            button.setAttribute(
                'aria-label',
                button.textContent + ' — ' + title.textContent
            );
        }
    }

    // Aktualizacja skrzyni nagród
    function update() {

        const ready = canBuy(nextPair());

        if (ready && !chest.classList.contains('ready')) {
            notice.textContent = 'Możesz odebrać prezent!';
        }

        if (!ready) {
            notice.textContent = '';
        }

        chest.classList.toggle('ready', ready);
        chest.classList.toggle('active', !!selected);

        chest.setAttribute(
            'aria-label',
            ready ? 'Nagrody, prezent do odebrania' : 'Nagrody'
        );

        if (dialog.open) {
            renderDialog();
        }
    }

    // Otwieranie skrzyni nagród
    chest.addEventListener('click', () => {

        if (!canUse()) return;

        notice.textContent = '';

        for (const { pair, art } of cards) {

            if (art.childElementCount) continue;

            for (const character of [pair.hero, pair.enemy]) {

                const picture = new Image();

                picture.alt = '';
                picture.src = character.art;

                art.append(picture);
            }
        }

        renderDialog();
        dialog.showModal();
    });

    // Powrót do podstawowych postaci
    basic.addEventListener('click', () => {
        choose(null);
    });

    // Funkcje dostępne dla battle.js
        // Funkcje dostępne dla battle.js

    return {

        reset(game, progress) {

            match = game;

            owned.clear();

            selected = null;
            saving = false;

            linked = Boolean(progress);

            // Przywracanie zakupionych nagród

            if (linked) {

                applyProgress(progress);

                document.getElementById('gift-info').textContent =
                    'Kupuj pary po kolei. Kupione pary zostają na Twoim koncie.';
            }

            chest.hidden = false;

            if (dialog.open) {
                dialog.close();
            }

            update();
        },

        update,

        get selected() {
            return selected;
        },

        isOpen: () => dialog.open || saving
    };
}
