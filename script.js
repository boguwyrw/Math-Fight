const CLOUDFLARE_NICK_URL = '/api/nick'; // podmień na swój adres Workera lub Pages Function

const btnNoNick = document.getElementById('btn-no-nick');
const noNickForm = document.getElementById('no-nick-form');
const newNickInput = document.getElementById('new-nick-input');
const btnStart = document.getElementById('btn-start');
const gameModes = document.querySelector('.home-modes');

btnNoNick.addEventListener('click', () => {
    noNickForm.hidden = false;
    newNickInput.focus();
});

noNickForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const nick = newNickInput.value.trim();
    if (!nick) return;

    btnStart.disabled = true;

    try {
        const response = await fetch(CLOUDFLARE_NICK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ nick })
        });

        if (!response.ok) {
            throw new Error('Błąd podczas zapisywania nicku');
        }

        noNickForm.hidden = true;
        btnNoNick.hidden = true;
        gameModes.hidden = false;
    } catch (error) {
        alert('Nie udało się wysłać nicku. Spróbuj ponownie.');
    } finally {
        btnStart.disabled = false;
    }
});
