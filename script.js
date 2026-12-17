const get = id => document.getElementById(id);

const choices = get('nick-choices');
const form = get('no-nick-form');
const nickInput = get('new-nick-input');
const fields = get('pin-fields');
const first = get('pin-first');
const second = get('pin-second');
const message = get('nick-error');
const start = get('btn-start');
const back = get('btn-back');

// Wyświetlanie formularza

function openForm(login) {
    form.reset();

    message.textContent = '';
    choices.hidden = true;

    fields.hidden = !login;
    fields.disabled = !login;

    nickInput.maxLength = login ? 12 : 16;

    form.hidden = false;
    nickInput.focus();
}

// Wybór przycisku

get('btn-have-nick').onclick = () => openForm(true);

get('btn-no-nick').onclick = () => openForm(false);

// Powrót do wyboru

back.onclick = () => {
    form.reset();
    form.hidden = true;
    choices.hidden = false;

    get(fields.disabled
        ? 'btn-no-nick'
        : 'btn-have-nick'
    ).focus();
};

// Obsługa dwóch pól PIN

for (const input of [first, second]) {

    input.oninput = () => {

        input.value = input.value.replace(/\D/g, '');

        if (input === first && first.value.length === 4) {
            second.focus();
        }
    };
}

// Przycisk Start

form.onsubmit = async event => {

    event.preventDefault();

    if (start.disabled) return;

    const nick = nickInput.value.trim();

    if (!nick) {
        message.textContent = 'Wpisz nick.';
        return;
    }

    // Mam Nick

    if (!fields.disabled) {

        start.disabled = true;
        back.disabled = true;
        message.textContent = '';

        try {

            const response = await fetch(
                'https://math-heroes.boguwyrw.workers.dev/login',
                {
                    method: 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify({
                        nick,
                        pin: first.value + second.value
                    })
                }
            );

            const data = await response.json();

            if (!response.ok || !data.token) {
                message.textContent =
                    data.error || 'Nie udało się zalogować.';

                return;
            }

            sessionStorage.setItem(
                'math-heroes-session',
                data.token
            );

        } catch {

            message.textContent =
                'Logowanie nie powiodło się. Spróbuj ponownie.';

            return;

        } finally {

            start.disabled = false;
            back.disabled = false;
        }
    }

    // Wyświetlanie wyboru działania

    form.reset();
    form.hidden = true;

    document.querySelector('.home-modes').style.display = '';
};
