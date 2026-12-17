'use strict';

const rankedButton = byId('start-ranked');

const rankedStatus = document.createElement('p');

rankedStatus.className = 'match-status';
rankedStatus.setAttribute('role', 'status');

byId('match-actions').append(rankedStatus);

// Czyszczenie komunikatu po zmianie poziomu

ui.settings.addEventListener('click', () => {
    rankedStatus.textContent = '';
});

// Uruchamianie gry rankingowej

rankedButton.addEventListener('click', async () => {

    if (game || rankedButton.disabled) return;

    // Sprawdzenie poziomu trudności

    if (!Object.hasOwn(DIFFICULTIES, mode)) {

        rankedStatus.textContent =
            'Wybierz poziom Łatwy, Standardowy lub Trudny.';

        return;
    }

    // Pobranie danych logowania

    const token = sessionStorage.getItem(
        'math-heroes-session'
    );

    const home = document.querySelector('.game-home').href;

    if (!token) {
        return location.replace(home);
    }

    // Blokada przycisków podczas pobierania nicku

    rankedButton.disabled = true;
    byId('start-play').disabled = true;
    ui.openSettings.disabled = true;

    rankedStatus.textContent = 'Pobieram nick…';

    try {

        const response = await fetch(
            RANKING_API + '/me',
            {
                headers: {
                    Authorization: 'Bearer ' + token
                },

                cache: 'no-store'
            }
        );

        // Wygaśnięcie logowania

        if (response.status === 401) {

            sessionStorage.removeItem(
                'math-heroes-session'
            );

            return location.replace(home);
        }

        if (!response.ok) {
            throw new Error();
        }

        const { nick } = await response.json();

        if (
            typeof nick !== 'string' ||
            !/^\S{1,12}$/u.test(nick)
        ) {
            throw new Error();
        }

        rankedStatus.textContent = '';

        // Rozpoczęcie gry z nickiem gracza

        startMatch(true, nick);

    } catch {

        rankedStatus.textContent =
            'Nie udało się pobrać nicku. Spróbuj ponownie.';

    } finally {

        if (!game) {

            rankedButton.disabled = false;
            byId('start-play').disabled = false;
            ui.openSettings.disabled = false;
        }
    }
});
