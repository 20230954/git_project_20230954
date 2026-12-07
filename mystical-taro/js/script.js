/* =====================================================================
 *  Mystical Tarot - 메인 로직
 *  (카드 데이터는 tarot-data.js 의 TAROT_DECK 에 78장 전체가 들어 있습니다)
 * ===================================================================== */

/* ==================== 스프레드(카드 배치) 정의 ==================== */
const SPREADS = {
    single: {
        name: '원 카드', count: 1, icon: 'fa-sun',
        desc: '오늘 하루의 핵심 에너지와 조언을 한 장으로 확인합니다.',
        positions: [{ t: '오늘의 메시지', d: '지금 당신에게 가장 필요한 에너지' }]
    },
    yesno: {
        name: '예 / 아니오', count: 1, icon: 'fa-circle-question', suggest: 'decision',
        desc: '궁금한 질문에 대해 예·아니오로 명쾌한 답을 얻습니다.',
        positions: [{ t: '질문에 대한 답', d: '카드의 기운으로 본 예 / 아니오' }]
    },
    three: {
        name: '과거·현재·미래', count: 3, icon: 'fa-hourglass-half',
        desc: '시간의 흐름을 따라 상황이 어디서 와서 어디로 가는지 읽습니다.',
        positions: [
            { t: '과거', d: '지금의 상황을 만든 원인' },
            { t: '현재', d: '지금 놓여 있는 흐름' },
            { t: '미래', d: '이대로 갈 때 다가올 방향' }
        ]
    },
    love: {
        name: '연애 & 관계', count: 3, icon: 'fa-heart', suggest: 'love',
        desc: '나와 상대의 속마음, 그리고 관계의 앞날을 짚어봅니다.',
        positions: [
            { t: '나의 마음', d: '관계 속에서 내가 품은 진심' },
            { t: '상대의 마음', d: '상대가 나에게 느끼는 감정' },
            { t: '관계의 미래', d: '두 사람이 향해 가는 곳' }
        ]
    },
    career: {
        name: '일 & 진로', count: 3, icon: 'fa-briefcase', suggest: 'career',
        desc: '커리어·학업 고민을 [현재 상황 - 행동 지침 - 결과]로 진단합니다.',
        positions: [
            { t: '현재 상황', d: '지금 일·공부가 놓인 상태' },
            { t: '행동 지침', d: '지금 취해야 할 태도와 행동' },
            { t: '최종 결과', d: '지침을 따를 때의 결실' }
        ]
    },
    choice: {
        name: '양자택일', count: 5, icon: 'fa-code-branch', suggest: 'decision',
        desc: '두 선택지 A·B 각각의 과정과 결과를 비교해 봅니다.',
        positions: [
            { t: '현재 상황', d: '선택을 앞둔 지금의 마음과 환경' },
            { t: 'A의 과정', d: 'A를 선택했을 때 겪게 될 흐름' },
            { t: 'A의 결과', d: 'A를 선택했을 때의 결말' },
            { t: 'B의 과정', d: 'B를 선택했을 때 겪게 될 흐름' },
            { t: 'B의 결과', d: 'B를 선택했을 때의 결말' }
        ]
    },
    cross: {
        name: '5카드 크로스', count: 5, icon: 'fa-plus',
        desc: '원인·장애물·미래·결과까지 상황을 입체적으로 살펴봅니다.',
        positions: [
            { t: '현재 상황', d: '문제의 중심' },
            { t: '장애물', d: '앞을 가로막는 것' },
            { t: '과거의 원인', d: '이 상황의 뿌리' },
            { t: '가까운 미래', d: '곧 다가올 흐름' },
            { t: '최종 결과', d: '흐름이 도달할 결말' }
        ]
    },
    celtic: {
        name: '켈틱 크로스', count: 10, icon: 'fa-dharmachakra',
        desc: '가장 깊고 정밀한 10장 전통 배열로 상황 전체를 읽습니다.',
        positions: [
            { t: '현재 상황', d: '질문의 핵심' },
            { t: '장애물 · 도전', d: '현재를 가로지르는 힘' },
            { t: '의식적 목표', d: '머리로 바라는 것' },
            { t: '무의식의 기반', d: '마음 깊은 곳의 뿌리' },
            { t: '지나간 과거', d: '막 지나가고 있는 영향' },
            { t: '다가올 미래', d: '곧 찾아올 흐름' },
            { t: '나의 태도', d: '내가 상황을 대하는 방식' },
            { t: '주변 환경', d: '타인과 환경의 영향' },
            { t: '희망과 두려움', d: '기대와 걱정이 공존하는 지점' },
            { t: '최종 결과', d: '모든 흐름이 향하는 결말' }
        ]
    }
};

/* ==================== 운세 테마 카테고리 ==================== */
const CATEGORIES = {
    general:      { name: '종합 운세',   icon: 'fa-star',            color: 'text-gold-300',
                    question: '지금 나에게 필요한 영혼의 메시지는 무엇일까요?',
                    presets: ['오늘 하루는 어떤 흐름일까요?', '이번 달 나의 운세는?', '지금 내가 놓치고 있는 것은?'] },
    love:         { name: '연애 / 애정', icon: 'fa-heart',           color: 'text-pink-400',
                    question: '우리의 만남과 애정운 흐름은 어떻게 될까요?',
                    presets: ['그 사람의 속마음은?', '우리 관계는 앞으로 어떻게 될까요?', '새로운 인연은 언제 올까요?'] },
    reunion:      { name: '재회 / 짝사랑', icon: 'fa-heart-crack',   color: 'text-rose-400',
                    question: '그 사람과 다시 이어질 수 있을까요?',
                    presets: ['그 사람도 나를 생각할까요?', '먼저 연락해도 될까요?', '짝사랑이 이루어질까요?'] },
    career:       { name: '직장 / 커리어', icon: 'fa-briefcase',     color: 'text-blue-400',
                    question: '나의 일과 커리어는 어떤 방향으로 흘러갈까요?',
                    presets: ['이직해도 괜찮을까요?', '지금 프로젝트는 잘 될까요?', '나에게 맞는 진로는?'] },
    study:        { name: '학업 / 시험', icon: 'fa-graduation-cap',  color: 'text-sky-400',
                    question: '학업과 시험의 결과는 어떻게 될까요?',
                    presets: ['이번 시험 결과는?', '공부 방법을 바꿔야 할까요?', '합격할 수 있을까요?'] },
    wealth:       { name: '금전 / 재물', icon: 'fa-coins',           color: 'text-emerald-400',
                    question: '나의 경제적 상황과 금전운의 향방은 어떨까요?',
                    presets: ['이번 달 금전운은?', '지금 투자해도 될까요?', '돈이 모이려면 어떻게 해야 할까요?'] },
    business:     { name: '사업 / 창업', icon: 'fa-store',           color: 'text-amber-400',
                    question: '나의 사업과 창업의 흐름은 어떨까요?',
                    presets: ['창업을 시작해도 될까요?', '사업이 확장될 수 있을까요?', '동업은 괜찮을까요?'] },
    relationship: { name: '인간관계 / 가족', icon: 'fa-people-group', color: 'text-violet-400',
                    question: '주변 사람들과의 관계는 어떻게 흘러갈까요?',
                    presets: ['친구와의 갈등은 풀릴까요?', '가족과의 관계는 어떨까요?', '직장 동료와 잘 지낼 수 있을까요?'] },
    health:       { name: '건강 / 마음', icon: 'fa-spa',             color: 'text-teal-400',
                    question: '요즘 나의 몸과 마음의 컨디션은 어떨까요?',
                    presets: ['지금 나에게 필요한 휴식은?', '스트레스를 어떻게 풀면 좋을까요?', '생활 리듬을 어떻게 바꿔야 할까요?'] },
    decision:     { name: '선택 / 결정', icon: 'fa-signs-post',      color: 'text-orange-400',
                    question: '지금 고민 중인 선택, 어떻게 하는 것이 좋을까요?',
                    presets: ['이 결정을 내려도 될까요?', '지금이 움직일 타이밍일까요?', '어떤 선택이 나에게 맞을까요?'] }
};

/* ==================== 세부 옵션 ==================== */
const DECK_OPTIONS = {
    full:  { name: '전체 78', filter: () => true },
    major: { name: '메이저 22', filter: c => c.arcana === 'major' },
    minor: { name: '마이너 56', filter: c => c.arcana === 'minor' }
};
const REVERSED_OPTIONS = {
    off: { name: '없음', rate: 0 },
    low: { name: '가끔 25%', rate: 0.25 },
    mid: { name: '자주 50%', rate: 0.5 }
};
const REVEAL_OPTIONS = {
    auto:   { name: '자동 공개' },
    manual: { name: '직접 뒤집기' }
};

/* ==================== 슈트(원소) 정보 ==================== */
const SUIT_INFO = {
    major:     { ko: '메이저 아르카나', element: '운명', icon: 'fa-star',    color: '#e6ca65', theme: '인생의 큰 흐름과 운명적 전환' },
    wands:     { ko: '완드',   element: '불',   icon: 'fa-fire',    color: '#fb923c', theme: '열정·행동·창의력' },
    cups:      { ko: '컵',     element: '물',   icon: 'fa-droplet', color: '#38bdf8', theme: '감정·사랑·관계' },
    swords:    { ko: '소드',   element: '공기', icon: 'fa-wind',    color: '#a5b4fc', theme: '생각·소통·갈등' },
    pentacles: { ko: '펜타클', element: '흙',   icon: 'fa-coins',   color: '#34d399', theme: '현실·재물·안정' }
};

/* ==================== 앱 상태 ==================== */
let appState = {
    spreadType: 'single',
    category: 'general',
    deckType: 'full',
    reversedMode: 'low',
    revealMode: 'auto',
    question: '',
    choiceA: '',
    choiceB: '',
    deckOrder: [],       // 섞인 덱: [{ card, isReversed }]
    selectedCards: [],   // 뽑은 카드: [{ deckIdx, card, isReversed, position }]
    revealed: [],        // 결과 화면에서 공개된 카드 여부
    isShuffling: false,
    audioEnabled: false
};
let pendingTimers = [];

function clearTimers() {
    pendingTimers.forEach(t => clearTimeout(t));
    pendingTimers = [];
}
function later(fn, ms) {
    const t = setTimeout(fn, ms);
    pendingTimers.push(t);
    return t;
}

/* ==================== 유틸 ==================== */
function escapeHTML(str) {
    return String(str ?? '').replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t]));
}

// 한글 받침에 따라 조사 선택 (예: josa('사랑', '이', '가') → '이')
function josa(word, withFinal, withoutFinal) {
    const ch = String(word).trim().slice(-1);
    // 숫자로 끝나면 읽는 소리 기준 (일·삼·육·칠·팔·영 → 받침 있음)
    if (/[0-9]/.test(ch)) return '013678'.includes(ch) ? withFinal : withoutFinal;
    const code = ch.charCodeAt(0);
    if (code < 0xAC00 || code > 0xD7A3) return withoutFinal;
    return (code - 0xAC00) % 28 ? withFinal : withoutFinal;
}

function shortName(card) {
    return card.nameKo.replace(/\s*\(.*\)$/, '').replace(/^[0IVXL]+\.\s*/, '');
}

function secureRandom() {
    if (window.crypto && window.crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        window.crypto.getRandomValues(arr);
        return arr[0] / 4294967296;
    }
    return Math.random();
}

function shuffleArray(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(secureRandom() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 2200);
}

// 슈트 배지 색상 (html2canvas가 color-mix()를 지원하지 않아 rgba로 직접 계산)
function suitBadgeStyle(hex) {
    const n = parseInt(hex.slice(1), 16);
    const rgb = `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
    return `color:${hex};border-color:rgba(${rgb},0.4);background:rgba(${rgb},0.1)`;
}

function cardTone(card, isReversed) {
    return isReversed ? card.tone[1] : card.tone[0];
}

/* ==================== 카드 이미지 / 앞면 렌더링 ==================== */
// 위키미디어 썸네일 주소 (원본은 1MB 이상이라 썸네일을 우선 사용)
function thumbUrl(url, size) {
    const file = url.split('/').pop();
    return url.replace('/wikipedia/commons/', '/wikipedia/commons/thumb/') + `/${size}px-${file}`;
}

// 썸네일 로딩 실패(일시적 접속 제한 등) → 잠시 후 한 번 더 시도 → 그래도 실패하면 숨기고 뒤의 대체 그림을 보여줌
function onCardImgError(img) {
    if (!img.dataset.retried) {
        img.dataset.retried = '1';
        const src = img.src;
        setTimeout(() => { img.src = src; }, 1500);
    } else {
        img.style.display = 'none';
    }
}

function cardImgTag(card, size, cls = '') {
    return `<img src="${thumbUrl(card.imgUrl, size)}" alt="${escapeHTML(card.nameKo)}"
                 class="card-img ${cls}" crossorigin="anonymous" loading="lazy" decoding="async" onerror="onCardImgError(this)">`;
}

function cardFallbackHTML(card) {
    const s = SUIT_INFO[card.suit];
    return `
        <div class="card-fallback" style="--suit-color:${s.color}">
            <span class="text-[10px] font-cinzel opacity-70">${card.arcana === 'major' ? card.number : s.ko}</span>
            <i class="fa-solid ${s.icon} text-3xl"></i>
            <span class="text-[11px] font-batang font-bold text-center leading-tight px-1">${escapeHTML(shortName(card))}</span>
        </div>`;
}

// 카드 앞면 (그림 + 이름 띠). 역방향이면 그림만 180도 회전시킵니다.
function cardFaceHTML(card, isReversed, size = 500, showName = true) {
    return `
        <div class="card-art ${isReversed ? 'is-reversed' : ''}">
            ${cardFallbackHTML(card)}
            ${cardImgTag(card, size)}
        </div>
        ${showName ? `<div class="card-name-bar"><span>${escapeHTML(shortName(card))}</span></div>` : ''}`;
}

function cardBackHTML(small = false) {
    return `
        <div class="card-back-design ${small ? 'is-small' : ''}">
            <div class="card-back-inner">
                ${small ? '' : '<span class="font-cinzel text-[9px] tracking-widest">MYSTICAL</span>'}
                <i class="fa-solid fa-moon"></i>
                ${small ? '' : '<span class="font-cinzel text-[9px] tracking-widest">TAROT</span>'}
            </div>
        </div>`;
}

/* ==================== 사운드 ==================== */
let sharedAudioCtx = null;
function getAudioCtx() {
    try {
        if (!sharedAudioCtx) sharedAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (sharedAudioCtx.state === 'suspended') sharedAudioCtx.resume();
        return sharedAudioCtx;
    } catch (e) { return null; }
}

function toggleAudio() {
    appState.audioEnabled = !appState.audioEnabled;
    const icon = document.getElementById('audio-icon');
    const label = document.getElementById('audio-label');
    const bgm = document.getElementById('bgm-audio');

    if (appState.audioEnabled) {
        icon.className = "fa-solid fa-volume-high text-gold-400 animate-pulse";
        label.innerText = "배경음악 ON";
        if (bgm) {
            bgm.volume = 0.6;
            bgm.play().catch(err => console.log("오디오 재생 오류:", err));
        }
        playMagicChimeSFX();
    } else {
        icon.className = "fa-solid fa-volume-xmark text-slate-400";
        label.innerText = "배경음악 OFF";
        if (bgm) bgm.pause();
    }
}

function playCardFlipSFX() {
    if (!appState.audioEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.15);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + 0.15);
}

function playMagicChimeSFX() {
    if (!appState.audioEnabled) return;
    const ctx = getAudioCtx();
    if (!ctx) return;
    [523.25, 659.25, 783.99, 1046.50].forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + i * 0.08;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.04, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
        osc.connect(gain); gain.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.6);
    });
}

/* ==================== 초기화 ==================== */
window.addEventListener('DOMContentLoaded', () => {
    initStars();
    loadSettings();
    renderSetup();
    initSidePreviews();
    initLibraryTabs();
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLibrary(); });
    if (location.hash === '#library') openLibrary();
});

function initStars() {
    const starsContainer = document.getElementById('stars');
    if (!starsContainer) return;
    starsContainer.innerHTML = '';
    for (let i = 0; i < 80; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        const size = Math.random() * 2.5 + 1;
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${Math.random() * 100}%`;
        star.style.top = `${Math.random() * 100}%`;
        star.style.setProperty('--duration', `${Math.random() * 3 + 2}s`);
        star.style.setProperty('--delay', `${Math.random() * 3}s`);
        starsContainer.appendChild(star);
    }
}

// 마지막으로 고른 옵션을 기억합니다
function loadSettings() {
    try {
        const s = JSON.parse(localStorage.getItem('tarot_settings'));
        if (!s) return;
        if (SPREADS[s.spreadType]) appState.spreadType = s.spreadType;
        if (CATEGORIES[s.category]) appState.category = s.category;
        if (DECK_OPTIONS[s.deckType]) appState.deckType = s.deckType;
        if (REVERSED_OPTIONS[s.reversedMode]) appState.reversedMode = s.reversedMode;
        if (REVEAL_OPTIONS[s.revealMode]) appState.revealMode = s.revealMode;
    } catch (e) {}
}
function saveSettings() {
    try {
        const { spreadType, category, deckType, reversedMode, revealMode } = appState;
        localStorage.setItem('tarot_settings', JSON.stringify({ spreadType, category, deckType, reversedMode, revealMode }));
    } catch (e) {}
}

/* ==================== 좌우 미리보기 카드 ==================== */
const PREVIEW_DEFAULT = '<div class="w-full h-full border border-gold-500/10 rounded flex items-center justify-center"><span class="text-[10px] font-cinzel text-gold-500/30 tracking-widest">TAROT</span></div>';

function initSidePreviews() {
    setupPreviewCard('left-preview-card', 'left-card-content');
    setupPreviewCard('right-preview-card', 'right-card-content');
}

function setupPreviewCard(containerId, contentId) {
    const container = document.getElementById(containerId);
    const content = document.getElementById(contentId);
    if (!container || !content) return;
    content.innerHTML = PREVIEW_DEFAULT;

    container.addEventListener('mouseenter', () => {
        const card = TAROT_DECK[Math.floor(Math.random() * TAROT_DECK.length)];
        content.innerHTML = `<div class="relative w-full h-full rounded-lg overflow-hidden">${cardFaceHTML(card, false, 250)}</div>`;
    });
    container.addEventListener('mouseleave', () => { content.innerHTML = PREVIEW_DEFAULT; });
    container.addEventListener('click', () => openLibrary());
}

/* ==================== STEP 1 : 설정 화면 ==================== */
function renderSetup() {
    renderSpreadOptions();
    renderSpreadPreview();
    renderCategoryOptions();
    renderQuestionPresets();
    renderSegmented('opt-deck', DECK_OPTIONS, 'deckType');
    renderSegmented('opt-reversed', REVERSED_OPTIONS, 'reversedMode');
    renderSegmented('opt-reveal', REVEAL_OPTIONS, 'revealMode');
    toggleChoiceInputs();
    updateSummary();
}

function renderSpreadOptions() {
    const box = document.getElementById('spread-options');
    if (!box) return;
    box.innerHTML = Object.entries(SPREADS).map(([key, s]) => `
        <button type="button" onclick="selectSpread('${key}')" class="option-card ${appState.spreadType === key ? 'is-active' : ''}">
            <div class="flex items-center justify-between mb-1.5">
                <i class="fa-solid ${s.icon} text-gold-400 text-sm"></i>
                <span class="count-badge">${s.count}장</span>
            </div>
            <span class="block font-bold font-batang text-sm text-slate-100">${s.name}</span>
            <span class="block text-[10.5px] text-slate-400 leading-snug mt-1">${s.desc}</span>
        </button>`).join('');
}

function renderSpreadPreview() {
    const box = document.getElementById('spread-preview');
    if (!box) return;
    const s = SPREADS[appState.spreadType];
    box.innerHTML = `
        <p class="text-[11px] text-gold-300 font-batang mb-2"><i class="fa-solid fa-diagram-project mr-1"></i> 배치 미리보기 · ${s.name} (${s.count}장)</p>
        <div class="flex flex-wrap gap-1.5">
            ${getPositions().map((p, i) => `
                <span class="pos-chip" title="${escapeHTML(p.d)}"><b>${i + 1}</b> ${escapeHTML(p.t)}</span>`).join('')}
        </div>`;
}

function selectSpread(type) {
    appState.spreadType = type;
    const suggest = SPREADS[type].suggest;
    if (suggest) appState.category = suggest;
    renderSpreadOptions();
    renderSpreadPreview();
    renderCategoryOptions();
    renderQuestionPresets();
    toggleChoiceInputs();
    updateSummary();
}

function renderCategoryOptions() {
    const box = document.getElementById('category-options');
    if (!box) return;
    box.innerHTML = Object.entries(CATEGORIES).map(([key, c]) => `
        <button type="button" onclick="selectCategory('${key}')" class="cat-btn ${appState.category === key ? 'is-active' : ''}">
            <i class="fa-solid ${c.icon} ${c.color} text-base"></i>
            <span>${c.name}</span>
        </button>`).join('');
}

function selectCategory(cat) {
    appState.category = cat;
    renderCategoryOptions();
    renderQuestionPresets();
    updateSummary();
}

function renderQuestionPresets() {
    const box = document.getElementById('question-presets');
    const input = document.getElementById('question-input');
    if (!box) return;
    const c = CATEGORIES[appState.category];
    if (input) input.placeholder = `비워두면 기본 질문: "${c.question}"`;
    box.innerHTML = `<span class="text-[10.5px] text-slate-500 mr-1 self-center">추천 질문</span>` +
        c.presets.map(q => `<button type="button" class="preset-chip" onclick="fillQuestion(this)">${escapeHTML(q)}</button>`).join('');
}

function fillQuestion(btn) {
    const input = document.getElementById('question-input');
    if (input) { input.value = btn.textContent; input.focus(); }
}

function toggleChoiceInputs() {
    const box = document.getElementById('choice-inputs');
    if (box) box.classList.toggle('hidden', appState.spreadType !== 'choice');
}

function renderSegmented(containerId, options, stateKey) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.innerHTML = Object.entries(options).map(([key, o]) => `
        <button type="button" class="seg-btn ${appState[stateKey] === key ? 'is-active' : ''}"
                onclick="setOption('${stateKey}', '${key}', '${containerId}')">${o.name}</button>`).join('');
}

function setOption(stateKey, value, containerId) {
    appState[stateKey] = value;
    const map = { deckType: DECK_OPTIONS, reversedMode: REVERSED_OPTIONS, revealMode: REVEAL_OPTIONS };
    renderSegmented(containerId, map[stateKey], stateKey);
    updateSummary();
}

function updateSummary() {
    const box = document.getElementById('setup-summary');
    if (!box) return;
    const s = SPREADS[appState.spreadType];
    box.innerHTML = `
        <i class="fa-solid fa-clipboard-check text-gold-400 mr-1"></i>
        <b class="text-gold-200">${s.name}</b> ${s.count}장 · ${CATEGORIES[appState.category].name} ·
        ${DECK_OPTIONS[appState.deckType].name}장 덱 · 역방향 ${REVERSED_OPTIONS[appState.reversedMode].name} · ${REVEAL_OPTIONS[appState.revealMode].name}`;
}

// 양자택일이면 A/B 이름을 자리 이름에 반영
function getPositions() {
    const s = SPREADS[appState.spreadType];
    if (appState.spreadType !== 'choice') return s.positions;
    const a = appState.choiceA || 'A';
    const b = appState.choiceB || 'B';
    return s.positions.map(p => ({
        t: p.t.replace('A의', `A(${a})의`).replace('B의', `B(${b})의`),
        d: p.d
    }));
}

function readSetupInputs() {
    const q = (document.getElementById('question-input')?.value || '').trim();
    appState.question = q || CATEGORIES[appState.category].question;
    appState.choiceA = (document.getElementById('choice-a')?.value || '').trim();
    appState.choiceB = (document.getElementById('choice-b')?.value || '').trim();
}

/* ==================== STEP 2 : 카드 섞기 & 뽑기 ==================== */
function startShufflePhase() {
    clearTimers();
    readSetupInputs();
    saveSettings();

    const pool = TAROT_DECK.filter(DECK_OPTIONS[appState.deckType].filter);
    const rate = REVERSED_OPTIONS[appState.reversedMode].rate;
    appState.deckOrder = shuffleArray(pool).map(card => ({ card, isReversed: secureRandom() < rate }));
    appState.selectedCards = [];
    appState.revealed = [];

    document.getElementById('step-setup').classList.add('hidden');
    document.getElementById('step-result').classList.add('hidden');
    document.getElementById('step-draw').classList.remove('hidden');
    document.getElementById('go-result-btn').classList.add('hidden');
    document.getElementById('go-result-btn').classList.remove('flex');

    const s = SPREADS[appState.spreadType];
    document.getElementById('draw-sub-text').innerHTML =
        `펼쳐진 <b class="text-gold-300">${pool.length}장</b>의 카드 중 끌리는 카드를 <b class="text-gold-300">${s.count}장</b> 순서대로 골라주세요.`;

    renderSlotIndicators();
    renderFanDeck();
    updateDrawUI();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    appState.isShuffling = true;
    const status = document.getElementById('shuffle-status');
    status.innerHTML = `<i class="fa-solid fa-arrows-spin animate-spin text-gold-400 mr-2"></i>${pool.length}장의 타로 카드를 신비롭게 섞고 있습니다...`;

    later(() => {
        appState.isShuffling = false;
        status.innerHTML = `✨ 카드가 모두 펼쳐졌습니다. 숨을 고르고 마음이 이끄는 카드를 골라보세요.`;
        playMagicChimeSFX();
    }, 900);
}

function reshuffleDeck() {
    if (appState.isShuffling) return;
    startShufflePhase();
    showToast('카드를 다시 섞었습니다.');
}

function renderFanDeck() {
    const container = document.getElementById('fan-deck-container');
    if (!container) return;
    const n = appState.deckOrder.length;
    container.dataset.size = n > 30 ? 'large' : 'small';
    container.innerHTML = appState.deckOrder.map((_, i) => `
        <button type="button" id="fan-card-${i}" class="deck-card" style="animation-delay:${Math.min(i * 12, 700)}ms"
                onclick="pickCardFromGrid(${i})" aria-label="${i + 1}번째 카드">
            ${cardBackHTML(true)}
            <span class="pick-badge"></span>
        </button>`).join('');
}

function renderSlotIndicators() {
    const container = document.getElementById('selected-slots-bar');
    if (!container) return;
    container.innerHTML = getPositions().map((p, i) => `
        <div id="slot-indicator-${i}" class="slot">
            <div class="slot-card"><span class="slot-num">${i + 1}</span></div>
            <span class="slot-title">${escapeHTML(p.t)}</span>
        </div>`).join('');
}

function updateDrawUI() {
    const positions = getPositions();
    const count = appState.selectedCards.length;
    const total = positions.length;

    positions.forEach((_, i) => {
        const slot = document.getElementById(`slot-indicator-${i}`);
        if (!slot) return;
        slot.classList.toggle('is-filled', i < count);
        slot.classList.toggle('is-current', i === count);
        const inner = slot.querySelector('.slot-card');
        inner.innerHTML = i < count
            ? `${cardBackHTML(true)}<span class="slot-check"><i class="fa-solid fa-check"></i></span>`
            : `<span class="slot-num">${i + 1}</span>`;
    });

    const box = document.getElementById('current-position-box');
    if (count < total) {
        box.innerHTML = `
            <div class="text-[11px] text-slate-400 mb-1">진행 ${count} / ${total}</div>
            <div class="progress-track mb-2"><div class="progress-fill" style="width:${(count / total) * 100}%"></div></div>
            <div class="font-batang text-gold-200 text-sm sm:text-base">
                <span class="text-gold-400">${count + 1}번째 자리</span> · <b>${escapeHTML(positions[count].t)}</b>
            </div>
            <div class="text-[11px] text-slate-400 mt-0.5">${escapeHTML(positions[count].d)}${josa(positions[count].d, '을', '를')} 떠올리며 카드를 고르세요</div>`;
    } else {
        box.innerHTML = `
            <div class="text-[11px] text-slate-400 mb-1">진행 ${total} / ${total}</div>
            <div class="progress-track mb-2"><div class="progress-fill" style="width:100%"></div></div>
            <div class="font-batang text-gold-200 text-sm sm:text-base"><i class="fa-solid fa-circle-check text-gold-400"></i> 모든 카드를 골랐습니다!</div>`;
    }

    document.getElementById('undo-btn').disabled = count === 0;
    document.getElementById('fan-deck-container').classList.toggle('is-complete', count >= total);
}

function pickCardFromGrid(deckIdx) {
    if (appState.isShuffling) return;
    const total = SPREADS[appState.spreadType].count;
    if (appState.selectedCards.length >= total) return;
    if (appState.selectedCards.some(s => s.deckIdx === deckIdx)) return;

    playCardFlipSFX();
    const { card, isReversed } = appState.deckOrder[deckIdx];
    const slotIdx = appState.selectedCards.length;
    appState.selectedCards.push({ deckIdx, card, isReversed, position: getPositions()[slotIdx] });

    const el = document.getElementById(`fan-card-${deckIdx}`);
    el.classList.add('is-picked');
    el.querySelector('.pick-badge').textContent = slotIdx + 1;

    updateDrawUI();

    if (appState.selectedCards.length === total) {
        playMagicChimeSFX();
        document.getElementById('shuffle-status').innerHTML = '✨ 운명의 카드가 모두 정해졌습니다. 결과를 확인해 보세요!';
        const btn = document.getElementById('go-result-btn');
        btn.classList.remove('hidden');
        btn.classList.add('flex');
        later(() => btn.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    }
}

function undoLastPick() {
    const last = appState.selectedCards.pop();
    if (!last) return;
    const el = document.getElementById(`fan-card-${last.deckIdx}`);
    if (el) {
        el.classList.remove('is-picked');
        el.querySelector('.pick-badge').textContent = '';
    }
    const btn = document.getElementById('go-result-btn');
    btn.classList.add('hidden');
    btn.classList.remove('flex');
    document.getElementById('shuffle-status').innerHTML = '한 장을 덱으로 되돌렸습니다. 다시 골라주세요.';
    updateDrawUI();
}

/* ==================== STEP 3 : 결과 ==================== */
function showDetailedResult() {
    clearTimers();
    const total = SPREADS[appState.spreadType].count;
    if (appState.selectedCards.length !== total) return;

    document.getElementById('step-draw').classList.add('hidden');
    document.getElementById('step-result').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const s = SPREADS[appState.spreadType];
    document.getElementById('result-category-badge').innerText = CATEGORIES[appState.category].name;
    document.getElementById('result-spread-badge').innerText = `${s.name} ${s.count}장`;
    document.getElementById('result-deck-badge').innerText = `${DECK_OPTIONS[appState.deckType].name}장 덱`;
    document.getElementById('result-question-display').innerText = `"${appState.question}"`;

    const choiceEl = document.getElementById('result-choice-display');
    if (appState.spreadType === 'choice') {
        choiceEl.classList.remove('hidden');
        choiceEl.innerHTML = `<b>A</b> ${escapeHTML(appState.choiceA || '선택지 A')} &nbsp;vs&nbsp; <b>B</b> ${escapeHTML(appState.choiceB || '선택지 B')}`;
    } else {
        choiceEl.classList.add('hidden');
    }
    document.getElementById('health-note').classList.toggle('hidden', appState.category !== 'health');

    appState.revealed = appState.selectedCards.map(() => false);

    const grid = document.getElementById('result-cards-grid');
    const colClass = { 1: 'grid-cols-1', 3: 'grid-cols-1 sm:grid-cols-3', 5: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5', 10: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5' };
    grid.className = `w-full grid gap-5 mb-10 justify-items-center ${colClass[total] || 'grid-cols-2 sm:grid-cols-3'}`;
    grid.innerHTML = appState.selectedCards.map((item, idx) => resultTileHTML(item, idx)).join('');

    refreshResultTexts();

    if (appState.revealMode === 'auto') {
        appState.selectedCards.forEach((_, idx) => later(() => flipCard(idx, true), 400 + idx * 380));
    } else {
        showToast('카드를 한 장씩 클릭해서 뒤집어 보세요!');
    }
}

function resultTileHTML(item, idx) {
    return `
        <div class="result-tile w-full max-w-[220px]" id="tile-${idx}">
            <div class="text-center mb-2">
                <span class="pos-label"><span class="pos-num">${idx + 1}</span>${escapeHTML(item.position.t)}</span>
                <p class="text-[10px] text-slate-500 mt-1">${escapeHTML(item.position.d)}</p>
            </div>
            <div class="card-container mb-3 cursor-pointer" id="card-${idx}" role="button" tabindex="0"
                 onclick="toggleCardFlip(${idx})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleCardFlip(${idx});}"
                 aria-label="${idx + 1}번 카드 뒤집기">
                <div class="card-inner">
                    <div class="card-front bg-mystic-950 border-2 border-gold-400 shadow-2xl">
                        ${cardFaceHTML(item.card, item.isReversed, 500)}
                    </div>
                    <div class="card-back border-2 border-gold-500/60">${cardBackHTML(false)}</div>
                </div>
            </div>
            <div id="tile-meta-${idx}" class="tile-meta"></div>
            <div class="flex gap-1.5 justify-center mt-2" data-html2canvas-ignore>
                <button class="mini-btn" onclick="toggleCardFlip(${idx})" title="카드 앞/뒤 뒤집기"><i class="fa-solid fa-repeat"></i> 뒤집기</button>
                <button class="mini-btn" onclick="toggleOrientation(${idx})" title="정방향/역방향 바꾸기"><i class="fa-solid fa-arrows-up-down"></i> 정/역 바꾸기</button>
            </div>
        </div>`;
}

function renderTileMeta(idx) {
    const box = document.getElementById(`tile-meta-${idx}`);
    if (!box) return;
    const item = appState.selectedCards[idx];
    if (!appState.revealed[idx]) {
        box.innerHTML = `<p class="text-[11px] text-slate-500 text-center"><i class="fa-solid fa-hand-pointer"></i> 클릭해서 카드를 뒤집어 보세요</p>`;
        return;
    }
    const c = item.card;
    const s = SUIT_INFO[c.suit];
    box.innerHTML = `
        <p class="text-center font-batang text-gold-200 text-xs font-bold mb-1.5">${escapeHTML(c.nameKo)}</p>
        <div class="flex flex-wrap gap-1 justify-center mb-1.5">
            <span class="orient-badge ${item.isReversed ? 'is-rev' : 'is-up'}">${item.isReversed ? '역방향 (Reversed)' : '정방향 (Upright)'}</span>
            <span class="suit-badge" style="${suitBadgeStyle(s.color)}"><i class="fa-solid ${s.icon}"></i> ${c.arcana === 'major' ? '메이저' : s.ko + '·' + s.element}</span>
        </div>
        <div class="flex flex-wrap gap-1 justify-center">
            ${(item.isReversed ? c.keywordsRev : c.keywordsUp).map(kw => `<span class="kw-chip">#${escapeHTML(kw)}</span>`).join('')}
        </div>`;
}

// 카드 앞/뒤 뒤집기 (토글)
function toggleCardFlip(idx) {
    const el = document.getElementById(`card-${idx}`);
    if (!el) return;
    flipCard(idx, !el.classList.contains('flipped'));
}

function flipCard(idx, faceUp) {
    const el = document.getElementById(`card-${idx}`);
    if (!el) return;
    if (el.classList.contains('flipped') === faceUp) return;
    el.classList.toggle('flipped', faceUp);
    playCardFlipSFX();
    if (faceUp && !appState.revealed[idx]) {
        appState.revealed[idx] = true;
        refreshResultTexts();
    }
}

// 정방향 ↔ 역방향 바꾸기 (그림이 180도 회전하고 해석도 바뀝니다)
function toggleOrientation(idx) {
    const item = appState.selectedCards[idx];
    if (!item) return;
    if (!appState.revealed[idx]) {
        flipCard(idx, true);
    } else {
        flipCard(idx, true);
        item.isReversed = !item.isReversed;
        const art = document.querySelector(`#card-${idx} .card-art`);
        if (art) art.classList.toggle('is-reversed', item.isReversed);
        playCardFlipSFX();
        refreshResultTexts();
        showToast(`${shortName(item.card)} → ${item.isReversed ? '역방향' : '정방향'}으로 바꿨습니다.`);
    }
}

function revealAll() {
    clearTimers();
    appState.selectedCards.forEach((_, idx) => later(() => flipCard(idx, true), idx * 180));
}

function hideAll() {
    clearTimers();
    appState.selectedCards.forEach((_, idx) => {
        const el = document.getElementById(`card-${idx}`);
        if (el) el.classList.remove('flipped');
    });
}

function refreshResultTexts() {
    appState.selectedCards.forEach((_, idx) => renderTileMeta(idx));
    const revealedCount = appState.revealed.filter(Boolean).length;
    const total = appState.selectedCards.length;
    document.getElementById('reveal-progress').textContent = `공개 ${revealedCount} / ${total}`;
    buildDetailedReportText();
    renderEnergyPanel();
    renderYesNo();
}

/* ==================== 해석 생성 ==================== */
function getThemeReading(card, isReversed, cat) {
    const r = isReversed ? card.reversed : card.upright;
    const kws = isReversed ? card.keywordsRev : card.keywordsUp;
    const k0 = kws[0], k1 = kws[1] || kws[0];
    const tone = cardTone(card, isReversed);

    switch (cat) {
        case 'love': return r.love;
        case 'career': return r.career;
        case 'wealth': return r.wealth;
        case 'reunion':
            return `재회·짝사랑의 흐름에서는 '${k0}'의 기운이 마음을 이끕니다. ${r.love} ` +
                (tone >= 1 ? '닫혀 있던 문이 조금씩 열리는 흐름이니 진심을 담아 다가가 보세요.'
                    : tone <= -1 ? '서두르기보다 내 마음을 먼저 정리하고 때를 기다리는 편이 좋습니다.'
                    : '상대의 반응을 차분히 살피며 한 걸음씩 다가가세요.');
        case 'study':
            return `학업과 시험 운에서는 '${k0}'${josa(k0, '이', '가')} 열쇠가 됩니다. ${r.career} ` +
                (tone >= 1 ? '노력한 만큼 결과가 따라오는 흐름입니다.' : tone <= -1 ? '집중력이 흐트러지기 쉬우니 계획을 작게 나눠 꾸준히 실천하세요.' : '기본기를 다지는 복습이 점수를 지켜줍니다.');
        case 'business':
            return `${r.career} 자금 흐름을 보면, ${r.wealth}`;
        case 'relationship':
            return `주변 사람·가족과의 관계에서는 '${k0}'${josa(k0, '과', '와')} '${k1}'의 기운이 두드러집니다. ${r.general}`;
        case 'health':
            return `몸과 마음의 컨디션에서는 '${k0}'의 에너지가 느껴집니다. ` +
                (tone >= 1 ? '활력이 비교적 좋은 흐름이니 지금의 생활 리듬을 잘 유지하세요.'
                    : tone <= -1 ? '무리하거나 마음이 지치기 쉬운 흐름이니 휴식과 회복을 우선해 주세요.'
                    : '큰 기복은 없지만 수면과 식사 리듬을 꾸준히 챙기는 것이 좋습니다.') + ` ${r.advice}`;
        case 'decision':
            return `선택의 갈림길에서 이 카드는 '${k0}'${josa(k0, '을', '를')} 가리킵니다. ${r.general} 👉 ${r.advice}`;
        default:
            return r.general;
    }
}

function buildDetailedReportText() {
    const container = document.getElementById('detailed-interpretations');
    if (!container) return;

    container.innerHTML = appState.selectedCards.map((item, idx) => {
        if (!appState.revealed[idx]) {
            return `
                <div class="border-l-2 border-mystic-500 pl-4 py-1.5 opacity-60">
                    <span class="font-batang text-slate-300 font-bold text-base">${idx + 1}. ${escapeHTML(item.position.t)}</span>
                    <p class="text-xs text-slate-500 mt-1"><i class="fa-solid fa-lock"></i> 카드를 뒤집으면 해석이 나타납니다.</p>
                </div>`;
        }
        const c = item.card;
        const reading = item.isReversed ? c.reversed : c.upright;
        return `
            <div class="border-l-2 border-gold-500/70 pl-4 py-1.5 space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                    <span class="font-batang text-gold-300 font-bold text-base sm:text-lg">${idx + 1}. ${escapeHTML(item.position.t)} : ${escapeHTML(c.nameKo)}</span>
                    <span class="text-xs px-2 py-0.5 rounded ${item.isReversed ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}">${item.isReversed ? '역방향' : '정방향'}</span>
                </div>
                <p class="text-[11px] text-slate-500">자리의 의미: ${escapeHTML(item.position.d)}</p>
                <p class="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
                    <strong class="text-gold-200 font-medium">[기본 해석]</strong> ${reading.general}
                </p>
                ${appState.category === 'general' ? '' : `
                <p class="text-xs sm:text-sm text-slate-300 leading-relaxed font-light bg-mystic-900/50 p-3 rounded-lg border border-mystic-700/50">
                    <strong class="text-gold-400 font-medium">[${CATEGORIES[appState.category].name} 리딩]</strong> ${getThemeReading(c, item.isReversed, appState.category)}
                </p>`}
                <p class="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
                    <strong class="text-purple-300 font-medium">[조언]</strong> ${reading.advice}
                </p>
            </div>`;
    }).join('');

    const adviceBox = document.getElementById('overall-advice-text');
    if (adviceBox) adviceBox.innerText = buildSynthesisText();
}

function allRevealed() {
    return appState.revealed.length > 0 && appState.revealed.every(Boolean);
}

function getEnergy() {
    const items = appState.selectedCards;
    const tones = items.map(i => cardTone(i.card, i.isReversed));
    const avg = tones.reduce((a, b) => a + b, 0) / Math.max(1, tones.length);
    const score = Math.round(((avg + 2) / 4) * 100);
    let label, desc;
    if (score >= 80) { label = '매우 밝음'; desc = '강한 순풍이 불고 있습니다. 자신 있게 움직여도 좋은 흐름입니다.'; }
    else if (score >= 60) { label = '밝음'; desc = '전반적으로 긍정적인 흐름입니다. 작은 걸림돌만 주의하면 좋은 결과가 기대됩니다.'; }
    else if (score >= 45) { label = '균형'; desc = '좋은 기운과 과제가 함께 있습니다. 선택과 태도에 따라 결과가 달라집니다.'; }
    else if (score >= 25) { label = '주의'; desc = '조심해야 할 신호가 보입니다. 서두르기보다 점검과 준비가 필요합니다.'; }
    else { label = '시련'; desc = '쉽지 않은 시기이지만, 어둠이 짙을수록 전환점도 가깝습니다. 무리하지 말고 회복에 집중하세요.'; }

    const counts = { major: 0, wands: 0, cups: 0, swords: 0, pentacles: 0 };
    items.forEach(i => counts[i.card.suit]++);
    const reversed = items.filter(i => i.isReversed).length;
    return { score, label, desc, counts, reversed, total: items.length };
}

function renderEnergyPanel() {
    const box = document.getElementById('energy-panel');
    if (!box) return;
    if (!allRevealed()) {
        const left = appState.revealed.filter(r => !r).length;
        box.innerHTML = `
            <h4 class="text-base font-batang font-bold text-gold-300 mb-1"><i class="fa-solid fa-chart-simple text-gold-400"></i> 리딩 에너지 분석</h4>
            <p class="text-xs text-slate-400">아직 뒤집지 않은 카드가 ${left}장 있어요. 모든 카드를 공개하면 종합 분석이 나타납니다.</p>`;
        return;
    }

    const e = getEnergy();
    const suitRows = ['major', 'wands', 'cups', 'swords', 'pentacles'].map(k => {
        const s = SUIT_INFO[k];
        const pct = e.total ? (e.counts[k] / e.total) * 100 : 0;
        return `
            <div class="flex items-center gap-2 text-[11px]">
                <span class="w-20 shrink-0 text-slate-300"><i class="fa-solid ${s.icon}" style="color:${s.color}"></i> ${k === 'major' ? '메이저' : s.ko + '(' + s.element + ')'}</span>
                <div class="flex-1 h-2 rounded-full bg-mystic-950 overflow-hidden"><div class="h-full rounded-full" style="width:${pct}%;background:${s.color}"></div></div>
                <span class="w-8 text-right text-slate-400">${e.counts[k]}장</span>
            </div>`;
    }).join('');

    // 가장 많이 나온 슈트에 대한 한 줄 해석
    let dominantText = '';
    if (e.total >= 3) {
        if (e.counts.major / e.total >= 0.5) {
            dominantText = `메이저 아르카나가 절반 이상입니다. 개인의 노력을 넘어선 <b>${SUIT_INFO.major.theme}</b>${josa(SUIT_INFO.major.theme, '이', '가')} 작용하는 중요한 시기입니다.`;
        } else {
            const top = ['wands', 'cups', 'swords', 'pentacles'].sort((a, b) => e.counts[b] - e.counts[a])[0];
            if (e.counts[top] >= 2) dominantText = `${SUIT_INFO[top].element}의 원소(${SUIT_INFO[top].ko})가 가장 강합니다. 지금은 <b>${SUIT_INFO[top].theme}</b>${josa(SUIT_INFO[top].theme, '이', '가')} 핵심 주제입니다.`;
        }
        if (e.reversed / e.total >= 0.5) dominantText += ` 역방향 카드가 많아 에너지가 안쪽으로 막혀 있거나 지연되는 흐름도 보입니다.`;
    }

    box.innerHTML = `
        <h4 class="text-base font-batang font-bold text-gold-300 mb-4"><i class="fa-solid fa-chart-simple text-gold-400"></i> 리딩 에너지 분석</h4>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
                <div class="flex items-end justify-between mb-1.5">
                    <span class="text-xs text-slate-400">운의 흐름 지수</span>
                    <span class="font-batang text-gold-200"><b class="text-2xl">${e.score}</b><span class="text-xs">/100 · ${e.label}</span></span>
                </div>
                <div class="energy-track"><div class="energy-fill" style="width:${e.score}%"></div></div>
                <p class="text-xs text-slate-300 mt-2 leading-relaxed">${e.desc}</p>
                <div class="flex gap-3 mt-3 text-[11px] text-slate-400">
                    <span><i class="fa-solid fa-arrow-up text-emerald-400"></i> 정방향 ${e.total - e.reversed}장</span>
                    <span><i class="fa-solid fa-arrow-down text-amber-400"></i> 역방향 ${e.reversed}장</span>
                </div>
            </div>
            <div class="space-y-1.5">
                <p class="text-xs text-slate-400 mb-1">원소 분포</p>
                ${suitRows}
            </div>
        </div>
        ${dominantText ? `<p class="text-xs text-slate-300 mt-4 bg-mystic-950/60 border border-mystic-700 rounded-lg p-3 leading-relaxed"><i class="fa-solid fa-lightbulb text-gold-400 mr-1"></i>${dominantText}</p>` : ''}`;
}

function getYesNo(item) {
    const t = cardTone(item.card, item.isReversed);
    if (t >= 1) return { key: 'yes', text: '예 (YES)', desc: '카드는 긍정의 신호를 보냅니다. 흐름이 당신 편입니다.', cls: 'is-yes' };
    if (t <= -1) return { key: 'no', text: '아니오 (NO)', desc: '지금은 조금 어렵다는 신호입니다. 방법이나 시기를 다시 살펴보세요.', cls: 'is-no' };
    return { key: 'maybe', text: '보류 (MAYBE)', desc: '아직 결정되지 않은 흐름입니다. 당신의 태도와 선택이 결과를 만듭니다.', cls: 'is-maybe' };
}

function renderYesNo() {
    const box = document.getElementById('yesno-box');
    if (!box) return;
    if (appState.spreadType !== 'yesno') { box.classList.add('hidden'); return; }
    box.classList.remove('hidden');
    if (!allRevealed()) {
        box.innerHTML = `<div class="yesno-card is-maybe"><p class="text-sm text-slate-300"><i class="fa-solid fa-circle-question"></i> 카드를 뒤집으면 답이 나타납니다</p></div>`;
        return;
    }
    const yn = getYesNo(appState.selectedCards[0]);
    box.innerHTML = `
        <div class="yesno-card ${yn.cls}">
            <p class="text-xs text-slate-400 mb-1">오라클의 답</p>
            <p class="text-3xl sm:text-4xl font-batang font-bold mb-2">${yn.text}</p>
            <p class="text-xs sm:text-sm text-slate-300">${yn.desc}</p>
        </div>`;
}

function buildSynthesisText() {
    const items = appState.selectedCards;
    if (!allRevealed()) {
        return '모든 카드를 뒤집으면 카드 전체를 종합한 조언이 이곳에 나타납니다.';
    }
    const advices = items.map(i => (i.isReversed ? i.card.reversed : i.card.upright).advice);
    const e = getEnergy();
    const closing = `\n\n🔮 전체 흐름: ${e.label} (${e.score}/100) — ${e.desc}`;

    switch (appState.spreadType) {
        case 'single':
            return `✨ 오늘 타로 카드가 전하는 핵심 가이드:\n"${advices[0]}"\n\n당신의 직관을 믿고 매 순간 솔직하고 용기 있게 행동해 보세요.`;
        case 'yesno': {
            const yn = getYesNo(items[0]);
            return `✨ 질문 "${appState.question}"에 대한 답은 [${yn.text}] 입니다.\n${yn.desc}\n\n카드의 조언: "${advices[0]}"`;
        }
        case 'choice': {
            const t = i => cardTone(items[i].card, items[i].isReversed);
            const a = t(1) + t(2), b = t(3) + t(4);
            const nameA = appState.choiceA || '선택지 A', nameB = appState.choiceB || '선택지 B';
            let verdict;
            if (a > b) verdict = `A(${nameA}) 쪽의 흐름이 더 밝게 나타났습니다.`;
            else if (b > a) verdict = `B(${nameB}) 쪽의 흐름이 더 밝게 나타났습니다.`;
            else verdict = `두 선택지의 기운이 비슷합니다. 어느 쪽이 더 마음이 편한지가 진짜 답일 수 있습니다.`;
            return `⚖️ 양자택일 종합:\n${verdict}\n\n` +
                `• 지금의 상황: ${advices[0]}\n` +
                `• A(${nameA}) — 과정: ${advices[1]} / 결과: ${advices[2]}\n` +
                `• B(${nameB}) — 과정: ${advices[3]} / 결과: ${advices[4]}\n\n` +
                `카드는 길을 비춰줄 뿐, 최종 선택은 당신의 몫입니다.`;
        }
        default: {
            let text = `✨ 영혼의 운세 통합 가이드:\n` +
                items.map((i, idx) => `${idx + 1}. ${i.position.t} (${shortName(i.card)}${i.isReversed ? ', 역' : ''}): ${advices[idx]}`).join('\n');
            if (appState.spreadType === 'celtic') {
                text += `\n\n🌟 핵심 포인트: 최종 결과 자리의 '${shortName(items[9].card)}'${josa(shortName(items[9].card), '은', '는')} 모든 흐름이 향하는 곳이며, ` +
                    `'희망과 두려움' 자리의 '${shortName(items[8].card)}'${josa(shortName(items[8].card), '은', '는')} 당신이 가장 신경 쓰는 지점을 보여줍니다.`;
            } else if (appState.spreadType === 'cross') {
                text += `\n\n🌟 핵심 포인트: '장애물' 자리의 '${shortName(items[1].card)}'${josa(shortName(items[1].card), '을', '를')} 넘어서는 것이 '최종 결과'로 가는 열쇠입니다.`;
            }
            return text + closing + `\n\n이 카드들은 당신의 선택과 마음가짐에 따라 미래가 더욱 빛나게 변화할 수 있음을 상징합니다.`;
        }
    }
}

/* ==================== 공통 동작 ==================== */
function resetAll() {
    clearTimers();
    appState.selectedCards = [];
    appState.revealed = [];
    appState.isShuffling = false;
    document.getElementById('step-result').classList.add('hidden');
    document.getElementById('step-draw').classList.add('hidden');
    document.getElementById('step-setup').classList.remove('hidden');
    renderSetup();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function copyReadingResult() {
    const s = SPREADS[appState.spreadType];
    let text = `[✨ Mystical Tarot 리딩 결과 ✨]\n스프레드: ${s.name} (${s.count}장) · 테마: ${CATEGORIES[appState.category].name}\n질문: "${appState.question}"\n\n`;

    appState.selectedCards.forEach((item, idx) => {
        const c = item.card;
        const reading = item.isReversed ? c.reversed : c.upright;
        text += `■ ${idx + 1}. ${item.position.t}: ${c.nameKo} (${item.isReversed ? '역방향' : '정방향'})\n`;
        text += `- 키워드: ${(item.isReversed ? c.keywordsRev : c.keywordsUp).join(', ')}\n`;
        text += `- 해석: ${getThemeReading(c, item.isReversed, appState.category)}\n`;
        text += `- 조언: ${reading.advice}\n\n`;
    });
    text += `종합 가이드:\n${buildSynthesisText()}\n\n© Mystical Tarot Reading`;

    const done = () => showToast('타로 리딩 결과가 클립보드에 복사되었습니다.');
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done).catch(() => legacyCopy(text, done));
    } else {
        legacyCopy(text, done);
    }
}

function legacyCopy(text, done) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try { document.execCommand('copy'); done(); }
    catch (err) { showToast('복사 중 오류가 발생했습니다.'); }
    document.body.removeChild(textarea);
}

function saveAsImage() {
    const area = document.getElementById('report-printable-area');
    if (!area || typeof html2canvas === 'undefined') return;
    showToast('이미지를 만드는 중입니다...');

    html2canvas(area, {
        backgroundColor: '#070512',
        scale: 2,
        useCORS: true,
        // html2canvas는 3D 뒤집기를 그리지 못하므로, 복제본에서 보이는 면만 평면으로 남깁니다
        onclone: doc => {
            doc.querySelectorAll('.card-container').forEach(cc => {
                const inner = cc.querySelector('.card-inner');
                const front = cc.querySelector('.card-front');
                const back = cc.querySelector('.card-back');
                inner.style.transform = 'none';
                inner.style.transition = 'none';
                front.style.transform = 'none';
                back.style.transform = 'none';
                if (cc.classList.contains('flipped')) back.style.display = 'none';
                else front.style.display = 'none';
            });
        }
    }).then(canvas => {
        const link = document.createElement('a');
        link.download = `Tarot-Reading-${Date.now()}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }).catch(err => {
        console.error("이미지 저장 중 오류 발생:", err);
        showToast('이미지 저장에 실패했습니다.');
    });
}

/* ==================== 카드 도감 ==================== */
const LIBRARY_TABS = [
    { key: 'all', name: '전체 78' },
    { key: 'major', name: '메이저 22' },
    { key: 'wands', name: '완드 14' },
    { key: 'cups', name: '컵 14' },
    { key: 'swords', name: '소드 14' },
    { key: 'pentacles', name: '펜타클 14' }
];
let libraryState = { tab: 'all', selectedId: null, reversed: false };

function initLibraryTabs() {
    const box = document.getElementById('library-tabs');
    if (!box) return;
    box.innerHTML = LIBRARY_TABS.map(t =>
        `<button type="button" class="seg-btn lib-tab ${libraryState.tab === t.key ? 'is-active' : ''}" data-tab="${t.key}" onclick="setLibraryTab('${t.key}')">${t.name}</button>`).join('');
}

function setLibraryTab(key) {
    libraryState.tab = key;
    document.querySelectorAll('.lib-tab').forEach(b => b.classList.toggle('is-active', b.dataset.tab === key));
    renderLibraryGrid();
}

function openLibrary() {
    const modal = document.getElementById('library-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderLibraryGrid();
}

function closeLibrary() {
    const modal = document.getElementById('library-modal');
    if (!modal || modal.classList.contains('hidden')) return;
    modal.classList.add('hidden');
    document.body.style.overflow = '';
}

function renderLibraryGrid() {
    const grid = document.getElementById('library-grid');
    if (!grid) return;
    const q = (document.getElementById('library-search')?.value || '').trim().toLowerCase();
    const list = TAROT_DECK.filter(c => {
        if (libraryState.tab !== 'all' && c.suit !== libraryState.tab) return false;
        if (!q) return true;
        const hay = [c.nameKo, c.nameEn, ...c.keywordsUp, ...c.keywordsRev].join(' ').toLowerCase();
        return hay.includes(q);
    });
    grid.innerHTML = list.length ? list.map(c => `
        <button type="button" class="lib-card ${libraryState.selectedId === c.id ? 'is-active' : ''}" onclick="showLibraryDetail('${c.id}')" title="${escapeHTML(c.nameKo)}">
            <div class="lib-thumb">${cardFaceHTML(c, false, 250, false)}</div>
            <span class="lib-name">${escapeHTML(shortName(c))}</span>
        </button>`).join('')
        : `<p class="col-span-full text-center text-xs text-slate-500 py-6">검색 결과가 없습니다.</p>`;
}

function showLibraryDetail(id) {
    const card = TAROT_DECK.find(c => c.id === id);
    if (!card) return;
    if (libraryState.selectedId !== id) libraryState.reversed = false;
    libraryState.selectedId = id;
    renderLibraryDetail();
    renderLibraryGrid();
    document.getElementById('library-detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function toggleLibraryOrientation() {
    libraryState.reversed = !libraryState.reversed;
    const art = document.querySelector('#library-detail .card-art');
    if (art) art.classList.toggle('is-reversed', libraryState.reversed);
    playCardFlipSFX();
    renderLibraryDetail(true);
}

function renderLibraryDetail(keepArt = false) {
    const box = document.getElementById('library-detail');
    const card = TAROT_DECK.find(c => c.id === libraryState.selectedId);
    if (!box || !card) return;
    const rev = libraryState.reversed;
    const r = rev ? card.reversed : card.upright;
    const s = SUIT_INFO[card.suit];
    const rows = [['종합', r.general], ['연애', r.love], ['커리어·학업', r.career], ['금전', r.wealth], ['조언', r.advice]];

    const textHTML = `
        <div class="flex flex-wrap items-center gap-2 mb-2">
            <h4 class="font-batang font-bold text-gold-200 text-lg">${escapeHTML(card.nameKo)}</h4>
            <span class="orient-badge ${rev ? 'is-rev' : 'is-up'}">${rev ? '역방향' : '정방향'}</span>
            <span class="suit-badge" style="${suitBadgeStyle(s.color)}"><i class="fa-solid ${s.icon}"></i> ${card.arcana === 'major' ? '메이저 아르카나' : s.ko + ' · ' + s.element + '의 원소'}</span>
        </div>
        <div class="flex flex-wrap gap-1 mb-3">${(rev ? card.keywordsRev : card.keywordsUp).map(k => `<span class="kw-chip">#${escapeHTML(k)}</span>`).join('')}</div>
        <dl class="space-y-1.5 text-xs text-slate-300">
            ${rows.map(([k, v]) => `<div class="flex gap-2"><dt class="w-20 shrink-0 text-gold-400 font-batang">${k}</dt><dd class="leading-relaxed">${v}</dd></div>`).join('')}
        </dl>`;

    if (keepArt && box.querySelector('#lib-detail-text')) {
        box.querySelector('#lib-detail-text').innerHTML = textHTML;
        return;
    }
    box.classList.remove('hidden');
    box.innerHTML = `
        <div class="flex flex-col sm:flex-row gap-4 bg-mystic-950/70 border border-gold-500/30 rounded-xl p-4">
            <div class="flex flex-col items-center gap-2 shrink-0">
                <div class="lib-detail-card">${cardFaceHTML(card, rev, 500, false)}</div>
                <button class="mini-btn" onclick="toggleLibraryOrientation()"><i class="fa-solid fa-arrows-up-down"></i> 정/역 뒤집기</button>
            </div>
            <div id="lib-detail-text" class="flex-1">${textHTML}</div>
        </div>`;
}
