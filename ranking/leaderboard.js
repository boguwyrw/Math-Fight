'use strict';

const RANKING_API = 'https://math-heroes.boguwyrw.workers.dev';

// Zapisywanie wyniku gry rankingowej

async function submitScore(operation, difficulty, nick, score) {

    try {

        const token = sessionStorage.getItem(
            'math-heroes-session'
        );

        if (!token) {
            return new Response(null, { status: 401 });
        }

        return await fetch(RANKING_API, {

            method: 'POST',

            headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + token
            },

            body: JSON.stringify({
                operation,
                difficulty,
                nick,
                score
            })
        });

    } catch {

        // Błąd zapisu nie może blokować zakończenia gry

        return Response.error();
    }
}

// Wyświetlanie rankingu Top 10

async function showTopTen(container, operation, difficulty, saved) {

    const status = document.createElement('p');

    status.className = 'dialog-copy';
    status.textContent = 'Wczytywanie rankingu…';

    container.replaceChildren(status);

    try {

        const response = saved ?? await fetch(
            RANKING_API,
            {
                cache: 'no-cache'
            }
        );

        // Obsługa błędów zapisu

        if (saved && !response.ok) {

            status.textContent = response.status === 401
                ? 'Sesja wygasła. Wynik nie został zapisany. Zaloguj się ponownie.'
                : 'Nie udało się potwierdzić zapisu wyniku.';

            return;
        }

        if (!response.ok) {
            throw new Error('Błąd odczytu rankingu');
        }

        const ranking = await response.json();

        // Wybór działania i poziomu trudności

        const entries = ranking?.[operation]?.[difficulty];

        if (!Array.isArray(entries)) {
            throw new Error('Brak kategorii w rankingu');
        }

        // Sprawdzanie i sortowanie wyników

        const topTen = entries

            .filter(entry =>
                typeof entry?.nick === 'string' &&
                /^\S{1,12}$/u.test(entry.nick) &&
                Number.isSafeInteger(entry.score) &&
                entry.score >= 0
            )

            .sort((a, b) => b.score - a.score)

            .slice(0, 10);

        // Tworzenie listy Top 10

        const list = document.createElement('ol');

        for (const { nick, score } of topTen) {

            const row = document.createElement('li');

            row.textContent = `${nick} — ${score} pkt`;

            list.append(row);
        }

        status.replaceWith(list);

    } catch {

        status.textContent =
            'Nie udało się wczytać rankingu.';
    }
}
