// ═══════════════════════════════════════════════════════════════════
// ЭКЗАМЕН ПО ЭКОНОМИЧЕСКОЙ ТЕОРИИ — ИНТЕРАКТИВНЫЙ ТРЕНАЖЕР
// ═══════════════════════════════════════════════════════════════════

let state = {
    screen: 'home',
    selectedTopics: [],
    selectedFcTopics: [],
    currentQuestion: 0,
    quiz: null,
    answers: [],
    incorrect: [],
    fcIndex: 0,
    fcFlipped: false,
    fcQueue: [],
    fcLearning: new Set(),
    fcMarked: [],
    activeFlashcards: [],
    attempts: []
};

// ═══════════════════════════════════════════════════════════════════
// ЭКРАНЫ
// ═══════════════════════════════════════════════════════════════════

function show(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    state.screen = id;
    window.scrollTo(0, 0);
}

function goHome() { show('home'); }
function goToTheory() { renderTopicsTheory(); show('theory'); }
function goToQuizMode() { show('quizMode'); }
function startClassicQuizSetup() { renderTopicsCheckboxes(); show('quizSetup'); }
function goToFlashcardsSelect() { startFlashcardMode(); }

function startFlashcardMode() {
    renderFcTopicsCheckboxes();
    show('flashcardsSetup');
}

function renderFcTopicsCheckboxes() {
    const container = document.getElementById('fcTopicsChecks');
    container.innerHTML = '';
    topicsData.topics.forEach(t => {
        const item = document.createElement('div');
        item.className = 'tc-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = `fct-${t.id}`;
        cb.checked = state.selectedFcTopics.includes(t.id);
        cb.onchange = (e) => {
            if (e.target.checked) {
                if (!state.selectedFcTopics.includes(t.id)) state.selectedFcTopics.push(t.id);
            } else {
                state.selectedFcTopics = state.selectedFcTopics.filter(id => id !== t.id);
            }
            item.classList.toggle('checked', cb.checked);
        };
        const label = document.createElement('label');
        label.htmlFor = `fct-${t.id}`;
        const count = (flashcardsData[t.id] || []).length;
        label.textContent = `${t.icon} ${t.title} (${count} карт)`;
        item.appendChild(cb);
        item.appendChild(label);
        item.classList.toggle('checked', cb.checked);
        container.appendChild(item);
    });
}

function toggleAllFc() {
    const cbs = document.querySelectorAll('#fcTopicsChecks input[type="checkbox"]');
    const allChecked = Array.from(cbs).every(cb => cb.checked);
    cbs.forEach(cb => {
        cb.checked = !allChecked;
        cb.dispatchEvent(new Event('change'));
    });
}

function launchFlashcards() {
    if (state.selectedFcTopics.length === 0) {
        alert('Выбери хотя бы одну тему!');
        return;
    }
    // Собираем карточки выбранных тем и перемешиваем — полный рандом внутри категории
    let pool = [];
    state.selectedFcTopics.forEach(id => {
        if (flashcardsData[id]) pool = pool.concat(flashcardsData[id]);
    });
    pool = shuffle(pool).map(c => ({ concept: c.concept, definition: c.definition }));

    state.fcQueue = pool;
    state.fcIndex = 0;
    state.fcFlipped = false;
    state.fcLearning = new Set();
    renderFlashcard();
    show('flashcards');
}

// ═══════════════════════════════════════════════════════════════════
// ТЕОРИЯ
// ═══════════════════════════════════════════════════════════════════

function renderTopicsTheory() {
    const grid = document.getElementById('topicsGrid');
    grid.innerHTML = '';
    topicsData.topics.forEach((t, i) => {
        const btn = document.createElement('button');
        btn.className = 'topic-btn';
        btn.innerHTML = `${t.icon} <span>${t.title}</span>`;
        btn.onclick = () => showTheory(t.id);
        grid.appendChild(btn);
    });
}

function showTheory(id) {
    const topic = topicsData.topics.find(t => t.id === id);
    document.querySelectorAll('.topic-btn').forEach((b, i) => {
        b.classList.toggle('active', topicsData.topics[i].id === id);
    });
    
    const box = document.getElementById('theoryContent');
    const body = document.getElementById('theoryBody');
    body.innerHTML = '';
    
    // Заголовок темы
    const topicTitle = document.createElement('div');
    topicTitle.className = 't-topic-title';
    topicTitle.innerHTML = `<span class="t-topic-icon">${topic.icon}</span> ${topic.title}`;
    body.appendChild(topicTitle);
    
    topic.sections.forEach((section, sIdx) => {
        const div = document.createElement('div');
        div.className = 't-section';
        
        let html = `<h3>${section.title}</h3>`;
        
        // Основной текст — поддержка переносов строк
        if (section.content) {
            const paragraphs = section.content.split('\n').filter(p => p.trim());
            paragraphs.forEach(p => {
                html += `<p>${p.trim()}</p>`;
            });
        }
        
        // Определения (если subsection содержит " — " или ": ")
        if (section.definitions && section.definitions.length) {
            html += '<div class="t-definitions">';
            section.definitions.forEach(def => {
                const parts = def.split(' — ');
                if (parts.length >= 2) {
                    html += `<div class="t-def"><strong>${parts[0]}</strong> — ${parts.slice(1).join(' — ')}</div>`;
                } else {
                    html += `<div class="t-def">${def}</div>`;
                }
            });
            html += '</div>';
        }
        
        // Список пунктов
        if (section.subsections && section.subsections.length) {
            const hasDefs = section.subsections.some(s => s.includes(' — '));
            if (hasDefs) {
                html += '<div class="t-definitions">';
                section.subsections.forEach(sub => {
                    const parts = sub.split(' — ');
                    if (parts.length >= 2) {
                        html += `<div class="t-def"><strong>${parts[0]}</strong> — ${parts.slice(1).join(' — ')}</div>`;
                    } else {
                        html += `<div class="t-def">${sub}</div>`;
                    }
                });
                html += '</div>';
            } else {
                html += '<ul class="t-list">';
                section.subsections.forEach(sub => {
                    html += `<li>${sub}</li>`;
                });
                html += '</ul>';
            }
        }
        
        // Формулы
        if (section.formulas && section.formulas.length) {
            html += '<div class="t-formulas">';
            section.formulas.forEach(f => {
                html += `<div class="t-formula">${f}</div>`;
            });
            html += '</div>';
        }
        
        // Графики для определённых тем
        if (id === 7 && sIdx === 0) html += renderGraphElasticity();
        if (id === 7 && sIdx === 2) html += renderGraphSupply();
        if (id === 1 && sIdx === 4) html += renderGraphPPV();
        if (id === 6 && sIdx === 3) html += renderGraphEquilibrium();
        
        div.innerHTML = html;
        body.appendChild(div);
    });
    
    box.classList.remove('hidden');
}

function renderGraphElasticity() {
    return `
    <div class="graph-wrap">
        <svg viewBox="0 0 320 220">
            <line x1="30" y1="180" x2="300" y2="180" stroke="#999" stroke-width="2"/>
            <line x1="30" y1="30" x2="30" y2="180" stroke="#999" stroke-width="2"/>
            <text x="285" y="200" font-size="11">Q</text>
            <text x="12" y="20" font-size="11">P</text>
            <path d="M 40 60 Q 150 150 290 170" stroke="#7c3aed" stroke-width="2.5" fill="none"/>
            <text x="150" y="50" font-size="10" fill="#7c3aed" font-weight="bold">Эластичный |E|>1</text>
            <path d="M 40 100 Q 60 160 90 170" stroke="#ef4444" stroke-width="2.5" fill="none" stroke-dasharray="4,3"/>
            <text x="10" y="130" font-size="9" fill="#ef4444" font-weight="bold">Неэласт. |E|&lt;1</text>
        </svg>
        <div class="graph-caption">Более пологая кривая → спрос более эластичен. Крутая → неэластичен.</div>
    </div>
    `;
}

function renderGraphSupply() {
    return `
    <div class="graph-wrap">
        <svg viewBox="0 0 320 220">
            <line x1="30" y1="180" x2="300" y2="180" stroke="#999" stroke-width="2"/>
            <line x1="30" y1="30" x2="30" y2="180" stroke="#999" stroke-width="2"/>
            <text x="285" y="200" font-size="11">Q</text>
            <text x="12" y="20" font-size="11">P</text>
            <line x1="60" y1="50" x2="60" y2="170" stroke="#ef4444" stroke-width="2.5"/>
            <text x="40" y="110" font-size="9" fill="#ef4444" font-weight="bold">Мгновенный</text>
            <line x1="80" y1="90" x2="200" y2="170" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="4,3"/>
            <text x="120" y="120" font-size="9" fill="#f59e0b" font-weight="bold">Короткий</text>
            <line x1="60" y1="140" x2="280" y2="175" stroke="#10b981" stroke-width="2.5"/>
            <text x="150" y="160" font-size="9" fill="#10b981" font-weight="bold">Длительный</text>
        </svg>
        <div class="graph-caption">В длительном периоде производители лучше адаптируются → более пологая кривая.</div>
    </div>
    `;
}

function renderGraphPPV() {
    return `
    <div class="graph-wrap">
        <svg viewBox="0 0 320 220">
            <line x1="30" y1="180" x2="300" y2="180" stroke="#999" stroke-width="2"/>
            <line x1="30" y1="30" x2="30" y2="180" stroke="#999" stroke-width="2"/>
            <text x="280" y="200" font-size="11">Товар A</text>
            <text x="8" y="22" font-size="11">Товар B</text>
            <path d="M 40 70 Q 120 100 200 150 Q 260 170 290 175" stroke="#7c3aed" stroke-width="2.5" fill="none"/>
            <circle cx="170" cy="130" r="3" fill="#7c3aed"/>
            <text x="175" y="145" font-size="9" fill="#7c3aed" font-weight="bold">Эффективно</text>
            <circle cx="130" cy="150" r="3" fill="#ef4444"/>
            <text x="135" y="165" font-size="9" fill="#ef4444" font-weight="bold">Неэффективно</text>
        </svg>
        <div class="graph-caption">Выпуклая форма показывает возрастающую альтернативную стоимость.</div>
    </div>
    `;
}

function renderGraphEquilibrium() {
    return `
    <div class="graph-wrap">
        <svg viewBox="0 0 320 220">
            <line x1="30" y1="180" x2="300" y2="180" stroke="#999" stroke-width="2"/>
            <line x1="30" y1="30" x2="30" y2="180" stroke="#999" stroke-width="2"/>
            <text x="285" y="200" font-size="11">Q</text>
            <text x="12" y="20" font-size="11">P</text>
            <path d="M 40 60 Q 150 150 290 170" stroke="#ef4444" stroke-width="2.5" fill="none"/>
            <text x="210" y="50" font-size="10" fill="#ef4444">Спрос (D)</text>
            <line x1="40" y1="140" x2="280" y2="60" stroke="#10b981" stroke-width="2.5"/>
            <text x="210" y="100" font-size="10" fill="#10b981">Предложение (S)</text>
            <circle cx="150" cy="115" r="4" fill="#7c3aed"/>
            <text x="160" y="130" font-size="10" fill="#7c3aed" font-weight="bold">Равновесие</text>
        </svg>
        <div class="graph-caption">В точке пересечения D и S: Q_D = Q_S, цена и объём в равновесии.</div>
    </div>
    `;
}

// ═══════════════════════════════════════════════════════════════════
// КЛАССИЧЕСКИЙ КВИЗ
// ═══════════════════════════════════════════════════════════════════

function renderTopicsCheckboxes() {
    const container = document.getElementById('topicsChecks');
    container.innerHTML = '';
    topicsData.topics.forEach(t => {
        const item = document.createElement('div');
        item.className = 'tc-item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.id = `tc-${t.id}`;
        cb.checked = state.selectedTopics.includes(t.id);
        cb.onchange = (e) => {
            if (e.target.checked) {
                if (!state.selectedTopics.includes(t.id)) state.selectedTopics.push(t.id);
            } else {
                state.selectedTopics = state.selectedTopics.filter(id => id !== t.id);
            }
            item.classList.toggle('checked', cb.checked);
        };
        const label = document.createElement('label');
        label.htmlFor = `tc-${t.id}`;
        label.textContent = `${t.icon} ${t.title}`;
        item.appendChild(cb);
        item.appendChild(label);
        item.classList.toggle('checked', cb.checked);
        container.appendChild(item);
    });
}

function toggleAll() {
    const cbs = document.querySelectorAll('#topicsChecks input[type="checkbox"]');
    const allChecked = Array.from(cbs).every(cb => cb.checked);
    cbs.forEach(cb => {
        cb.checked = !allChecked;
        cb.dispatchEvent(new Event('change'));
    });
}

function launchQuiz() {
    if (state.selectedTopics.length === 0) {
        alert('Выбери хотя бы одну тему!');
        return;
    }
    
    const questions = [];
    state.selectedTopics.forEach(id => {
        if (quizQuestions[id]) {
            questions.push(...quizQuestions[id]);
        }
    });
    
    if (questions.length === 0) {
        alert('Для этих тем нет вопросов');
        return;
    }
    
    state.quiz = shuffle(questions);
    state.currentQuestion = 0;
    state.answers = [];
    state.incorrect = [];
    
    renderQuestion();
    show('classicQuiz');
}

function renderQuestion() {
    if (state.currentQuestion >= state.quiz.length) {
        finishQuiz();
        return;
    }
    
    const q = state.quiz[state.currentQuestion];
    
    // Создаём пары (опция, исходный индекс)
    const optionsWithIndex = q.options.map((opt, i) => ({ opt, originalIdx: i }));
    
    // Перемешиваем их
    const shuffledOptions = shuffle(optionsWithIndex);
    
    // Находим новый индекс правильного ответа в перемешанном массиве
    const newCorrectIdx = shuffledOptions.findIndex(item => item.originalIdx === q.correct);
    
    // Сохраняем перемешанные опции и новый индекс правильного ответа
    const shuffledQuestion = {
        ...q,
        shuffledOptions: shuffledOptions,
        newCorrectIdx: newCorrectIdx
    };
    
    const pct = ((state.currentQuestion + 1) / state.quiz.length) * 100;
    document.getElementById('quizFill').style.width = pct + '%';
    document.getElementById('quizCounter').textContent = `${state.currentQuestion + 1} / ${state.quiz.length}`;
    
    const body = document.getElementById('quizBody');
    body.innerHTML = `
        <div class="q-text">${q.question}</div>
        <div class="q-options" id="opts"></div>
        <div id="qExplanation"></div>
    `;
    
    const opts = document.getElementById('opts');
    shuffledOptions.forEach((item, i) => {
        const btn = document.createElement('button');
        btn.className = 'q-opt';
        btn.textContent = item.opt;
        btn.onclick = () => selectAns(i, shuffledQuestion);
        opts.appendChild(btn);
    });
}

let selectedIdx = null;

function selectAns(idx, q) {
    selectedIdx = idx;
    document.querySelectorAll('.q-opt').forEach((o, i) => {
        o.classList.toggle('selected', i === idx);
    });
    
    setTimeout(() => {
        const isCorrect = idx === q.newCorrectIdx;
        state.answers.push({ q, ans: idx, correct: isCorrect });
        if (!isCorrect) {
            // Сохраняем оба индекса: новый (в перемешанном) и оригинальный
            state.incorrect.push({ 
                q, 
                userAns: idx, 
                correctAns: q.newCorrectIdx,
                originalCorrectIdx: q.correct // Оригинальный индекс для отображения текста
            });
        }
        
        document.querySelectorAll('.q-opt').forEach((o, i) => {
            o.disabled = true;
            if (i === q.newCorrectIdx) o.classList.add('correct');
            else if (i === idx && !isCorrect) o.classList.add('wrong');
        });
        
        // Показываем объяснение
        const explanationDiv = document.getElementById('qExplanation');
        if (explanationDiv && q.explanation) {
            explanationDiv.innerHTML = `
                <div class="q-explanation ${isCorrect ? 'correct' : 'wrong'}">
                    <strong>${isCorrect ? '✓ Правильно!' : '✗ Неправильно'}</strong>
                    <p>${q.explanation}</p>
                </div>
            `;
        }
        
        setTimeout(() => {
            state.currentQuestion++;
            selectedIdx = null;
            renderQuestion();
        }, 2500);
    }, 300);
}

function confirmQuit() {
    if (confirm('Завершить квиз без сохранения результатов?')) {
        goToQuizMode();
    }
}

function finishQuiz() {
    const correct = state.answers.filter(a => a.correct).length;
    const total = state.answers.length;
    const pct = Math.round((correct / total) * 100);
    
    state.attempts.push({ correct, total, pct });
    
    document.getElementById('resCorrect').textContent = correct;
    document.getElementById('resTotal').textContent = total;
    document.getElementById('resPct').textContent = pct + '%';
    document.getElementById('resultEmoji').textContent = pct >= 80 ? '🎉' : pct >= 60 ? '👍' : '📚';
    document.getElementById('resCircle').style.setProperty('--pct', (pct / 100 * 360) + 'deg');
    
    const list = document.getElementById('resIncorrectList');
    list.innerHTML = '';
    if (state.incorrect.length) {
        state.incorrect.forEach(e => {
            const div = document.createElement('div');
            div.className = 'res-err-item';
            
            // Получаем текст твоего ответа из перемешанного массива
            const userAnswerText = e.q.shuffledOptions[e.userAns].opt;
            // Получаем текст правильного ответа из оригинального индекса
            const correctAnswerText = e.q.options[e.originalCorrectIdx];
            
            div.innerHTML = `
                <div class="res-err-q">${e.q.question.substring(0, 55)}...</div>
                <div class="res-err-yours"><strong>Твой ответ:</strong> ${userAnswerText}</div>
                <div class="res-err-right"><strong>Правильно:</strong> ${correctAnswerText}</div>
            `;
            list.appendChild(div);
        });
        document.getElementById('btnRetake').style.display = 'inline-flex';
    } else {
        list.innerHTML = '<div style="text-align:center;color:var(--green);font-weight:700;">✓ Все верно!</div>';
        document.getElementById('btnRetake').style.display = 'none';
    }
    
    updateStats();
    show('quizResults');
}

function retakeIncorrect() {
    if (state.incorrect.length === 0) return;
    state.quiz = shuffle(state.incorrect.map(e => e.q));
    state.currentQuestion = 0;
    state.answers = [];
    state.incorrect = [];
    renderQuestion();
    show('classicQuiz');
}

// ═══════════════════════════════════════════════════════════════════
// ФЛЕШКАРТЫ (рандом + режим частой выдачи «непонятных»)
// ═══════════════════════════════════════════════════════════════════

function fcKey(card) {
    return card.concept + '||' + card.definition;
}

function renderFlashcard() {
    if (!state.fcQueue.length) return;
    const c = state.fcQueue[state.fcIndex];
    const key = fcKey(c);
    const inLearning = state.fcLearning.has(key);

    document.getElementById('fcCounter').textContent = `${state.fcIndex + 1} / ${state.fcQueue.length}`;
    document.getElementById('fcFront').textContent = c.concept;
    document.getElementById('fcBack').textContent = c.definition;

    const fc = document.getElementById('fc');
    fc.classList.remove('flipped');
    state.fcFlipped = false;

    // Кнопка «откл.» — только для карточек в режиме частой выдачи
    const disableBtn = document.getElementById('fcDisable');
    disableBtn.style.display = inLearning ? 'inline-flex' : 'none';

    // «Непонятно» скрывается при повторном показе: режим уже включён
    const dontBtn = document.getElementById('fcDontUnderstand');
    dontBtn.style.display = inLearning ? 'none' : 'inline-flex';

    // «Понятно» для таких карточек работает нейтрально — просто листает дальше
    const okBtn = document.getElementById('fcUnderstand');
    okBtn.classList.toggle('neutral', inLearning);
}

function flipCard() {
    state.fcFlipped = !state.fcFlipped;
    document.getElementById('fc').classList.toggle('flipped');
}

function fcNext() {
    if (!state.fcQueue.length) return;
    if (state.fcIndex >= state.fcQueue.length - 1) {
        fcFinish();
        return;
    }
    state.fcIndex++;
    renderFlashcard();
}

function fcPrev() {
    if (!state.fcQueue.length) return;
    state.fcIndex = (state.fcIndex - 1 + state.fcQueue.length) % state.fcQueue.length;
    renderFlashcard();
}

// «Непонятно»: включаем режим частой выдачи и подкидываем карточку снова в ближайшее время
function markDontUnderstand(e) {
    if (e) e.stopPropagation();
    const c = state.fcQueue[state.fcIndex];
    if (!c) return;
    const key = fcKey(c);
    state.fcLearning.add(key);

    // Возвращаем копию карточки через 2–3 позиции вперёд
    const insertAt = Math.min(state.fcIndex + 3, state.fcQueue.length);
    state.fcQueue.splice(insertAt, 0, { concept: c.concept, definition: c.definition });

    fcNext();
}

// «Понятно»: нейтрально — карточка не меняет свой статус, просто листаем
function markUnderstand(e) {
    if (e) e.stopPropagation();
    fcNext();
}

// «Откл.»: выключаем режим частой выдачи и убираем лишние копии карточки из очереди
function disableLearning(e) {
    if (e) e.stopPropagation();
    const c = state.fcQueue[state.fcIndex];
    if (!c) return;
    const key = fcKey(c);
    state.fcLearning.delete(key);

    // Удаляем дубликаты этой карточки, стоящие впереди (кроме текущей)
    for (let i = state.fcQueue.length - 1; i > state.fcIndex; i--) {
        if (fcKey(state.fcQueue[i]) === key) state.fcQueue.splice(i, 1);
    }
    renderFlashcard();
}

// Конец колоды: показываем выбор — повторить только помеченные
function fcFinish() {
    const uniq = new Map();
    state.fcQueue.forEach(c => {
        const k = fcKey(c);
        if (state.fcLearning.has(k) && !uniq.has(k)) uniq.set(k, c);
    });
    state.fcMarked = Array.from(uniq.values());

    document.getElementById('fcDoneStats').textContent = state.fcMarked.length
        ? `Помечено как «непонятно»: ${state.fcMarked.length}. Можно пройти только их.`
        : 'Все карточки отмечены как понятные.';

    const btn = document.getElementById('fcReviewMarked');
    btn.style.display = state.fcMarked.length ? 'inline-flex' : 'none';
    btn.textContent = `↻ Повторить помеченные (${state.fcMarked.length})`;

    show('fcResults');
}

// Проход только по помеченным карточкам
function reviewMarkedFc() {
    if (!state.fcMarked || !state.fcMarked.length) return;
    state.fcQueue = shuffle(state.fcMarked).map(c => ({ concept: c.concept, definition: c.definition }));
    state.fcIndex = 0;
    state.fcFlipped = false;
    renderFlashcard();
    show('flashcards');
}

// Пройти всю колоду заново
function restartAllFc() {
    let pool = [];
    state.selectedFcTopics.forEach(id => {
        if (flashcardsData[id]) pool = pool.concat(flashcardsData[id]);
    });
    state.fcQueue = shuffle(pool).map(c => ({ concept: c.concept, definition: c.definition }));
    state.fcIndex = 0;
    state.fcFlipped = false;
    renderFlashcard();
    show('flashcards');
}

// ═══════════════════════════════════════════════════════════════════
// СТАТИСТИКА
// ═══════════════════════════════════════════════════════════════════

function updateStats() {
    document.getElementById('statQuizzes').textContent = state.attempts.length;
    if (state.attempts.length) {
        const best = Math.max(...state.attempts.map(a => a.pct));
        document.getElementById('statBest').textContent = best + '%';
    }
}

// ═══════════════════════════════════════════════════════════════════
// УТИЛИТЫ
// ═══════════════════════════════════════════════════════════════════

function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

// ═══════════════════════════════════════════════════════════════════
// ИНИЦИАЛИЗАЦИЯ
// ═══════════════════════════════════════════════════════════════════

document.addEventListener('DOMContentLoaded', () => {
    show('home');
    updateStats();
});
