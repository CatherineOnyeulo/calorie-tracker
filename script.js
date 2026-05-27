/* ========================================
   CaloriFlow — Application Logic
   ======================================== */

(function () {
  'use strict';

  // ==================== Constants ====================
  const STORAGE_KEYS = {
    ENTRIES: 'caloriflow_entries',
    SETTINGS: 'caloriflow_settings',
  };

  const MEAL_ICONS = {
    breakfast: '🌅',
    lunch: '☀️',
    dinner: '🌙',
    snack: '🍿',
  };

  const MEAL_LABELS = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snack: 'Snack',
  };

  const DEFAULT_SETTINGS = {
    dailyGoal: 2000,
    username: '',
  };

  const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // ==================== State ====================
  let currentDate = getTodayString();
  let settings = loadSettings();

  // ==================== Utility Functions ====================

  /** Return YYYY-MM-DD for today */
  function getTodayString() {
    return dateToString(new Date());
  }

  /** Convert a Date object to YYYY-MM-DD */
  function dateToString(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /** Parse YYYY-MM-DD to Date */
  function parseDate(str) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  /** Format date for display */
  function formatDateDisplay(dateStr) {
    const d = parseDate(dateStr);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /** Get label like "Today", "Yesterday", or the weekday */
  function getDateLabel(dateStr) {
    const today = getTodayString();
    if (dateStr === today) return 'Today';
    const d = parseDate(dateStr);
    const todayDate = parseDate(today);
    const diffDays = Math.round((todayDate - d) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) return 'Yesterday';
    if (diffDays === -1) return 'Tomorrow';
    return d.toLocaleDateString('en-US', { weekday: 'long' });
  }

  /** Generate a unique ID */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  /** Get current time as HH:MM */
  function getCurrentTime() {
    const now = new Date();
    return now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  }

  // ==================== Storage ====================

  function loadAllEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAllEntries(allEntries) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(allEntries));
  }

  function getEntriesForDate(dateStr) {
    const all = loadAllEntries();
    return all[dateStr] || [];
  }

  function saveEntriesForDate(dateStr, entries) {
    const all = loadAllEntries();
    if (entries.length === 0) {
      delete all[dateStr];
    } else {
      all[dateStr] = entries;
    }
    saveAllEntries(all);
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings(s) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(s));
  }

  // ==================== DOM References ====================

  const $id = (id) => document.getElementById(id);

  const dom = {
    // Date nav
    dateLabel: $id('date-label'),
    dateFull: $id('date-full'),
    btnPrevDay: $id('btn-prev-day'),
    btnNextDay: $id('btn-next-day'),

    // Summary
    ringFill: $id('ring-fill'),
    ringCalories: $id('ring-calories'),
    statGoal: $id('stat-goal'),
    statRemaining: $id('stat-remaining'),
    statEntries: $id('stat-entries'),
    progressRing: $id('progress-ring'),

    // Macros
    macroBreakfast: $id('macro-breakfast'),
    macroLunch: $id('macro-lunch'),
    macroDinner: $id('macro-dinner'),
    macroSnack: $id('macro-snack'),
    barBreakfast: $id('bar-breakfast'),
    barLunch: $id('bar-lunch'),
    barDinner: $id('bar-dinner'),
    barSnack: $id('bar-snack'),

    // Entries
    entriesList: $id('entries-list'),
    emptyState: $id('empty-state'),
    entriesSection: $id('entries-section'),

    // Add entry
    btnAddEntry: $id('btn-add-entry'),
    modalAdd: $id('modal-add'),
    btnCloseAdd: $id('btn-close-add'),
    formAddEntry: $id('form-add-entry'),
    inputFoodName: $id('input-food-name'),
    inputCalories: $id('input-calories'),
    selectMeal: $id('select-meal'),
    inputNotes: $id('input-notes'),

    // Settings
    btnSettings: $id('btn-settings'),
    modalSettings: $id('modal-settings'),
    btnCloseSettings: $id('btn-close-settings'),
    formSettings: $id('form-settings'),
    inputGoal: $id('input-goal'),
    inputUsername: $id('input-username'),
    btnClearAllData: $id('btn-clear-all-data'),

    // Weekly
    weeklyChart: $id('weekly-chart'),

    // Toast
    toastContainer: $id('toast-container'),
  };

  // ==================== SVG Gradient ====================

  function injectRingGradient() {
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const grad = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    grad.setAttribute('id', 'ring-gradient');
    grad.setAttribute('x1', '0%');
    grad.setAttribute('y1', '0%');
    grad.setAttribute('x2', '100%');
    grad.setAttribute('y2', '100%');

    const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop1.setAttribute('offset', '0%');
    stop1.setAttribute('stop-color', '#6c63ff');

    const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop2.setAttribute('offset', '50%');
    stop2.setAttribute('stop-color', '#8b5cf6');

    const stop3 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
    stop3.setAttribute('offset', '100%');
    stop3.setAttribute('stop-color', '#00d4aa');

    grad.appendChild(stop1);
    grad.appendChild(stop2);
    grad.appendChild(stop3);
    defs.appendChild(grad);
    dom.progressRing.insertBefore(defs, dom.progressRing.firstChild);
  }

  // ==================== Rendering ====================

  function renderAll() {
    renderDateNav();
    renderSummary();
    renderMacros();
    renderEntries();
    renderWeeklyChart();
  }

  function renderDateNav() {
    dom.dateLabel.textContent = getDateLabel(currentDate);
    dom.dateFull.textContent = formatDateDisplay(currentDate);

    // Section title
    const sectionTitle = dom.entriesSection.querySelector('.section-title');
    if (sectionTitle) {
      const label = getDateLabel(currentDate);
      sectionTitle.textContent = label === 'Today' ? "Today's Log" : `${label}'s Log`;
    }
  }

  function renderSummary() {
    const entries = getEntriesForDate(currentDate);
    const totalCals = entries.reduce((sum, e) => sum + e.calories, 0);
    const goal = settings.dailyGoal;
    const remaining = Math.max(goal - totalCals, 0);

    // Animate calorie counter
    animateNumber(dom.ringCalories, totalCals);
    dom.statGoal.textContent = goal.toLocaleString();
    dom.statRemaining.textContent = remaining.toLocaleString();
    dom.statEntries.textContent = entries.length;

    // Color remaining based on status
    if (totalCals > goal) {
      dom.statRemaining.style.color = '#ff6b6b';
      dom.statRemaining.textContent = '+' + (totalCals - goal).toLocaleString();
    } else {
      dom.statRemaining.style.color = '';
    }

    // Ring progress
    const circumference = 2 * Math.PI * 85; // ~534.07
    const pct = Math.min(totalCals / goal, 1.2);
    const offset = circumference - (pct * circumference);
    dom.ringFill.style.strokeDashoffset = Math.max(offset, 0);

    // Change ring color when over goal
    if (totalCals > goal) {
      dom.ringFill.style.stroke = '#ff6b6b';
      dom.ringFill.style.filter = 'drop-shadow(0 0 8px rgba(255, 107, 107, 0.4))';
    } else {
      dom.ringFill.style.stroke = '';
      dom.ringFill.style.filter = '';
    }
  }

  function animateNumber(el, target) {
    const current = parseInt(el.textContent.replace(/,/g, '')) || 0;
    if (current === target) return;

    const duration = 600;
    const startTime = performance.now();

    function step(time) {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = Math.round(current + (target - current) * eased);
      el.textContent = value.toLocaleString();
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }
    requestAnimationFrame(step);
  }

  function renderMacros() {
    const entries = getEntriesForDate(currentDate);
    const totals = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
    entries.forEach((e) => {
      totals[e.meal] = (totals[e.meal] || 0) + e.calories;
    });

    const goal = settings.dailyGoal;

    dom.macroBreakfast.textContent = totals.breakfast;
    dom.macroLunch.textContent = totals.lunch;
    dom.macroDinner.textContent = totals.dinner;
    dom.macroSnack.textContent = totals.snack;

    // Bars (percentage of daily goal)
    dom.barBreakfast.style.width = Math.min((totals.breakfast / goal) * 100, 100) + '%';
    dom.barLunch.style.width = Math.min((totals.lunch / goal) * 100, 100) + '%';
    dom.barDinner.style.width = Math.min((totals.dinner / goal) * 100, 100) + '%';
    dom.barSnack.style.width = Math.min((totals.snack / goal) * 100, 100) + '%';
  }

  function renderEntries() {
    const entries = getEntriesForDate(currentDate);
    dom.entriesList.innerHTML = '';

    if (entries.length === 0) {
      dom.emptyState.classList.add('visible');
      return;
    }

    dom.emptyState.classList.remove('visible');

    // Sort by time added (newest first)
    const sorted = [...entries].reverse();

    sorted.forEach((entry, i) => {
      const card = document.createElement('div');
      card.className = 'entry-card';
      card.style.animationDelay = `${i * 0.05}s`;

      const mealBadgeClass = `badge-${entry.meal}`;

      card.innerHTML = `
        <div class="entry-meal-badge ${mealBadgeClass}">${MEAL_ICONS[entry.meal] || '🍽️'}</div>
        <div class="entry-info">
          <div class="entry-name">${escapeHtml(entry.name)}</div>
          ${entry.notes ? `<div class="entry-notes">${escapeHtml(entry.notes)}</div>` : ''}
          <div class="entry-meta">
            <span>${MEAL_LABELS[entry.meal]}</span>
            <span>•</span>
            <span>${entry.time || ''}</span>
          </div>
        </div>
        <span class="entry-calories">${entry.calories}<span class="entry-cal-unit"> cal</span></span>
        <button class="btn-delete-entry" data-id="${entry.id}" aria-label="Delete entry" title="Delete">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
        </button>
      `;

      dom.entriesList.appendChild(card);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderWeeklyChart() {
    dom.weeklyChart.innerHTML = '';
    const today = parseDate(getTodayString());
    const todayStr = getTodayString();
    const goal = settings.dailyGoal;
    const allEntries = loadAllEntries();

    // Collect 7 days (past 6 + today)
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dStr = dateToString(d);
      const entries = allEntries[dStr] || [];
      const total = entries.reduce((sum, e) => sum + e.calories, 0);
      days.push({ date: dStr, day: DAYS_SHORT[d.getDay()], total, isToday: dStr === todayStr });
    }

    const maxVal = Math.max(goal, ...days.map((d) => d.total));

    days.forEach((dayData) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'weekly-bar-wrapper' + (dayData.isToday ? ' is-today' : '');

      const heightPct = maxVal > 0 ? (dayData.total / maxVal) * 100 : 0;

      let barClass = 'under';
      if (dayData.isToday) barClass = 'today';
      else if (dayData.total > goal) barClass = 'over';

      wrapper.innerHTML = `
        <span class="weekly-bar-cals">${dayData.total > 0 ? dayData.total : ''}</span>
        <div class="weekly-bar-track">
          <div class="weekly-bar-fill ${barClass}" style="height: ${heightPct}%"></div>
        </div>
        <span class="weekly-bar-day">${dayData.day}</span>
      `;

      dom.weeklyChart.appendChild(wrapper);
    });
  }

  // ==================== Actions ====================

  function addEntry(name, calories, meal, notes) {
    const entries = getEntriesForDate(currentDate);
    const entry = {
      id: generateId(),
      name: name.trim(),
      calories: parseInt(calories, 10),
      meal,
      notes: notes ? notes.trim() : '',
      time: getCurrentTime(),
    };
    entries.push(entry);
    saveEntriesForDate(currentDate, entries);
    renderAll();
    showToast(`Added "${entry.name}" — ${entry.calories} cal`, 'success');
  }

  function deleteEntry(entryId) {
    let entries = getEntriesForDate(currentDate);
    const entry = entries.find((e) => e.id === entryId);
    entries = entries.filter((e) => e.id !== entryId);
    saveEntriesForDate(currentDate, entries);
    renderAll();
    if (entry) {
      showToast(`Removed "${entry.name}"`, 'info');
    }
  }

  function navigateDate(offset) {
    const d = parseDate(currentDate);
    d.setDate(d.getDate() + offset);
    currentDate = dateToString(d);
    renderAll();
  }

  // ==================== Toast ====================

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('removing');
      toast.addEventListener('animationend', () => toast.remove());
    }, 2800);
  }

  // ==================== Modal ====================

  function openModal(modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    // Focus first input
    setTimeout(() => {
      const firstInput = modal.querySelector('input, select');
      if (firstInput) firstInput.focus();
    }, 300);
  }

  function closeModal(modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ==================== Event Listeners ====================

  function bindEvents() {
    // Date navigation
    dom.btnPrevDay.addEventListener('click', () => navigateDate(-1));
    dom.btnNextDay.addEventListener('click', () => navigateDate(1));

    // Add entry modal
    dom.btnAddEntry.addEventListener('click', () => {
      dom.formAddEntry.reset();
      // Auto-select meal based on time of day
      const hour = new Date().getHours();
      let defaultMeal = 'snack';
      if (hour >= 5 && hour < 11) defaultMeal = 'breakfast';
      else if (hour >= 11 && hour < 15) defaultMeal = 'lunch';
      else if (hour >= 15 && hour < 21) defaultMeal = 'dinner';
      dom.selectMeal.value = defaultMeal;
      openModal(dom.modalAdd);
    });

    dom.btnCloseAdd.addEventListener('click', () => closeModal(dom.modalAdd));

    dom.formAddEntry.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = dom.inputFoodName.value;
      const cals = dom.inputCalories.value;
      const meal = dom.selectMeal.value;
      const notes = dom.inputNotes.value;

      if (!name || !cals) return;

      addEntry(name, cals, meal, notes);
      closeModal(dom.modalAdd);
      dom.formAddEntry.reset();
    });

    // Settings modal
    dom.btnSettings.addEventListener('click', () => {
      dom.inputGoal.value = settings.dailyGoal;
      dom.inputUsername.value = settings.username || '';
      openModal(dom.modalSettings);
    });

    dom.btnCloseSettings.addEventListener('click', () => closeModal(dom.modalSettings));

    dom.formSettings.addEventListener('submit', (e) => {
      e.preventDefault();
      const goal = parseInt(dom.inputGoal.value, 10);
      const username = dom.inputUsername.value.trim();

      if (!goal || goal < 500 || goal > 10000) {
        showToast('Goal must be between 500 and 10,000', 'error');
        return;
      }

      settings.dailyGoal = goal;
      settings.username = username;
      saveSettings(settings);
      closeModal(dom.modalSettings);
      renderAll();
      showToast('Settings saved', 'success');
    });

    // Clear all data
    dom.btnClearAllData.addEventListener('click', () => {
      if (confirm('Are you sure you want to delete ALL data? This cannot be undone.')) {
        localStorage.removeItem(STORAGE_KEYS.ENTRIES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        settings = { ...DEFAULT_SETTINGS };
        currentDate = getTodayString();
        renderAll();
        closeModal(dom.modalSettings);
        showToast('All data cleared', 'info');
      }
    });

    // Delete entry (event delegation)
    dom.entriesList.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-delete-entry');
      if (!btn) return;
      const id = btn.dataset.id;
      if (id) deleteEntry(id);
    });

    // Close modals on backdrop click
    [dom.modalAdd, dom.modalSettings].forEach((modal) => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal(modal);
      });
    });

    // Keyboard: Escape to close modals, arrow keys for date nav
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.modalAdd.classList.contains('active')) closeModal(dom.modalAdd);
        if (dom.modalSettings.classList.contains('active')) closeModal(dom.modalSettings);
      }
      // Arrow keys for date nav (only when no modal open and no input focused)
      const anyModalOpen =
        dom.modalAdd.classList.contains('active') ||
        dom.modalSettings.classList.contains('active');
      const isInputFocused = ['INPUT', 'SELECT', 'TEXTAREA'].includes(
        document.activeElement.tagName
      );
      if (!anyModalOpen && !isInputFocused) {
        if (e.key === 'ArrowLeft') navigateDate(-1);
        if (e.key === 'ArrowRight') navigateDate(1);
      }
    });
  }

  // ==================== Init ====================

  function init() {
    injectRingGradient();
    bindEvents();
    renderAll();
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
