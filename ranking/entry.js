
'use strict';

const rankedEntry = document.getElementById('ranked-entry');
const rankedNick = document.getElementById('ranked-nick');
const rankedSubmit = document.getElementById('ranked-submit');
const rankedStatus = document.getElementById('ranked-status');

document.getElementById('start-ranked').addEventListener('click', () => {
    document.getElementById('match-actions').hidden = true;
    rankedEntry.hidden = false;
    rankedSubmit.disabled = !rankedNick.validity.valid;
    rankedNick.focus({ preventScroll: true });
});

rankedNick.addEventListener('input', () => {
    rankedSubmit.disabled = !rankedNick.validity.valid;
    rankedStatus.textContent = '';
});

rankedEntry.addEventListener('submit', (event) => {
    event.preventDefault();
    if (rankedNick.validity.valid) {
        rankedStatus.textContent = 'Strona w budowie';
    }
});
