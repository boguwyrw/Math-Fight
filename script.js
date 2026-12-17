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

    nickInput.maxLength = 12;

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
    
    if (fields.disabled && !(await registerPlayer(nick))) return;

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

// Nie mam Nicka

let newPlayer = null;

const nickLabel = form.querySelector('label');
const pinBox = document.createElement('div');

pinBox.setAttribute('role', 'status');
pinBox.hidden = true;

message.before(pinBox);

// Przywracanie formularza

form.addEventListener('reset', () => {

    newPlayer = null;

    pinBox.hidden = true;
    pinBox.textContent = '';

    nickLabel.textContent = 'Wpisz swój nick';
    nickInput.readOnly = false;

    start.textContent = 'Start';
});

// Rejestracja gracza

async function registerPlayer(nick) {

    if (!/^\S{1,12}$/u.test(nick)) {

        message.textContent =
            'Nick musi mieć 1–12 znaków bez spacji.';

        return false;
    }

    start.disabled = true;
    back.disabled = true;
    nickInput.readOnly = true;

    message.textContent = '';

    try {

        const path = newPlayer
            ? '/login'
            : '/register';

        const response = await fetch(
            'https://math-heroes.boguwyrw.workers.dev' + path,
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify(
                    newPlayer ?? { nick }
                )
            }
        );

        const data = await response.json();

        if (!response.ok) {

            message.textContent =
                data.error || 'Spróbuj ponownie.';

            return false;
        }

        // Wyświetlenie wygenerowanego PIN-u

        if (!newPlayer) {

            const { pin } = data;

            if (
                typeof pin !== 'string' ||
                !/^\d{8}$/.test(pin)
            ) {

                message.textContent =
                    'Serwer nie zwrócił prawidłowego PIN-u.';

                return false;
            }

            newPlayer = {
                nick: data.nick || nick,
                pin
            };

            nickLabel.textContent = 'Konto utworzone';

            nickInput.value = newPlayer.nick;

            const code = document.createElement('h2');

            code.textContent =
                pin.slice(0, 4) + ' ' + pin.slice(4);

            pinBox.replaceChildren(
                'Zapisz PIN. Zobaczysz go tylko raz.',
                code
            );

            pinBox.hidden = false;

            start.textContent = 'Mam zapisany PIN';

            return false;
        }

        // Automatyczne logowanie

        if (!data.token) {

            message.textContent =
                'Nie udało się zalogować. Spróbuj ponownie.';

            return false;
        }

        sessionStorage.setItem(
            'math-heroes-session',
            data.token
        );

        return true;

    } catch {

        message.textContent =
            'Nie udało się połączyć. Spróbuj ponownie.';

        return false;

    } finally {

        nickInput.readOnly = Boolean(newPlayer);

        start.disabled = false;
        back.disabled = false;
    }
}
