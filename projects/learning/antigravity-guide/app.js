/* ============================================
   Learn Antigravity — App Logic
   Loads tutorial JSON, renders topics,
   handles interactivity, persists state.
   ============================================ */

(function () {
  'use strict';

  // --- DOM refs ---
  const sidebar        = document.getElementById('sidebar');
  const menuToggle     = document.getElementById('menuToggle');
  const sidebarOverlay = document.getElementById('sidebarOverlay');
  const searchInput    = document.getElementById('searchInput');
  const progressValue  = document.getElementById('progressValue');
  const progressBarFill= document.getElementById('progressBarFill');
  const quizzesCompleted = document.getElementById('quizzesCompleted');
  const quizzesTotal   = document.getElementById('quizzesTotal');
  const navTopics      = document.getElementById('navTopics');
  const welcomeScreen  = document.getElementById('welcomeScreen');
  const welcomeStats   = document.getElementById('welcomeStats');
  const courseOverview  = document.getElementById('courseOverview');
  const startBtn       = document.getElementById('startBtn');
  const topicView      = document.getElementById('topicView');
  const topicDifficulty= document.getElementById('topicDifficulty');
  const topicTime      = document.getElementById('topicTime');
  const topicIcon      = document.getElementById('topicIcon');
  const topicTitle     = document.getElementById('topicTitle');
  const objectivesList = document.getElementById('objectivesList');
  const tabBar         = document.getElementById('tabBar');
  const tabContent     = document.getElementById('tabContent');
  const promptSection  = document.getElementById('promptSection');
  const promptCards    = document.getElementById('promptCards');
  const relatedTopics  = document.getElementById('relatedTopics');
  const relatedCards   = document.getElementById('relatedCards');
  const prevTopicBtn   = document.getElementById('prevTopicBtn');
  const nextTopicBtn   = document.getElementById('nextTopicBtn');
  const glossaryTooltip= document.getElementById('glossaryTooltip');
  const tooltipTerm    = document.getElementById('tooltipTerm');
  const tooltipDef     = document.getElementById('tooltipDef');
  const toastContainer = document.getElementById('toastContainer');
  const mobileRingFill = document.getElementById('mobileRingFill');
  const mobileRingText = document.getElementById('mobileRingText');

  let tutorialData = null;
  let activeTopic  = null;
  let activeTab    = 0;
  let quizState    = {};  // { topicId: { answered: {qIdx: chosenIdx}, score: n } }

  const STORAGE_KEY        = 'antigravity-active-topic';
  const QUIZ_STORAGE_KEY   = 'antigravity-quiz-state';

  // --- Init ---
  async function init() {
    try {
      const resp = await fetch('tutorial-data.json');
      tutorialData = await resp.json();
      loadQuizState();
      renderSidebar();
      renderWelcomeScreen();
      updateProgress();

      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && tutorialData.topics.find(t => t.id === saved)) {
        selectTopic(saved);
      }

      setupMobileMenu();
      setupSearch();
      setupKeyboard();
    } catch (err) {
      console.error('Failed to load tutorial data:', err);
      welcomeScreen.innerHTML = '<p style="color:#f87171;padding:40px;">Failed to load tutorial data. Make sure tutorial-data.json is in the same directory.</p>';
    }
  }

  // ------------------------------------------------------------------
  // SIDEBAR
  // ------------------------------------------------------------------
  function renderSidebar() {
    navTopics.innerHTML = '';
    tutorialData.topics.forEach(topic => {
      const btn = document.createElement('button');
      btn.className = 'nav-item';
      btn.dataset.topicId = topic.id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', 'false');

      const completed = isTopicQuizCompleted(topic.id);
      if (completed) btn.classList.add('completed');

      btn.innerHTML = `
        <span class="nav-icon">${topic.icon}</span>
        <span class="nav-label">${topic.title}</span>
        <span class="nav-difficulty ${topic.difficulty}">${topic.difficulty}</span>
        <span class="nav-check">✓</span>
      `;
      btn.addEventListener('click', () => selectTopic(topic.id));
      navTopics.appendChild(btn);
    });
  }

  // ------------------------------------------------------------------
  // WELCOME SCREEN
  // ------------------------------------------------------------------
  function renderWelcomeScreen() {
    // Stats
    const totalTopics = tutorialData.topics.length;
    const totalQuizzes = tutorialData.topics.filter(t => t.sections.some(s => s.tab === 'Quiz')).length;
    const totalMinutes = tutorialData.topics.reduce((s, t) => s + (t.estimatedMinutes || 0), 0);

    welcomeStats.innerHTML = `
      <div class="stat-item"><span class="stat-value">${totalTopics}</span><span class="stat-label">Topics</span></div>
      <div class="stat-item"><span class="stat-value">${totalQuizzes}</span><span class="stat-label">Quizzes</span></div>
      <div class="stat-item"><span class="stat-value">${totalMinutes}</span><span class="stat-label">Minutes</span></div>
    `;

    // Overview cards
    courseOverview.innerHTML = '';
    tutorialData.topics.forEach(topic => {
      const card = document.createElement('div');
      card.className = 'overview-card';
      card.innerHTML = `
        <div class="card-icon">${topic.icon}</div>
        <h3>${topic.title}</h3>
        <p>${topic.learningObjectives[0]}</p>
        <div class="card-meta">
          <span class="nav-difficulty ${topic.difficulty}">${topic.difficulty}</span>
          <span>⏱ ${topic.estimatedMinutes} min</span>
        </div>
      `;
      card.addEventListener('click', () => selectTopic(topic.id));
      courseOverview.appendChild(card);
    });

    startBtn.addEventListener('click', () => selectTopic(tutorialData.topics[0].id));
  }

  function showWelcome() {
    activeTopic = null;
    activeTab = 0;
    localStorage.removeItem(STORAGE_KEY);
    welcomeScreen.style.display = '';
    topicView.style.display = 'none';
    document.querySelectorAll('.nav-item').forEach(el => {
      el.classList.remove('active');
      el.setAttribute('aria-selected', 'false');
    });
  }

  // ------------------------------------------------------------------
  // SELECT TOPIC
  // ------------------------------------------------------------------
  function selectTopic(id) {
    activeTopic = id;
    activeTab = 0;
    localStorage.setItem(STORAGE_KEY, id);

    // Update nav
    document.querySelectorAll('.nav-item').forEach(el => {
      const isActive = el.dataset.topicId === id;
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    const topic = tutorialData.topics.find(t => t.id === id);
    if (topic) renderTopic(topic);

    closeMobileSidebar();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ------------------------------------------------------------------
  // RENDER TOPIC
  // ------------------------------------------------------------------
  function renderTopic(topic) {
    welcomeScreen.style.display = 'none';
    topicView.style.display = '';

    // Header
    topicDifficulty.className = `topic-difficulty ${topic.difficulty}`;
    topicDifficulty.textContent = topic.difficulty;
    topicTime.textContent = `⏱ ${topic.estimatedMinutes} min`;
    topicIcon.textContent = topic.icon;
    topicTitle.textContent = topic.title;

    // Objectives
    objectivesList.innerHTML = '';
    topic.learningObjectives.forEach(obj => {
      const li = document.createElement('li');
      li.textContent = obj;
      objectivesList.appendChild(li);
    });

    // Tabs
    renderTabBar(topic);
    renderTabContent(topic, 0);

    // Footer: copy-paste prompts
    renderCopyPastePrompts(topic);

    // Footer: related topics
    renderRelatedTopics(topic);

    // Footer: nav buttons
    setupTopicNav(topic);
  }

  // ------------------------------------------------------------------
  // TAB BAR
  // ------------------------------------------------------------------
  function renderTabBar(topic) {
    tabBar.innerHTML = '';
    const tabIcons = { 'Overview': '📖', 'Deep Dive': '🔍', 'Hands-On': '🛠', 'Quiz': '🧪' };

    topic.sections.forEach((section, i) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (i === activeTab ? ' active' : '');
      const icon = tabIcons[section.tab] || '📄';
      btn.innerHTML = `<span class="tab-icon">${icon}</span>${section.tab}`;
      btn.addEventListener('click', () => {
        activeTab = i;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        renderTabContent(topic, i);
      });
      tabBar.appendChild(btn);
    });
  }

  // ------------------------------------------------------------------
  // TAB CONTENT
  // ------------------------------------------------------------------
  function renderTabContent(topic, tabIdx) {
    const section = topic.sections[tabIdx];
    tabContent.style.animation = 'none';
    tabContent.offsetHeight;
    tabContent.style.animation = '';

    if (section.tab === 'Quiz' && section.questions) {
      tabContent.innerHTML = renderQuiz(topic, section);
      bindQuizHandlers(topic, section);
      return;
    }

    if (section.tab === 'Hands-On') {
      tabContent.innerHTML = renderHandsOn(topic, section);
      bindHandsOnHandlers(topic, section);
      return;
    }

    // Markdown content tabs (Overview, Deep Dive, etc.)
    if (section.content) {
      const rendered = renderMarkdown(section.content, tutorialData.glossary);
      tabContent.innerHTML = `<div class="md-content">${rendered}</div>`;
      highlightCode();
      bindGlossaryTooltips();
    }
  }

  // ------------------------------------------------------------------
  // MARKDOWN RENDERING
  // ------------------------------------------------------------------
  function renderMarkdown(text, glossary) {
    // Replace glossary terms {{term}} with styled spans
    let processed = text.replace(/\{\{(.*?)\}\}/g, (_, term) => {
      const key = term.toLowerCase().trim();
      if (glossary && glossary[key]) {
        return `<span class="glossary-term" data-term="${escapeAttr(key)}">${term}</span>`;
      }
      return term;
    });

    // Use marked.js if available, otherwise basic processing
    if (typeof marked !== 'undefined') {
      marked.setOptions({
        breaks: true,
        gfm: true,
        highlight: function(code, lang) {
          if (typeof Prism !== 'undefined' && Prism.languages[lang]) {
            return Prism.highlight(code, Prism.languages[lang], lang);
          }
          return code;
        }
      });
      return marked.parse(processed);
    }

    // Fallback: very basic markdown
    return processed
      .replace(/### (.*)/g, '<h3>$1</h3>')
      .replace(/## (.*)/g, '<h3>$1</h3>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>');
  }

  function highlightCode() {
    if (typeof Prism !== 'undefined') {
      Prism.highlightAllUnder(tabContent);
    }
  }

  // ------------------------------------------------------------------
  // GLOSSARY TOOLTIPS
  // ------------------------------------------------------------------
  function bindGlossaryTooltips() {
    tabContent.querySelectorAll('.glossary-term').forEach(el => {
      el.addEventListener('mouseenter', e => {
        const term = el.dataset.term;
        const def = tutorialData.glossary[term];
        if (!def) return;
        tooltipTerm.textContent = term;
        tooltipDef.textContent = def;
        const rect = el.getBoundingClientRect();
        glossaryTooltip.style.left = rect.left + 'px';
        glossaryTooltip.style.top = (rect.bottom + 8) + 'px';
        glossaryTooltip.classList.add('visible');
      });
      el.addEventListener('mouseleave', () => {
        glossaryTooltip.classList.remove('visible');
      });
    });
  }

  // ------------------------------------------------------------------
  // QUIZ RENDERING
  // ------------------------------------------------------------------
  function renderQuiz(topic, section) {
    const state = quizState[topic.id] || { answered: {} };
    const totalQ = section.questions.length;
    const answeredCount = Object.keys(state.answered).length;

    let html = '<div class="quiz-container">';

    // Score display
    if (answeredCount === totalQ) {
      const correct = section.questions.filter((q, i) => state.answered[i] === q.correct).length;
      const pct = Math.round((correct / totalQ) * 100);
      const color = pct >= 70 ? 'var(--success)' : 'var(--error)';
      html += `
        <div class="quiz-score">
          <div class="quiz-score-value" style="color:${color}">${pct}%</div>
          <div class="quiz-score-label">${correct} of ${totalQ} correct</div>
          <div class="quiz-score-bar"><div class="quiz-score-fill" style="width:${pct}%;background:${color}"></div></div>
        </div>
      `;
    }

    section.questions.forEach((q, qIdx) => {
      const answered = state.answered[qIdx] !== undefined;
      const chosen = state.answered[qIdx];
      const isCorrect = chosen === q.correct;

      html += `
        <div class="quiz-question ${answered ? (isCorrect ? 'correct' : 'incorrect') : ''}" data-q="${qIdx}">
          <div class="quiz-q-number">Question ${qIdx + 1} of ${totalQ}</div>
          <div class="quiz-q-text">${escapeHtml(q.question)}</div>
          <div class="quiz-options">
      `;

      q.options.forEach((opt, oIdx) => {
        let cls = 'quiz-option';
        let markerText = String.fromCharCode(65 + oIdx); // A, B, C, D

        if (answered) {
          cls += ' disabled';
          if (oIdx === q.correct) cls += ' correct-answer';
          else if (oIdx === chosen && !isCorrect) cls += ' wrong-answer';
        }

        html += `
          <div class="${cls}" data-q="${qIdx}" data-o="${oIdx}">
            <span class="option-marker">${answered && oIdx === q.correct ? '✓' : (answered && oIdx === chosen && !isCorrect ? '✗' : markerText)}</span>
            <span>${escapeHtml(opt)}</span>
          </div>
        `;
      });

      html += '</div>'; // .quiz-options

      // Explanation
      html += `<div class="quiz-explanation ${answered ? 'visible' : ''}">${escapeHtml(q.explanation)}</div>`;

      html += '</div>'; // .quiz-question
    });

    // Reset button if all answered
    if (answeredCount === totalQ) {
      html += `<button class="btn btn-ghost" id="resetQuizBtn" style="align-self:center">↻ Retake Quiz</button>`;
    }

    html += '</div>';
    return html;
  }

  function bindQuizHandlers(topic, section) {
    tabContent.querySelectorAll('.quiz-option:not(.disabled)').forEach(el => {
      el.addEventListener('click', () => {
        const qIdx = parseInt(el.dataset.q);
        const oIdx = parseInt(el.dataset.o);
        answerQuiz(topic, section, qIdx, oIdx);
      });
    });

    const resetBtn = document.getElementById('resetQuizBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        delete quizState[topic.id];
        saveQuizState();
        renderTabContent(topic, activeTab);
        updateProgress();
        renderSidebar();
        selectNavItem(topic.id);
      });
    }
  }

  function answerQuiz(topic, section, qIdx, oIdx) {
    if (!quizState[topic.id]) quizState[topic.id] = { answered: {} };
    if (quizState[topic.id].answered[qIdx] !== undefined) return; // already answered

    quizState[topic.id].answered[qIdx] = oIdx;
    saveQuizState();
    updateProgress();
    renderSidebar();
    selectNavItem(topic.id);

    // Re-render quiz tab
    renderTabContent(topic, activeTab);

    // Check if quiz just completed
    const totalQ = section.questions.length;
    const answeredCount = Object.keys(quizState[topic.id].answered).length;
    if (answeredCount === totalQ) {
      const correct = section.questions.filter((q, i) => quizState[topic.id].answered[i] === q.correct).length;
      const pct = Math.round((correct / totalQ) * 100);
      if (pct >= 70) {
        showToast(`🎉 Quiz passed! ${pct}%`, 'success');
        fireConfetti();
      } else {
        showToast(`Quiz complete: ${pct}%. Try again for 70%+`, 'info');
      }
    }
  }

  function selectNavItem(id) {
    document.querySelectorAll('.nav-item').forEach(el => {
      const isActive = el.dataset.topicId === id;
      el.classList.toggle('active', isActive);
      el.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  }

  // ------------------------------------------------------------------
  // HANDS-ON RENDERING
  // ------------------------------------------------------------------
  function renderHandsOn(topic, section) {
    let html = '';

    switch (section.type) {
      case 'code-playground':
        html = renderCodePlayground(section);
        break;
      case 'agent-challenge':
        html = renderAgentChallenge(section);
        break;
      case 'file-tree-explorer':
        html = renderFileTreeExplorer(section);
        break;
      case 'plan-builder':
        html = renderPlanBuilder(section);
        break;
      case 'artifact-matcher':
        html = renderArtifactMatcher(section);
        break;
      case 'skill-finder':
        html = renderSkillFinder(section);
        break;
      case 'prompt-improver':
        html = renderPromptImprover(section);
        break;
      default:
        // Fallback: render description as content
        html = `<div class="md-content"><p>${escapeHtml(section.description || '')}</p></div>`;
    }

    return html;
  }

  // --- Code Playground ---
  function renderCodePlayground(section) {
    return `
      <div class="playground">
        <div class="playground-header">
          <span class="playground-title">✏️ Prompt Playground</span>
          <button class="btn btn-sm btn-primary" id="analyzeBtn">▶ Analyze</button>
        </div>
        <div class="playground-editor">
          <textarea id="playgroundInput">${escapeHtml(section.starterCode || '')}</textarea>
        </div>
        <div class="playground-output" id="playgroundOutput">
          <div class="playground-output-label">Agent Actions</div>
          <div id="playgroundActions">Type a prompt above and click Analyze to see which agents would act.</div>
        </div>
      </div>
    `;
  }

  // --- Agent Challenge ---
  function renderAgentChallenge(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<div class="challenge-list">';
    section.challenges.forEach((ch, i) => {
      html += `
        <div class="challenge-card" data-idx="${i}">
          <div class="challenge-task">
            <span class="challenge-task-text">${escapeHtml(ch.task)}</span>
            <span class="challenge-reveal-hint">Click to reveal →</span>
          </div>
          <div class="challenge-answer" id="challenge-${i}">
            <div class="challenge-agents">
              ${ch.agents.map(a => `<span class="agent-tag ${a.toLowerCase()}">${a}</span>`).join('')}
            </div>
            <div class="challenge-explanation">${escapeHtml(ch.explanation)}</div>
          </div>
        </div>
      `;
    });
    html += '</div>';
    return html;
  }

  // --- File Tree Explorer ---
  function renderFileTreeExplorer(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<div class="file-tree">';
    section.files.forEach((f, i) => {
      const indent = f.indent || 0;
      html += `
        <div class="file-tree-item" data-idx="${i}" style="padding-left:${16 + indent * 20}px">
          <span class="ft-icon">${f.type === 'folder' ? '📂' : '📄'}</span>
          <span>${escapeHtml(f.name)}</span>
        </div>
      `;
    });
    html += '</div>';
    html += '<div class="file-tree-info" id="fileTreeInfo"></div>';
    return html;
  }

  // --- Plan Builder ---
  function renderPlanBuilder(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<div class="plan-builder" id="planBuilder">';
    // Shuffle the steps
    const shuffled = section.steps.map((s, i) => ({ ...s, originalIdx: i }));
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    shuffled.forEach((step, i) => {
      html += `
        <div class="plan-step" draggable="true" data-original="${step.originalIdx}" data-current="${i}">
          <span class="step-number">${i + 1}</span>
          <span>${escapeHtml(step.text)}</span>
        </div>
      `;
    });
    html += '</div>';
    html += '<button class="btn btn-primary btn-sm plan-check-btn" id="checkPlanBtn">Check Order</button>';
    return html;
  }

  // --- Artifact Matcher ---
  function renderArtifactMatcher(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<div class="matcher-container">';
    html += '<div class="matcher-scenarios"><div class="matcher-label">Scenarios</div>';
    section.pairs.forEach((p, i) => {
      html += `<div class="matcher-item" data-side="scenario" data-idx="${i}">${escapeHtml(p.scenario)}</div>`;
    });
    html += '</div>';

    // Shuffle artifact side
    const shuffledArtifacts = section.pairs.map((p, i) => ({ artifact: p.artifact, idx: i }));
    for (let i = shuffledArtifacts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffledArtifacts[i], shuffledArtifacts[j]] = [shuffledArtifacts[j], shuffledArtifacts[i]];
    }

    html += '<div class="matcher-artifacts"><div class="matcher-label">Artifacts</div>';
    shuffledArtifacts.forEach(a => {
      html += `<div class="matcher-item" data-side="artifact" data-idx="${a.idx}">${escapeHtml(a.artifact)}</div>`;
    });
    html += '</div></div>';
    return html;
  }

  // --- Skill Finder ---
  function renderSkillFinder(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<input class="skill-finder-input" id="skillFinderInput" placeholder="Describe a task... e.g. \'audit my React app for security\'" />';
    html += '<div id="skillFinderResults">';
    // Show examples
    section.examples.forEach(ex => {
      html += renderSkillResult(ex);
    });
    html += '</div>';
    return html;
  }

  function renderSkillResult(ex) {
    let html = '<div class="skill-result">';
    html += '<div class="skill-badges">';
    ex.skills.forEach(sk => {
      html += `<span class="skill-badge">${escapeHtml(sk)}</span>`;
    });
    html += '</div>';
    html += `<div style="font-size:13px;color:var(--text-primary);margin-bottom:6px;font-weight:500">"${escapeHtml(ex.input)}"</div>`;
    html += `<div class="skill-reason">${escapeHtml(ex.reason)}</div>`;
    html += '</div>';
    return html;
  }

  // --- Prompt Improver ---
  function renderPromptImprover(section) {
    let html = `<p style="color:var(--text-secondary);margin-bottom:18px">${escapeHtml(section.description)}</p>`;
    html += '<div class="prompt-improver">';
    html += '<textarea id="promptImproverInput" placeholder="Type a basic prompt like \'make a website\' or \'add login\'..."></textarea>';
    html += '<button class="btn btn-primary btn-sm" id="improvePromptBtn">⚡ Score & Improve</button>';
    html += '<div id="promptImproverOutput"></div>';
    html += '</div>';

    // Show bad examples
    html += '<div style="margin-top:24px">';
    html += '<h4 style="font-size:14px;font-weight:700;margin-bottom:14px;color:var(--text-primary)">✨ Before & After Examples</h4>';
    section.badExamples.forEach(ex => {
      html += `
        <div style="margin-bottom:16px">
          <div style="padding:10px 14px;background:var(--error-soft);border:1px solid rgba(248,113,113,.2);border-radius:var(--radius-md);font-family:var(--font-mono);font-size:13px;color:var(--error);margin-bottom:6px">❌ ${escapeHtml(ex.bad)}</div>
          <div style="padding:10px 14px;background:var(--success-soft);border:1px solid rgba(52,211,153,.2);border-radius:var(--radius-md);font-family:var(--font-mono);font-size:13px;color:var(--success);line-height:1.6">✅ ${escapeHtml(ex.improved)}</div>
        </div>
      `;
    });
    html += '</div>';
    return html;
  }

  // ------------------------------------------------------------------
  // HANDS-ON EVENT BINDINGS
  // ------------------------------------------------------------------
  function bindHandsOnHandlers(topic, section) {
    switch (section.type) {
      case 'code-playground':
        bindCodePlayground(section);
        break;
      case 'agent-challenge':
        bindAgentChallenge();
        break;
      case 'file-tree-explorer':
        bindFileTreeExplorer(section);
        break;
      case 'plan-builder':
        bindPlanBuilder(section);
        break;
      case 'artifact-matcher':
        bindArtifactMatcher(section);
        break;
      case 'skill-finder':
        bindSkillFinder(section);
        break;
      case 'prompt-improver':
        bindPromptImprover(section);
        break;
    }
  }

  function bindCodePlayground(section) {
    const btn = document.getElementById('analyzeBtn');
    const input = document.getElementById('playgroundInput');
    const output = document.getElementById('playgroundActions');
    if (!btn || !input) return;

    btn.addEventListener('click', () => {
      const text = input.value.toLowerCase();
      if (!text.trim()) return;

      const matched = (section.analysisRules || []).filter(r =>
        text.includes(r.keyword.toLowerCase())
      );

      if (matched.length === 0) {
        output.innerHTML = '<span style="color:var(--text-muted)">No agent actions matched. Try adding more details to your prompt.</span>';
        return;
      }

      output.innerHTML = matched.map(r => `
        <div class="action-item">
          <span class="agent-tag ${r.agent.toLowerCase()}">${r.agent}</span>
          <span>${escapeHtml(r.action)}</span>
        </div>
      `).join('');
    });
  }

  function bindAgentChallenge() {
    tabContent.querySelectorAll('.challenge-card').forEach(card => {
      card.querySelector('.challenge-task').addEventListener('click', () => {
        const idx = card.dataset.idx;
        const answer = document.getElementById(`challenge-${idx}`);
        answer.classList.toggle('visible');
        const hint = card.querySelector('.challenge-reveal-hint');
        hint.textContent = answer.classList.contains('visible') ? 'Click to hide ↑' : 'Click to reveal →';
      });
    });
  }

  function bindFileTreeExplorer(section) {
    const infoEl = document.getElementById('fileTreeInfo');
    tabContent.querySelectorAll('.file-tree-item').forEach(item => {
      item.addEventListener('click', () => {
        tabContent.querySelectorAll('.file-tree-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');
        const idx = parseInt(item.dataset.idx);
        const file = section.files[idx];
        if (file && file.description) {
          infoEl.textContent = file.description;
          infoEl.classList.add('visible');
        } else {
          infoEl.classList.remove('visible');
        }
      });
    });
  }

  function bindPlanBuilder(section) {
    const checkBtn = document.getElementById('checkPlanBtn');
    const container = document.getElementById('planBuilder');
    if (!checkBtn || !container) return;

    // Simple drag-and-drop via click-to-swap
    let selectedStep = null;
    container.querySelectorAll('.plan-step').forEach(step => {
      step.addEventListener('click', () => {
        if (selectedStep === null) {
          selectedStep = step;
          step.style.outline = '2px solid var(--accent)';
        } else {
          // Swap
          const parent = selectedStep.parentNode;
          const next = selectedStep.nextSibling === step ? selectedStep : step.nextSibling;
          parent.insertBefore(step, selectedStep);
          parent.insertBefore(selectedStep, next);
          selectedStep.style.outline = '';
          selectedStep = null;
          // Update step numbers
          container.querySelectorAll('.plan-step').forEach((s, i) => {
            s.querySelector('.step-number').textContent = i + 1;
          });
        }
      });
    });

    checkBtn.addEventListener('click', () => {
      const steps = container.querySelectorAll('.plan-step');
      let allCorrect = true;
      steps.forEach((step, i) => {
        const original = parseInt(step.dataset.original);
        if (original === i) {
          step.classList.add('correct-position');
          step.classList.remove('wrong-position');
        } else {
          step.classList.add('wrong-position');
          step.classList.remove('correct-position');
          allCorrect = false;
        }
      });
      if (allCorrect) {
        showToast('🎉 Perfect order!', 'success');
        fireConfetti();
      } else {
        showToast('Not quite — keep rearranging!', 'info');
      }
    });
  }

  function bindArtifactMatcher(section) {
    let selectedScenario = null;
    let matched = new Set();

    tabContent.querySelectorAll('.matcher-item').forEach(item => {
      item.addEventListener('click', () => {
        const idx = parseInt(item.dataset.idx);
        const side = item.dataset.side;

        if (matched.has(idx)) return;

        if (side === 'scenario') {
          tabContent.querySelectorAll('[data-side="scenario"]').forEach(s => s.classList.remove('selected'));
          item.classList.add('selected');
          selectedScenario = idx;
        } else if (side === 'artifact' && selectedScenario !== null) {
          if (idx === selectedScenario) {
            // Correct match
            matched.add(idx);
            item.classList.add('matched');
            tabContent.querySelector(`[data-side="scenario"][data-idx="${idx}"]`).classList.add('matched');
            tabContent.querySelector(`[data-side="scenario"][data-idx="${idx}"]`).classList.remove('selected');
            selectedScenario = null;
            if (matched.size === section.pairs.length) {
              showToast('🎉 All matched correctly!', 'success');
              fireConfetti();
            }
          } else {
            showToast('Not a match — try again', 'error');
          }
        }
      });
    });
  }

  function bindSkillFinder(section) {
    const input = document.getElementById('skillFinderInput');
    const results = document.getElementById('skillFinderResults');
    if (!input) return;

    input.addEventListener('input', () => {
      const query = input.value.toLowerCase().trim();
      if (!query) {
        results.innerHTML = section.examples.map(ex => renderSkillResult(ex)).join('');
        return;
      }
      const matched = section.examples.filter(ex =>
        ex.input.toLowerCase().includes(query) ||
        ex.skills.some(s => s.toLowerCase().includes(query))
      );
      if (matched.length) {
        results.innerHTML = matched.map(ex => renderSkillResult(ex)).join('');
      } else {
        results.innerHTML = '<div style="padding:14px;color:var(--text-muted)">No matching skills found. Try different keywords.</div>';
      }
    });
  }

  function bindPromptImprover(section) {
    const btn = document.getElementById('improvePromptBtn');
    const input = document.getElementById('promptImproverInput');
    const output = document.getElementById('promptImproverOutput');
    if (!btn || !input) return;

    const SPECIFIC = [
      { letter: 'S', label: 'Stack', keywords: ['react', 'html', 'css', 'js', 'javascript', 'typescript', 'python', 'node', 'next', 'vue', 'svelte', 'tailwind', 'vite'] },
      { letter: 'P', label: 'Purpose', keywords: ['that shows', 'that tracks', 'that manages', 'for tracking', 'to manage', 'dashboard', 'tool', 'system'] },
      { letter: 'E', label: 'Examples', keywords: ['like', 'similar to', 'inspired by', 'style of', 'look like'] },
      { letter: 'C', label: 'Constraints', keywords: ['mobile', 'responsive', 'offline', 'fast', 'dark', 'light', 'accessible', 'localstorage'] },
      { letter: 'I', label: 'Interactions', keywords: ['click', 'add', 'delete', 'edit', 'filter', 'sort', 'drag', 'submit', 'search', 'toggle'] },
      { letter: 'F', label: 'Files', keywords: ['file', 'create', 'separate', 'component', 'module', 'folder'] },
      { letter: 'I2', label: 'Intent', keywords: ['learning', 'production', 'prototype', 'demo', 'portfolio', 'mvp'] },
      { letter: 'C2', label: 'Checks', keywords: ['test', 'verify', 'check', 'validate', 'assert', 'refresh', 'persist'] }
    ];

    btn.addEventListener('click', () => {
      const text = input.value.toLowerCase();
      if (!text.trim()) return;

      let html = '<div class="prompt-score">';
      SPECIFIC.forEach(s => {
        const found = s.keywords.some(k => text.includes(k));
        html += `<span class="score-chip ${found ? 'present' : 'missing'}">${s.letter.replace('2','')} — ${s.label} ${found ? '✓' : '✗'}</span>`;
      });
      html += '</div>';

      // Find matching bad example
      const match = section.badExamples.find(ex => text.includes(ex.bad.toLowerCase()) || ex.bad.toLowerCase().includes(text));
      if (match) {
        html += `<div class="improved-prompt">${escapeHtml(match.improved)}</div>`;
      } else {
        html += '<div style="padding:14px;color:var(--text-muted);font-size:13px">Add more details following the SPECIFIC framework to improve your prompt.</div>';
      }

      output.innerHTML = html;
    });
  }

  // ------------------------------------------------------------------
  // COPY-PASTE PROMPTS
  // ------------------------------------------------------------------
  function renderCopyPastePrompts(topic) {
    if (!topic.copyPastePrompts || !topic.copyPastePrompts.length) {
      promptSection.style.display = 'none';
      return;
    }
    promptSection.style.display = '';
    promptCards.innerHTML = '';

    topic.copyPastePrompts.forEach((p, i) => {
      const card = document.createElement('div');
      card.className = 'prompt-card';
      card.innerHTML = `
        <div class="prompt-card-header" data-idx="${i}">
          <span class="prompt-card-label">${escapeHtml(p.label)}</span>
          <button class="copy-btn" data-prompt-idx="${i}">📋 Copy</button>
        </div>
        <div class="prompt-card-body" id="prompt-body-${i}">
          <div class="prompt-code">${escapeHtml(p.prompt)}</div>
          <div class="prompt-what">💡 ${escapeHtml(p.whatItDoes)}</div>
        </div>
      `;
      promptCards.appendChild(card);

      // Toggle body
      card.querySelector('.prompt-card-header').addEventListener('click', e => {
        if (e.target.closest('.copy-btn')) return;
        const body = document.getElementById(`prompt-body-${i}`);
        body.classList.toggle('visible');
      });

      // Copy
      card.querySelector('.copy-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        try {
          await navigator.clipboard.writeText(p.prompt);
          const btn = e.target;
          btn.textContent = '✅ Copied!';
          showToast('📋 Prompt copied to clipboard', 'success');
          setTimeout(() => { btn.textContent = '📋 Copy'; }, 2000);
        } catch {
          showToast('Failed to copy', 'error');
        }
      });
    });
  }

  // ------------------------------------------------------------------
  // RELATED TOPICS
  // ------------------------------------------------------------------
  function renderRelatedTopics(topic) {
    if (!topic.relatedTopics || !topic.relatedTopics.length) {
      relatedTopics.style.display = 'none';
      return;
    }
    relatedTopics.style.display = '';
    relatedCards.innerHTML = '';

    topic.relatedTopics.forEach(relId => {
      const rel = tutorialData.topics.find(t => t.id === relId);
      if (!rel) return;
      const card = document.createElement('div');
      card.className = 'related-card';
      card.innerHTML = `<span>${rel.icon}</span><span>${rel.title}</span>`;
      card.addEventListener('click', () => selectTopic(relId));
      relatedCards.appendChild(card);
    });
  }

  // ------------------------------------------------------------------
  // TOPIC NAV (PREV/NEXT)
  // ------------------------------------------------------------------
  function setupTopicNav(topic) {
    const idx = tutorialData.topics.findIndex(t => t.id === topic.id);

    if (idx <= 0) {
      prevTopicBtn.style.visibility = 'hidden';
    } else {
      prevTopicBtn.style.visibility = '';
      const prev = tutorialData.topics[idx - 1];
      prevTopicBtn.textContent = `← ${prev.title}`;
      prevTopicBtn.onclick = () => selectTopic(prev.id);
    }

    if (idx >= tutorialData.topics.length - 1) {
      nextTopicBtn.style.visibility = 'hidden';
    } else {
      nextTopicBtn.style.visibility = '';
      const next = tutorialData.topics[idx + 1];
      nextTopicBtn.textContent = `${next.title} →`;
      nextTopicBtn.onclick = () => selectTopic(next.id);
    }
  }

  // ------------------------------------------------------------------
  // PROGRESS
  // ------------------------------------------------------------------
  function updateProgress() {
    const topicsWithQuiz = tutorialData.topics.filter(t => t.sections.some(s => s.tab === 'Quiz'));
    const total = topicsWithQuiz.length;
    const completed = topicsWithQuiz.filter(t => isTopicQuizCompleted(t.id)).length;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

    progressValue.textContent = pct + '%';
    progressBarFill.style.width = pct + '%';
    quizzesCompleted.textContent = completed;
    quizzesTotal.textContent = total;

    // Mobile progress ring
    if (mobileRingFill) mobileRingFill.setAttribute('stroke-dasharray', `${pct}, 100`);
    if (mobileRingText) mobileRingText.textContent = pct + '%';
  }

  function isTopicQuizCompleted(topicId) {
    const topic = tutorialData.topics.find(t => t.id === topicId);
    if (!topic) return false;
    const quizSection = topic.sections.find(s => s.tab === 'Quiz');
    if (!quizSection) return false;
    const state = quizState[topicId];
    if (!state) return false;
    const totalQ = quizSection.questions.length;
    const answeredCount = Object.keys(state.answered).length;
    if (answeredCount < totalQ) return false;
    const correct = quizSection.questions.filter((q, i) => state.answered[i] === q.correct).length;
    return (correct / totalQ) >= 0.7;
  }

  // ------------------------------------------------------------------
  // QUIZ STATE PERSISTENCE
  // ------------------------------------------------------------------
  function loadQuizState() {
    try {
      const saved = localStorage.getItem(QUIZ_STORAGE_KEY);
      if (saved) quizState = JSON.parse(saved);
    } catch { quizState = {}; }
  }

  function saveQuizState() {
    localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(quizState));
  }

  // ------------------------------------------------------------------
  // SEARCH
  // ------------------------------------------------------------------
  function setupSearch() {
    let resultsEl = null;

    searchInput.addEventListener('input', () => {
      const query = searchInput.value.toLowerCase().trim();

      if (!resultsEl) {
        resultsEl = document.createElement('div');
        resultsEl.className = 'search-results';
        searchInput.parentElement.appendChild(resultsEl);
      }

      if (!query) {
        resultsEl.classList.remove('visible');
        return;
      }

      const results = [];

      // Search topics
      tutorialData.topics.forEach(topic => {
        if (topic.title.toLowerCase().includes(query)) {
          results.push({ topic: topic.title, icon: topic.icon, text: topic.title, topicId: topic.id });
        }
        topic.sections.forEach(section => {
          if (section.content && section.content.toLowerCase().includes(query)) {
            const idx = section.content.toLowerCase().indexOf(query);
            const start = Math.max(0, idx - 30);
            const snippet = section.content.substring(start, idx + query.length + 30);
            results.push({
              topic: topic.title,
              icon: topic.icon,
              text: snippet.replace(/\{\{.*?\}\}/g, ''),
              topicId: topic.id
            });
          }
        });
      });

      // Search glossary
      Object.entries(tutorialData.glossary).forEach(([term, def]) => {
        if (term.includes(query) || def.toLowerCase().includes(query)) {
          results.push({ topic: 'Glossary', icon: '📖', text: `${term}: ${def.substring(0, 80)}...`, topicId: null, term });
        }
      });

      if (results.length === 0) {
        resultsEl.innerHTML = '<div class="search-result-item"><span class="search-result-text">No results found</span></div>';
      } else {
        resultsEl.innerHTML = results.slice(0, 8).map(r => `
          <div class="search-result-item" data-topic-id="${r.topicId || ''}">
            <div class="search-result-topic">${r.icon} ${r.topic}</div>
            <div class="search-result-text">${highlightTerm(escapeHtml(r.text), query)}</div>
          </div>
        `).join('');

        resultsEl.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', () => {
            const topicId = item.dataset.topicId;
            if (topicId) selectTopic(topicId);
            searchInput.value = '';
            resultsEl.classList.remove('visible');
          });
        });
      }

      resultsEl.classList.add('visible');
    });

    // Close on blur
    searchInput.addEventListener('blur', () => {
      setTimeout(() => {
        if (resultsEl) resultsEl.classList.remove('visible');
      }, 200);
    });
  }

  function highlightTerm(text, term) {
    if (!term) return text;
    const regex = new RegExp(`(${escapeRegex(term)})`, 'gi');
    return text.replace(regex, '<mark>$1</mark>');
  }

  function escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  // ------------------------------------------------------------------
  // KEYBOARD SHORTCUTS
  // ------------------------------------------------------------------
  function setupKeyboard() {
    document.addEventListener('keydown', e => {
      // / to focus search
      if (e.key === '/' && document.activeElement !== searchInput) {
        e.preventDefault();
        searchInput.focus();
        return;
      }

      // Escape
      if (e.key === 'Escape') {
        searchInput.blur();
        closeMobileSidebar();
        return;
      }

      // Arrow keys for topic nav
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') {
        if (!activeTopic) return;
        const idx = tutorialData.topics.findIndex(t => t.id === activeTopic);
        if (e.key === 'ArrowLeft' && idx > 0) {
          selectTopic(tutorialData.topics[idx - 1].id);
        } else if (e.key === 'ArrowRight' && idx < tutorialData.topics.length - 1) {
          selectTopic(tutorialData.topics[idx + 1].id);
        }
      }
    });
  }

  // ------------------------------------------------------------------
  // MOBILE MENU
  // ------------------------------------------------------------------
  function setupMobileMenu() {
    menuToggle.addEventListener('click', () => {
      const isOpen = sidebar.classList.toggle('open');
      menuToggle.classList.toggle('active', isOpen);
      sidebarOverlay.classList.toggle('visible', isOpen);
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    sidebarOverlay.addEventListener('click', closeMobileSidebar);
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('open');
    menuToggle.classList.remove('active');
    sidebarOverlay.classList.remove('visible');
    document.body.style.overflow = '';
  }

  // ------------------------------------------------------------------
  // TOAST
  // ------------------------------------------------------------------
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(30px)';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ------------------------------------------------------------------
  // CONFETTI
  // ------------------------------------------------------------------
  function fireConfetti() {
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#8b5cf6', '#a78bfa', '#c084fc', '#e879f9', '#34d399']
      });
    }
  }

  // ------------------------------------------------------------------
  // HELPERS
  // ------------------------------------------------------------------
  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function escapeAttr(str) {
    if (!str) return '';
    return str.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // --- Go ---
  document.addEventListener('DOMContentLoaded', init);
})();
