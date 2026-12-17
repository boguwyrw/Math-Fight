'use strict';

const PlayerProgress = (() => {

    const url = 'https://math-heroes.boguwyrw.workers.dev/progress';

    const key = 'math-heroes-session';

    let state = null;
    let session = null;
    let queue = Promise.resolve();

    // Kolejka zapisywania postępów

    function run(change, level) {

        const task = queue.then(
            () => send(change, level)
        );

        queue = task.catch(() => {});

        return task;
    }

    // Komunikacja z Cloudflare

    async function send(change, level) {

        // Wykluczenie gry rankingowej

        if (
            typeof isRankedMatch !== 'undefined' &&
            isRankedMatch
        ) {
            throw new Error(
                'Nagrody są dostępne tylko w Rozgrywce.'
            );
        }

        // Sprawdzenie zalogowanego gracza

        const token = sessionStorage.getItem(key);

        if (!token) {
            throw new Error('Zaloguj się ponownie.');
        }

        if (change && (!state || session !== token)) {

            throw new Error(
                'Wczytaj ponownie postępy gracza.'
            );
        }

        // Kontrola kolejności zakupu nagród

        if (
            change?.action === 'buy' &&
            (
                level !== state.reward_level + 1 ||
                level > 3
            )
        ) {
            throw new Error(
                'Możesz kupić tylko kolejną nagrodę.'
            );
        }

        // Przygotowanie żądania

        const headers = {
            Authorization: 'Bearer ' + token
        };

        if (change) {
            headers['Content-Type'] = 'application/json';
        }

        let response;
        let data;

        try {

            response = await fetch(url, {

                method: change ? 'POST' : 'GET',

                headers,

                cache: 'no-store',

                body: change
                    ? JSON.stringify({
                        ...state,
                        ...change
                    })
                    : undefined
            });

            data = await response.json();

        } catch {

            state = null;

            throw new Error(
                'Nie udało się potwierdzić postępów. Wczytaj je ponownie.'
            );
        }

        // Zabezpieczenie przed zmianą konta

        if (sessionStorage.getItem(key) !== token) {

            state = null;

            throw new Error(
                'Zmieniono konto. Wczytaj ponownie postępy.'
            );
        }

        // Obsługa błędów serwera

        if (!response.ok) {

            if (response.status !== 400) {
                state = null;
            }

            const error = new Error(
                data?.error || 'Błąd zapisu postępów.'
            );

            error.status = response.status;

            throw error;
        }

        // Sprawdzenie poprawności danych

        if (
            !Number.isSafeInteger(data?.points) ||
            data.points < 0 ||
            ![0, 1, 2, 3].includes(data.reward_level)
        ) {

            state = null;

            throw new Error(
                'Nieprawidłowe dane postępów.'
            );
        }

        // Aktualizacja postępów gracza

        session = token;

        state = Object.freeze({

            points: data.points,

            reward_level: data.reward_level
        });

        return state;
    }

    // Funkcje dostępne dla battle.js i rewards.js

    return {

        // Pobranie zapisanych postępów

        load: () => run(),

        // Zapis prawidłowej odpowiedzi

        hit: (combo, defeated = 'none') => run({
            action: 'hit',
            combo,
            defeated
        }),

        // Zakup kolejnej nagrody

        buy: level => run({
            action: 'buy'
        }, level)
    };

})();
