'use strict';

const RANKING_API = 'https://math-heroes.boguwyrw.workers.dev';

async function submitScore(operation, difficulty, nick, score) {
    try {
        await fetch(RANKING_API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ operation, difficulty, nick, score })
        });
    } catch {
        // brak zapisu nie może blokować końca gry
    }
}

async function showTopTen(container, operation, difficulty) {
    const status = document.createElement('p');
    status.className = 'dialog-copy';
    status.textContent = 'Wczytywanie rankingu…';
    container.replaceChildren(status);

    try {
        const response = await fetch('./ranking/ranking.json', { cache: 'no-cache' });
        if (!response.ok) throw new Error('Błąd odczytu rankingu');

        const ranking = await response.json();
        const entries = ranking?.[operation]?.[difficulty];
        if (!Array.isArray(entries)) throw new Error('Brak kategorii w pliku rankingu');

        const topTen = entries
            .filter(entry => typeof entry?.nick === 'string'
                && /^\S{1,12}$/.test(entry.nick)
                && Number.isSafeInteger(entry.score)
                && entry.score >= 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 10);

        const list = document.createElement('ol');
        for (const { nick, score } of topTen) {
            const row = document.createElement('li');
            row.textContent = `${nick} — ${score} pkt`;
            list.append(row);
        }
        status.replaceWith(list);
    } catch {
        status.textContent = 'Nie udało się wczytać rankingu.';
    }
}
