const symbols = [
    'img/fruit.png', 'img/fruit.png', 'img/fruit.png',
    'img/fruit2.png', 'img/fruit2.png', 'img/fruit2.png',
    'img/fruit3.png', 'img/fruit3.png',
    'img/fruit4.png', 'img/fruit4.png',
    'img/fruit5.png',
    'img/fruit6.png',
    'img/wild.png'
];
const symbolValues = {
    'img/fruit.png': 0.5,
    'img/fruit2.png': 0.6,
    'img/fruit3.png': 0.7,
    'img/fruit4.png': 0.8,
    'img/fruit5.png': 0.9,
    'img/fruit6.png': 1.0,
    'img/wild.png': 0 // wilds não dão valor direto, são multiplicadores
};
window.updateBetDisplay = updateBetDisplay;
window.startTurboSpins = startTurboSpins;
window.cancelTurbo = cancelTurbo;
window.openTurboModal = openTurboModal;
window.closeTurboModal = closeTurboModal;
window.openBetModal = openBetModal;
window.closeBetModal = closeBetModal;

function updateBetDisplay() {
    currentBetDisplay.textContent = `R$ ${bet.toFixed(2)}`;
}

const backgroundSound = new Audio('audio/fundo.mp3');
backgroundSound.loop = true;
backgroundSound.volume = 0.2;

document.addEventListener('click', () => {
    backgroundSound.play().catch(() => {
        console.log('Erro ao tocar áudio de fundo');
    });
}, { once: true });

let balance = 100;
let bet = 5.00;
let isTurbo = false;
let isAuto = false;
let autoSpinInterval;
let spinning = false;
let turboSpinCount = 0;
let totalBetSpent = 0;  // CONTROLE DE GASTO
let accumulatedWins = 0;
let spinCountTotal = 0;  // Contador total de spins
let postResetPenaltySpins = 0;  // Nova variável global
let reachedHighBalance = false;


const spinBtn = document.getElementById("spin-btn");
const turboBtn = document.getElementById("turbo-btn");
const autoBtn = document.getElementById("auto-btn");
const betBtn = document.getElementById("bet-btn");
const turboModal = document.getElementById('turbo-modal');
const overlay = document.getElementById("overlay");
const betModal = document.getElementById("bet-modal");

const currentBetDisplay = document.getElementById("current-bet-display");

// Seleciona os botões da modal de aposta (botões que definem o valor da aposta)
const betOptionsButtons = document.querySelectorAll('.bet-option-btn');
const closeBetModalBtn = document.getElementById('close-bet-modal');

const balanceDisplay = document.createElement("div");
balanceDisplay.style.position = "absolute";
balanceDisplay.style.top = "440px";
balanceDisplay.style.left = "15%";
balanceDisplay.style.color = "#fff";
balanceDisplay.style.fontSize = "14px";
balanceDisplay.style.zIndex = "10";
balanceDisplay.dataset.value = balance;
document.querySelector(".slot-container").appendChild(balanceDisplay);

const bigWinDisplay = document.createElement("div");
bigWinDisplay.style.position = "absolute";
bigWinDisplay.style.top = "440px";
bigWinDisplay.style.left = "73%";
bigWinDisplay.style.color = "#fff";
bigWinDisplay.style.fontSize = "14px";
bigWinDisplay.style.zIndex = "3";
document.querySelector(".slot-container").appendChild(bigWinDisplay);

let accumulatedSmallWins = 0;
let accumulatedBigWins = 0;

const roundWinMessage = document.createElement('div');
roundWinMessage.id = 'round-win-message';
roundWinMessage.style.position = 'absolute';
roundWinMessage.style.top = '10px';
roundWinMessage.style.left = '50%';
roundWinMessage.style.transform = 'translateX(-50%)';
roundWinMessage.style.backgroundColor = 'rgba(255, 215, 0, 0.9)';
roundWinMessage.style.color = '#000';
roundWinMessage.style.padding = '10px 20px';
roundWinMessage.style.fontWeight = 'bold';
roundWinMessage.style.fontSize = '18px';
roundWinMessage.style.borderRadius = '8px';
roundWinMessage.style.boxShadow = '0 0 10px gold';
roundWinMessage.style.display = 'none';
roundWinMessage.style.zIndex = '9999';
document.body.appendChild(roundWinMessage);

function animateBalance(el, from, to) {
    const duration = 500;
    const steps = 30;
    const stepTime = duration / steps;
    let currentStep = 0;
    const delta = (to - from) / steps;

    const animation = setInterval(() => {
        currentStep++;
        const current = from + delta * currentStep;
        el.innerHTML = `R$ ${current.toFixed(2)}`;
        if (currentStep >= steps) {
            clearInterval(animation);
            el.innerHTML = `R$ ${to.toFixed(2)}`;
        }
    }, stepTime);
}
function updateDisplay() {
    animateBalance(balanceDisplay, parseFloat(balanceDisplay.dataset.value || "0"), balance);
    balanceDisplay.dataset.value = balance;
    bigWinDisplay.innerHTML = `R$ ${accumulatedBigWins.toFixed(2)}`;
}
const directions = [
    { dr: 0, dc: 1 },    // direita
    { dr: 1, dc: 0 },    // baixo
    { dr: 1, dc: 1 },    // diagonal para baixo direita
    { dr: 1, dc: -1 }    // diagonal para baixo esquerda
];

function checkWin() {
    const wild = "img/wild.png";
    const board = [];
    for (let row = 0; row < 3; row++) {
        board[row] = [];
        for (let col = 0; col < 3; col++) {
            const slotId = row * 3 + col + 1;
            const src = document.getElementById(`slot${slotId}`).querySelector("img").src;
            board[row][col] = src;
        }
    }

    let totalGain = 0;
    let winningSlots = new Set();
    let totalWilds = 0;

    function getSymbolKey(src) {
        return `img/${src.split("/").pop()}`;
    }

    function collectLine(line) {
        let symbol = null;
        let wildCount = 0;
        let positions = [];

        for (const [r, c] of line) {
            const cell = board[r][c];
            if (cell.includes(wild)) {
                wildCount++;
            } else {
                if (!symbol) symbol = cell;
                else if (symbol !== cell) return; // interrompe se símbolos diferentes na linha
            }
            positions.push([r, c]);
        }

        if (symbol && positions.length >= 3) {
            const symbolKey = getSymbolKey(symbol);
            const baseValue = symbolValues[symbolKey] || 0.5;
            const multiplier = 1 + (wildCount * 0.5); // Aqui o multiplicador aumenta com wilds
            const groupGain = positions.length * baseValue * bet * multiplier;

            totalGain += groupGain;
            totalWilds += wildCount;

            positions.forEach(([r, c]) => {
                const id = r * 3 + c + 1;
                winningSlots.add(id);
            });
        }
    }
    for (let row = 0; row < 3; row++) {
        collectLine([[row, 0], [row, 1], [row, 2]]); // linhas
    }
    for (let col = 0; col < 3; col++) {
        collectLine([[0, col], [1, col], [2, col]]); // colunas
    }
    collectLine([[0, 0], [1, 1], [2, 2]]); // diagonal principal
    collectLine([[0, 2], [1, 1], [2, 0]]); // diagonal secundária

    // Limpa destaques antigos
    for (let i = 1; i <= 9; i++) {
        document.getElementById(`slot${i}`).classList.remove("highlight");
    }

    if (totalGain > 0) {
        accumulatedWins += totalGain;
        winSound.currentTime = 0;
        winSound.play();

        winningSlots.forEach(id => {
            document.getElementById(`slot${id}`).classList.add("highlight");
        });
        const multiplierText = totalWilds > 0 ? ` (x${(1 + totalWilds * 0.5).toFixed(1)})` : "";
        const roundMessage = `Ganhos desta rodada: R$ ${totalGain.toFixed(2)}${multiplierText}`;

        const roundWinMessage = document.getElementById('round-win-message');
        if (roundWinMessage) {
            roundWinMessage.textContent = roundMessage;
            roundWinMessage.classList.add('show');

            // Depois de 3 segundos, remove a classe para esconder a mensagem com animação
            setTimeout(() => {
                roundWinMessage.classList.remove('show');
            }, 3000);
        }

        const bigGainThreshold = balance * 0.02;
        if (totalGain >= bigGainThreshold) {
            accumulatedBigWins += totalGain;
        } else {
            accumulatedSmallWins += totalGain;
        }

        balance += totalGain;
        updateDisplay();

        roundWinMessage.classList.add('show');

        setTimeout(() => {
            winningSlots.forEach(id => {
                document.getElementById(`slot${id}`).classList.remove("show");
            });
        }, 2000);
    }
}


const spinSound = new Audio('audio/cassinoo.mp3')
const winSound = new Audio('audio/winaudio.mp3');

function spin() {
    if (spinning) return;

    spinCountTotal++; // <- Incrementa o contador de spins

    if (spinCountTotal >= 60) {
        accumulatedWins = 0;
        totalBetSpent = 0;
        accumulatedSmallWins = 0;
        accumulatedBigWins = 0;
        spinCountTotal = 0;
        postResetPenaltySpins = 10;  // As próximas 10 rodadas terão chances menores
        console.log("Reset + modo difícil por 10 spins");
    }


    if (balance < bet && !isAuto) {
        alert("Saldo insuficiente para essa aposta!");
        return;
    }

    totalBetSpent += bet;  // CONTABILIZA O VALOR APOSTADO

    spinSound.currentTime = 0;
    spinSound.play();
    spinSound.volume = 0.1;
    spinning = true;
    if (balance >= bet) balance -= bet;
    updateDisplay();
    spinColumn(0);

    if (balance >= 150) {
        reachedHighBalance = true;
    }

}
function spinColumn(colIndex) {
    if (colIndex > 2) {
        checkWin();
        spinning = false;

        // Controle do modo turbo
        if (isTurbo && turboSpinCount > 1) {
            turboSpinCount--;
            setTimeout(spin, 300);  // Ajuste o delay se quiser mais rápido
        } else if (isTurbo && turboSpinCount <= 1) {
            isTurbo = false;
            turboBtn.style.outline = "none";
        }

        if (isAuto) {
            if (turboSpinCount > 0 || turboSpinCount === Infinity) {
                if (turboSpinCount !== Infinity) turboSpinCount--;
                autoSpinInterval = setTimeout(spin, 300);
            } else {
                isAuto = false;
                autoBtn.style.outline = "none";
            }
        }

        return;
    }

    const spinsPerSlot = isTurbo ? 10 : 20;
    let spinCount = 0;
    let lastSymbols = [null, null, null];

    const spinCycle = setInterval(() => {
        for (let row = 0; row < 3; row++) {
            const slotId = colIndex + row * 3 + 1;
            const slot = document.getElementById(`slot${slotId}`);

            let randomSymbol;
            do {
                randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
            } while (randomSymbol === lastSymbols[row]);

            lastSymbols[row] = randomSymbol;

            const img = document.createElement('img');
            img.src = randomSymbol;
            img.alt = 'símbolo';

            slot.innerHTML = '';
            slot.appendChild(img);
            void img.offsetWidth;
            img.classList.add('spinning');
        }

        spinCount++;

        if (spinCount >= spinsPerSlot) {
            clearInterval(spinCycle);

            for (let row = 0; row < 3; row++) {
                const slotId = colIndex + row * 3 + 1;
                const slot = document.getElementById(`slot${slotId}`);

                let finalSymbol;

                if (postResetPenaltySpins > 0) {
                    const penaltySymbols = symbols.filter(s => s !== 'img/wild.png' && s !== 'img/fruit6.png' && s !== 'img/fruit5.png');
                    finalSymbol = penaltySymbols[Math.floor(Math.random() * penaltySymbols.length)];
                    postResetPenaltySpins--;
                } else if (accumulatedWins >= 0.5 * totalBetSpent && totalBetSpent > 0) {
                    const limitedSymbols = symbols.filter(s => s !== 'img/wild.png' && s !== 'img/fruit6.png');
                    finalSymbol = limitedSymbols[Math.floor(Math.random() * limitedSymbols.length)];
                } else if (reachedHighBalance) {
                    const reducedSymbols = symbols.filter(s => s !== 'img/wild.png' && s !== 'img/fruit6.png' && s !== 'img/fruit5.png');
                    finalSymbol = reducedSymbols[Math.floor(Math.random() * reducedSymbols.length)];
                } else {
                    finalSymbol = symbols[Math.floor(Math.random() * symbols.length)];
                }

                slot.innerHTML = `<img src="${finalSymbol}" alt="símbolo">`;
                const finalImg = slot.querySelector("img");

                finalImg.classList.remove('spinning');
                finalImg.classList.add('spin-stop');

                if (finalSymbol === "img/wild.png") {
                    finalImg.classList.add("wild-highlight");
                    setTimeout(() => finalImg.classList.remove("wild-highlight"), 800);
                }
            }

            const delay = isTurbo ? 100 : 200;
            setTimeout(() => spinColumn(colIndex + 1), delay);
        }
    }, isTurbo ? 50 : 30);
}


function drawWildConnections() {
    const canvas = document.getElementById("wild-lines");
    if (!canvas) return; // Caso não tenha canvas
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Captura todos os wilds
    const wildPositions = [];
    for (let i = 1; i <= 9; i++) {
        const slot = document.getElementById(`slot${i}`);
        const img = slot.querySelector("img");
        if (img && img.src.includes("wild.png")) {
            const rect = slot.getBoundingClientRect();
            const containerRect = document.querySelector(".slot-container").getBoundingClientRect();
            const x = rect.left + rect.width / 2 - containerRect.left;
            const y = rect.top + rect.height / 2 - containerRect.top;
            wildPositions.push({ id: i, col: (i - 1) % 3, row: Math.floor((i - 1) / 3), x, y });
        }
    }

    // Desenha linhas entre wilds conectáveis
    ctx.strokeStyle = "#FFD700";
    ctx.lineWidth = 3;
    for (let i = 0; i < wildPositions.length; i++) {
        for (let j = i + 1; j < wildPositions.length; j++) {
            const a = wildPositions[i];
            const b = wildPositions[j];

            const sameColumn = a.col === b.col;
            const adjacentColumn = Math.abs(a.col - b.col) === 1;

            if (sameColumn || adjacentColumn) {
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
            }
        }
    }
}

// Controle do modal de aposta via botões
function openTurboModal() {
    turboModal.style.display = "block";
    overlay.style.display = "block";
}

function closeTurboModal() {
    turboModal.style.display = "none";
    overlay.style.display = "none";
}
function turboSpinLoop() {
    if (turboSpinCount <= 0) {
        isTurbo = false;
        turboBtn.style.outline = "none";
        return;
    }
    spin();
    turboSpinCount--;
    setTimeout(turboSpinLoop, 300); // tempo entre spins turbo (ajuste o delay que quiser)
}
function startTurboSpins() {
    const turboCountInput = document.getElementById('turbo-count');
    const count = parseInt(turboCountInput.value);

    if (isNaN(count) || count < 1) {
        alert('Por favor, digite uma quantidade válida de spins.');
        return;
    }

    isTurbo = true;
    turboSpinCount = count;

    closeTurboModal();

    turboBtn.style.outline = '2px solid cyan';

    spin();
}


function cancelTurbo() {
    closeTurboModal();
}


function openBetModal() {
    betModal.style.display = "block";
    overlay.style.display = "block";
}

function closeBetModal() {
    betModal.style.display = "none";
    overlay.style.display = "none";
}

betBtn.addEventListener('click', () => {
    openBetModal();
});

betOptionsButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const val = parseFloat(btn.dataset.bet);
        if (!isNaN(val) && val > 0) {
            bet = val;
            updateBetDisplay();
            closeBetModal();
        }
    });
});

closeBetModalBtn.addEventListener('click', () => {
    closeBetModal();
});

// Botões spin, turbo e auto

spinBtn.addEventListener("click", spin);

turboBtn.addEventListener("click", () => {
    const turboModal = document.getElementById("turbo-modal");
    turboModal.style.display = "block";
    overlay.style.display = "block";
});

autoBtn.addEventListener("click", () => {
    isAuto = !isAuto;
    autoBtn.style.outline = isAuto ? "2px solid cyan" : "none";
    if (isAuto) {
        turboSpinCount = Infinity;
        spin();
    } else {
        clearTimeout(autoSpinInterval);
    }
});

const audioToggleBtn = document.getElementById("audio-toggle-btn");
const audioMixer = document.getElementById("audio-mixer");

audioToggleBtn.addEventListener("click", () => {
    if (audioMixer.style.display === "none") {
        audioMixer.style.display = "block";
    } else {
        audioMixer.style.display = "none";
    }
});

// Repita aqui o código do mixer que te dei antes:

const bgVolumeSlider = document.getElementById("bg-volume");
const effectsVolumeSlider = document.getElementById("effects-volume");
const bgMuteBtn = document.getElementById("bg-mute-btn");
const effectsMuteBtn = document.getElementById("effects-mute-btn");

let bgMuted = false;
let effectsMuted = false;

// Atualiza volume backgroundSound ao mover slider
bgVolumeSlider.addEventListener("input", () => {
    if (!bgMuted) {
        backgroundSound.volume = bgVolumeSlider.value;
    }
    updateBgMuteButton();
});

// Atualiza volume dos efeitos ao mover slider
effectsVolumeSlider.addEventListener("input", () => {
    if (!effectsMuted) {
        spinSound.volume = effectsVolumeSlider.value;
        winSound.volume = effectsVolumeSlider.value;
    }
    updateEffectsMuteButton();
});

// Botão mute/unmute para áudio de fundo
bgMuteBtn.addEventListener("click", () => {
    bgMuted = !bgMuted;
    if (bgMuted) {
        backgroundSound.volume = 0;
    } else {
        backgroundSound.volume = bgVolumeSlider.value;
    }
    updateBgMuteButton();
});

// Botão mute/unmute para efeitos
effectsMuteBtn.addEventListener("click", () => {
    effectsMuted = !effectsMuted;
    if (effectsMuted) {
        spinSound.volume = 0;
        winSound.volume = 0;
    } else {
        spinSound.volume = effectsVolumeSlider.value;
        winSound.volume = effectsVolumeSlider.value;
    }
    updateEffectsMuteButton();
});

function updateBgMuteButton() {
    bgMuteBtn.textContent = bgMuted ? "🔇" : "🔊";
}

function updateEffectsMuteButton() {
    effectsMuteBtn.textContent = effectsMuted ? "🔇" : "🔊";
}

// Inicializa volumes e estados
backgroundSound.volume = bgVolumeSlider.value;
spinSound.volume = effectsVolumeSlider.value;
winSound.volume = effectsVolumeSlider.value;
updateBgMuteButton();
updateEffectsMuteButton();


// Inicializa displays
updateDisplay();
updateBetDisplay();
