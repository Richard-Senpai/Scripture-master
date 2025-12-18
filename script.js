// bibleVerses is loaded globally from data.js

// --- State Variables ---
let currentState = {
    score: 0,
    currentQuestionIndex: 0,
    isPlaying: false,
    timer: null,
    timeLeft: 0,
    settings: {
        difficulty: 'progressive',
        timeLimit: 30
    },
    activeQuestions: [],
    highScore: localStorage.getItem('bibleGameHighScore') || 0,
    lives: 3,
    playerName: '',
    totalQuestionsAnswered: 0
};

// --- DOM Elements ---
const screens = {
    start: document.getElementById('start-screen'),
    game: document.getElementById('game-screen'),
    results: document.getElementById('results-screen')
};

const elements = {
    difficultySelect: document.getElementById('difficulty'),
    timerSelect: document.getElementById('timer'),
    startBtn: document.getElementById('start-btn'),
    restartBtn: document.getElementById('restart-btn'),
    homeBtn: document.getElementById('home-btn'),
    scoreTracker: document.getElementById('score-tracker'),
    livesTracker: document.getElementById('lives-tracker'),
    questionTracker: document.getElementById('question-tracker'),
    timerFill: document.getElementById('timer-fill'),
    verseText: document.getElementById('verse-text'),
    optionsContainer: document.getElementById('options-container'),
    finalScore: document.getElementById('final-score'),
    highScoreDisplay: document.getElementById('high-score-display'),
    feedbackMessage: document.getElementById('feedback-message')
};

// --- Helper Functions ---
function getDifficultyValue(diff) {
    const table = { 'simple': 1, 'medium': 2, 'hard': 3 };
    return table[diff] || 0;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

function switchScreen(screenName) {
    Object.values(screens).forEach(s => s.classList.remove('active'));
    screens[screenName].classList.add('active');
}

// --- Game Logic ---
function init() {
    elements.startBtn.addEventListener('click', startGame);
    elements.restartBtn.addEventListener('click', startGame);
    elements.homeBtn.addEventListener('click', () => switchScreen('start'));
    elements.highScoreDisplay.textContent = currentState.highScore;
    updateLeaderboardDisplay();
}

function startGame() {
    const playerNameInput = document.getElementById('player-name');
    const playerName = playerNameInput.value.trim();

    if (!playerName) {
        alert("Please enter your name to start!");
        return;
    }

    currentState.playerName = playerName;

    // Get Settings
    currentState.settings.difficulty = elements.difficultySelect.value;
    currentState.settings.timeLimit = parseInt(elements.timerSelect.value);

    // Prepare Questions
    let questionsPool = [...bibleVerses];

    if (currentState.settings.difficulty === 'progressive') {
        shuffleArray(questionsPool);
    } else {
        questionsPool = questionsPool.filter(q => q.difficulty === currentState.settings.difficulty);
        shuffleArray(questionsPool);
    }

    currentState.activeQuestions = questionsPool;

    currentState.score = 0;
    currentState.lives = 3;
    currentState.currentQuestionIndex = 0;
    currentState.isPlaying = true;

    currentState.totalQuestionsAnswered = 0;

    updateStats();
    switchScreen('game');
    loadQuestion();
}

function loadQuestion() {
    if (currentState.currentQuestionIndex >= currentState.activeQuestions.length) {
        shuffleArray(currentState.activeQuestions);
        currentState.currentQuestionIndex = 0;
    }

    const currentQuestion = currentState.activeQuestions[currentState.currentQuestionIndex];
    elements.verseText.textContent = `"${currentQuestion.text}"`;

    currentState.timeLeft = currentState.settings.timeLimit;
    startTimer();

    generateOptions(currentQuestion);
    updateStats();
}

function generateOptions(currentQuestion) {
    const options = [currentQuestion];
    const otherVerses = bibleVerses.filter(v => v.citation !== currentQuestion.citation);
    const shuffledOthers = shuffleArray([...otherVerses]);

    for (let i = 0; i < 3 && i < shuffledOthers.length; i++) {
        options.push(shuffledOthers[i]);
    }

    shuffleArray(options);

    elements.optionsContainer.innerHTML = '';
    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.classList.add('option-btn');
        btn.textContent = opt.citation;
        btn.onclick = () => checkAnswer(opt, currentQuestion, btn);
        elements.optionsContainer.appendChild(btn);
    });
}

function startTimer() {
    clearInterval(currentState.timer);
    elements.timerFill.style.width = '100%';
    elements.timerFill.style.transition = 'none';
    void elements.timerFill.offsetWidth;
    elements.timerFill.style.transition = `width ${currentState.timeLeft}s linear`;
    elements.timerFill.style.width = '0%';

    currentState.timer = setInterval(() => {
        currentState.timeLeft--;
        if (currentState.timeLeft <= 0) {
            handleTimeOut();
        }
    }, 1000);
}

function handleTimeOut() {
    clearInterval(currentState.timer);

    currentState.lives--;
    updateStats();

    const buttons = elements.optionsContainer.querySelectorAll('.option-btn');
    const correctCitaion = currentState.activeQuestions[currentState.currentQuestionIndex].citation;

    buttons.forEach(btn => {
        if (btn.textContent === correctCitaion) {
            btn.classList.add('correct');
        }
        btn.disabled = true;
    });

    if (currentState.lives <= 0) {
        setTimeout(endGame, 1500);
    } else {
        setTimeout(() => {
            nextQuestion();
        }, 1500);
    }
}

function checkAnswer(selectedOption, currentQuestion, btnElement) {
    if (!currentState.isPlaying) return;

    clearInterval(currentState.timer);

    const buttons = elements.optionsContainer.querySelectorAll('.option-btn');
    buttons.forEach(b => b.disabled = true);

    const isCorrect = selectedOption.citation === currentQuestion.citation;

    if (isCorrect) {
        btnElement.classList.add('correct');
        const timeBonus = Math.floor(currentState.timeLeft * 5);
        currentState.score += (100 + timeBonus);
    } else {
        btnElement.classList.add('wrong');
        currentState.lives--;
        buttons.forEach(b => {
            if (b.textContent === currentQuestion.citation) {
                b.classList.add('correct');
            }
        });
    }

    updateStats();

    if (currentState.lives <= 0) {
        setTimeout(endGame, 1500);
    } else {
        setTimeout(() => {
            currentState.currentQuestionIndex++;
            currentState.totalQuestionsAnswered++;
            loadQuestion();
        }, 1500);
    }
}

function nextQuestion() {
    currentState.currentQuestionIndex++;
    currentState.totalQuestionsAnswered++;
    loadQuestion();
}

function updateStats() {
    elements.scoreTracker.textContent = `Score: ${currentState.score}`;
    elements.livesTracker.textContent = `Lives: ${currentState.lives}`;
    elements.questionTracker.textContent = `Question: ${currentState.totalQuestionsAnswered + 1}`;
}

function endGame() {
    currentState.isPlaying = false;
    clearInterval(currentState.timer);

    elements.finalScore.textContent = currentState.score;

    if (currentState.score > currentState.highScore) {
        currentState.highScore = currentState.score;
        localStorage.setItem('bibleGameHighScore', currentState.highScore);
    }

    // Check Leaderboard
    updateLeaderboard(currentState.playerName, currentState.score);

    elements.highScoreDisplay.textContent = currentState.highScore;

    if (currentState.score > 0) {
        elements.feedbackMessage.textContent = `Well done, ${currentState.playerName}!`;
    } else {
        elements.feedbackMessage.textContent = "Keep trying!";
    }

    switchScreen('results');
}

// --- Leaderboard Logic ---
function getLeaderboard() {
    return JSON.parse(localStorage.getItem('bibleGameLeaderboard')) || [];
}

function updateLeaderboard(name, score) {
    let leaderboard = getLeaderboard();
    leaderboard.push({ name, score });
    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 3); // Keep top 3
    localStorage.setItem('bibleGameLeaderboard', JSON.stringify(leaderboard));

    updateLeaderboardDisplay();
}

function updateLeaderboardDisplay() {
    const leaderboard = getLeaderboard();
    const list = document.getElementById('leaderboard-list');
    const resultsList = document.getElementById('results-leaderboard-list');

    const html = leaderboard.map((entry, index) => `
        <li>
            <span class="rank">#${index + 1}</span>
            <span class="name">${entry.name}</span>
            <span class="score">${entry.score}</span>
        </li>
    `).join('');

    if (leaderboard.length === 0) {
        list.innerHTML = '<li class="empty-leaderboard">No records yet. Be the first!</li>';
        if (resultsList) resultsList.innerHTML = '<li class="empty-leaderboard">No records yet. Be the first!</li>';
    } else {
        list.innerHTML = html;
        if (resultsList) resultsList.innerHTML = html;
    }
}

// Initialize
init();
