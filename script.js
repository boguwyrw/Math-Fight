const btnNoNick = document.getElementById('btn-no-nick');
const noNickForm = document.getElementById('no-nick-form');
const newNickInput = document.getElementById('new-nick-input');
const gameModes = document.querySelector('.home-modes');

btnNoNick.addEventListener('click', () => {
    btnNoNick.hidden = true;
    noNickForm.hidden = false;
    newNickInput.focus();
});

noNickForm.addEventListener('submit', (event) => {
    event.preventDefault();

    const nick = newNickInput.value.trim();
    if (!nick) return;

    noNickForm.hidden = true;
    gameModes.style.display = '';
});
