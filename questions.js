'use strict';

const isDivision = new URLSearchParams(location.search).get('tryb') === 'dzielenie';
const DIFFICULTIES = {
    easy: { name: 'Łatwy', min: 1, max: 5 },
    medium: { name: 'Standardowy', min: 5, max: 10 },
    hard: { name: 'Trudny', min: 8, max: 12 }
};

const randomInt = (max, min = 1) => Math.floor(Math.random() * (max - min + 1)) + min;

const recentQuestions = [];

function nextQuestion(mode) {
    const isTraining = typeof mode === 'number';
    const { min = 1, max } = isTraining ? { max: 10 } : DIFFICULTIES[mode];
    const [firstMin, firstMax] = isTraining ? [mode, mode] : [min, max];
    const availableQuestions = [];

    for (let a = firstMin; a <= firstMax; a++) {
        for (let b = min; b <= max; b++) {
            const key = isDivision ? `${a * b} ÷ ${a}` : `${Math.min(a, b)} × ${Math.max(a, b)}`;
            if (!recentQuestions.includes(key)) {
                availableQuestions.push({ a, b, key });
            }
        }
    }

    let { a, b, key } = availableQuestions[randomInt(availableQuestions.length) - 1];
    if (isTraining && !isDivision && Math.random() < 0.5) [a, b] = [b, a];

    recentQuestions.push(key);
    if (recentQuestions.length > 2) recentQuestions.shift();

    return isDivision
        ? { expression: key, answer: b }
        : { expression: `${a} × ${b}`, answer: a * b };
}