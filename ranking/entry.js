
'use strict';

const rankedEntry = document.getElementById('ranked-entry');
const rankedNick = document.getElementById('ranked-nick');
const rankedSubmit = document.getElementById('ranked-submit');
const rankedStatus = document.getElementById('ranked-status');

function updateRankedSubmit() {
    const valid = rankedNick.validity.valid;
    rankedSubmit.disabled = !valid;
    rankedSubmit.classList.toggle('attack-button', valid);
}

document.getElementById('start-ranked').addEventListener('click', () => {
    document.getElementById('match-actions').hidden = true;
    rankedEntry.hidden = false;
    updateRankedSubmit();
    rankedNick.focus({ preventScroll: true });
});

rankedNick.addEventListener('input', () => {
    updateRankedSubmit();
    rankedStatus.textContent = '';
});

rankedEntry.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!rankedNick.validity.valid) return;

    if (!Object.hasOwn(DIFFICULTIES, mode)) {
        rankedStatus.textContent = 'Wybierz poziom Łatwy, Standardowy albo Trudny.';
        return;
    }

        startMatch(true, rankedNick.value);
});
