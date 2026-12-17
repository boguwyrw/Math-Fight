const btnNoNick = document.getElementById('btn-no-nick');
const noNickForm = document.getElementById('no-nick-form');
const newNickInput = document.getElementById('new-nick-input');
const gameModes = document.querySelector('.home-modes');

btnNoNick.addEventListener('click', () => {
    noNickForm.style.display = 'block';
    newNickInput.focus();
});

noNickForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const nick = newNickInput.value.trim();
    if (!nick) return;

    noNickForm.style.display = 'none';
    btnNoNick.style.display = 'none';
    gameModes.style.display = '';
});
