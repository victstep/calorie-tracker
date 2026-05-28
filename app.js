/* ================================================
   CalorieFlow — Application Logic
   ================================================ */

(function () {
  'use strict';

  // ——— Constants ———
  const STORAGE_KEYS = {
    ENTRIES: 'calorieflow_entries',
    GOAL: 'calorieflow_goal',
  };

  const DEFAULT_GOAL = 2000;
  const CIRCUMFERENCE = 2 * Math.PI * 85; // ~534.07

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

  // ——— DOM References ———
  const dom = {
    // Progress
    progressFill: document.getElementById('progress-fill'),
    caloriesConsumed: document.getElementById('calories-consumed'),
    caloriesRemaining: document.getElementById('calories-remaining'),
    caloriesGoalDisplay: document.getElementById('calories-goal-display'),

    // Meal stats
    breakfastCal: document.getElementById('breakfast-cal'),
    lunchCal: document.getElementById('lunch-cal'),
    dinnerCal: document.getElementById('dinner-cal'),
    snackCal: document.getElementById('snack-cal'),

    // Form
    foodForm: document.getElementById('food-form'),
    foodName: document.getElementById('food-name'),
    foodCalories: document.getElementById('food-calories'),
    foodMeal: document.getElementById('food-meal'),

    // Food log
    foodLog: document.getElementById('food-log'),
    foodLogEmpty: document.getElementById('food-log-empty'),
    btnClearAll: document.getElementById('btn-clear-all'),

    // Weekly chart
    weeklyChart: document.getElementById('weekly-chart'),

    // Header
    headerDate: document.getElementById('header-date'),

    // Settings modal
    btnSettings: document.getElementById('btn-settings'),
    modalOverlay: document.getElementById('modal-overlay'),
    modalSettings: document.getElementById('modal-settings'),
    btnModalClose: document.getElementById('btn-modal-close'),
    goalInput: document.getElementById('goal-input'),
    btnSaveGoal: document.getElementById('btn-save-goal'),
    btnResetData: document.getElementById('btn-reset-data'),

    // Toast
    toast: document.getElementById('toast'),
    toastIcon: document.getElementById('toast-icon'),
    toastMessage: document.getElementById('toast-message'),
  };

  // ——— State ———
  let entries = [];
  let dailyGoal = DEFAULT_GOAL;

  // ——— Utility Functions ———

  /** Get today's date string in YYYY-MM-DD format */
  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** Get a date key offset by N days from today */
  function getDateKey(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** Format a date key into a short day name */
  function getDayLabel(dateKey) {
    const d = new Date(dateKey + 'T00:00:00');
    return d.toLocaleDateString('en-US', { weekday: 'short' });
  }

  /** Format the current date for the header */
  function formatHeaderDate() {
    const now = new Date();
    return now.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }

  /** Format time from a timestamp */
  function formatTime(timestamp) {
    const d = new Date(timestamp);
    return d.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  }

  /** Generate a unique ID */
  function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
  }

  /** Animate a number from start to end */
  function animateNumber(element, start, end, duration) {
    const startTime = performance.now();
    const diff = end - start;

    function step(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + diff * eased);
      element.textContent = current.toLocaleString();
      if (progress < 1) {
        requestAnimationFrame(step);
      }
    }

    requestAnimationFrame(step);
  }

  // ——— Storage ———

  function loadData() {
    try {
      const storedEntries = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      entries = storedEntries ? JSON.parse(storedEntries) : [];
    } catch (e) {
      entries = [];
    }

    try {
      const storedGoal = localStorage.getItem(STORAGE_KEYS.GOAL);
      dailyGoal = storedGoal ? parseInt(storedGoal, 10) : DEFAULT_GOAL;
    } catch (e) {
      dailyGoal = DEFAULT_GOAL;
    }
  }

  function saveEntries() {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  }

  function saveGoal() {
    localStorage.setItem(STORAGE_KEYS.GOAL, dailyGoal.toString());
  }

  // ——— Data Helpers ———

  function getTodayEntries() {
    const today = getTodayKey();
    return entries.filter((e) => e.date === today);
  }

  function getEntriesByDate(dateKey) {
    return entries.filter((e) => e.date === dateKey);
  }

  function getTotalCalories(entryList) {
    return entryList.reduce((sum, e) => sum + e.calories, 0);
  }

  function getMealCalories(entryList, mealType) {
    return entryList.filter((e) => e.meal === mealType).reduce((sum, e) => sum + e.calories, 0);
  }

  // ——— UI Updates ———

  function updateProgressRing() {
    const todayEntries = getTodayEntries();
    const consumed = getTotalCalories(todayEntries);
    const remaining = Math.max(0, dailyGoal - consumed);
    const percentage = Math.min(consumed / dailyGoal, 1);
    const offset = CIRCUMFERENCE - percentage * CIRCUMFERENCE;
    const isOver = consumed > dailyGoal;

    // Update ring
    dom.progressFill.style.strokeDasharray = CIRCUMFERENCE;
    dom.progressFill.style.strokeDashoffset = offset;

    // Toggle over-goal state
    if (isOver) {
      dom.progressFill.classList.add('over-goal');
      dom.caloriesConsumed.classList.add('over-goal');
    } else {
      dom.progressFill.classList.remove('over-goal');
      dom.caloriesConsumed.classList.remove('over-goal');
    }

    // Animate numbers
    const prevConsumed = parseInt(dom.caloriesConsumed.textContent.replace(/,/g, ''), 10) || 0;
    animateNumber(dom.caloriesConsumed, prevConsumed, consumed, 600);

    const prevRemaining = parseInt(dom.caloriesRemaining.textContent.replace(/,/g, ''), 10) || 0;
    animateNumber(dom.caloriesRemaining, prevRemaining, remaining, 600);

    dom.caloriesGoalDisplay.textContent = dailyGoal.toLocaleString();
  }

  function updateMealStats() {
    const todayEntries = getTodayEntries();

    const prevBreakfast = parseInt(dom.breakfastCal.textContent.replace(/,/g, ''), 10) || 0;
    const prevLunch = parseInt(dom.lunchCal.textContent.replace(/,/g, ''), 10) || 0;
    const prevDinner = parseInt(dom.dinnerCal.textContent.replace(/,/g, ''), 10) || 0;
    const prevSnack = parseInt(dom.snackCal.textContent.replace(/,/g, ''), 10) || 0;

    animateNumber(dom.breakfastCal, prevBreakfast, getMealCalories(todayEntries, 'breakfast'), 500);
    animateNumber(dom.lunchCal, prevLunch, getMealCalories(todayEntries, 'lunch'), 500);
    animateNumber(dom.dinnerCal, prevDinner, getMealCalories(todayEntries, 'dinner'), 500);
    animateNumber(dom.snackCal, prevSnack, getMealCalories(todayEntries, 'snack'), 500);
  }

  function renderFoodLog() {
    const todayEntries = getTodayEntries();

    // Sort by time, newest first
    todayEntries.sort((a, b) => b.timestamp - a.timestamp);

    // Toggle empty state
    if (todayEntries.length === 0) {
      dom.foodLogEmpty.classList.remove('hidden');
      dom.foodLog.innerHTML = '';
      return;
    }

    dom.foodLogEmpty.classList.add('hidden');

    dom.foodLog.innerHTML = todayEntries
      .map(
        (entry, index) => `
      <li class="food-log__item" data-id="${entry.id}" style="animation-delay: ${index * 0.05}s">
        <span class="food-log__meal-icon">${MEAL_ICONS[entry.meal] || '🍽️'}</span>
        <div class="food-log__details">
          <div class="food-log__name">${escapeHtml(entry.name)}</div>
          <div class="food-log__meta">${MEAL_LABELS[entry.meal] || entry.meal} · ${formatTime(entry.timestamp)}</div>
        </div>
        <span class="food-log__calories">${entry.calories.toLocaleString()} cal</span>
        <button class="food-log__delete" data-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}" title="Remove entry">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </li>
    `
      )
      .join('');
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function renderWeeklyChart() {
    const days = [];
    const todayKey = getTodayKey();

    for (let i = -6; i <= 0; i++) {
      const dateKey = getDateKey(i);
      const dayEntries = getEntriesByDate(dateKey);
      const total = getTotalCalories(dayEntries);
      days.push({
        dateKey,
        label: getDayLabel(dateKey),
        total,
        isToday: dateKey === todayKey,
      });
    }

    const maxCal = Math.max(dailyGoal, ...days.map((d) => d.total), 1);

    dom.weeklyChart.innerHTML = days
      .map((day) => {
        const heightPercent = (day.total / maxCal) * 100;
        const isOver = day.total > dailyGoal;
        return `
        <div class="chart__bar-group">
          <div class="chart__bar-wrapper">
            <div class="chart__bar ${day.isToday ? 'today' : ''} ${isOver ? 'over-goal' : ''}"
                 style="height: ${Math.max(heightPercent, 2)}%">
              <span class="chart__bar-tooltip">${day.total.toLocaleString()} cal</span>
            </div>
          </div>
          <span class="chart__label ${day.isToday ? 'today' : ''}">${day.label}</span>
        </div>
      `;
      })
      .join('');
  }

  function refreshUI() {
    updateProgressRing();
    updateMealStats();
    renderFoodLog();
    renderWeeklyChart();
  }

  // ——— Toast ———

  let toastTimeout = null;

  function showToast(message, icon, duration) {
    icon = icon || '✅';
    duration = duration || 2500;

    if (toastTimeout) {
      clearTimeout(toastTimeout);
      dom.toast.classList.remove('show');
    }

    dom.toastIcon.textContent = icon;
    dom.toastMessage.textContent = message;

    // Force reflow before showing
    void dom.toast.offsetHeight;
    dom.toast.classList.add('show');

    toastTimeout = setTimeout(function () {
      dom.toast.classList.remove('show');
      toastTimeout = null;
    }, duration);
  }

  // ——— Event Handlers ———

  // Add food entry
  dom.foodForm.addEventListener('submit', function (e) {
    e.preventDefault();

    const name = dom.foodName.value.trim();
    const calories = parseInt(dom.foodCalories.value, 10);
    const meal = dom.foodMeal.value;

    if (!name || !calories || !meal) {
      dom.foodForm.classList.add('shake');
      setTimeout(function () {
        dom.foodForm.classList.remove('shake');
      }, 500);
      showToast('Please fill in all fields', '⚠️');
      return;
    }

    if (calories < 1 || calories > 10000) {
      showToast('Calories must be between 1 and 10,000', '⚠️');
      return;
    }

    const entry = {
      id: generateId(),
      name: name,
      calories: calories,
      meal: meal,
      date: getTodayKey(),
      timestamp: Date.now(),
    };

    entries.push(entry);
    saveEntries();
    refreshUI();

    // Reset form
    dom.foodForm.reset();
    dom.foodName.focus();

    showToast(`${name} added — ${calories} cal`, '🔥');
  });

  // Delete food entry (event delegation)
  dom.foodLog.addEventListener('click', function (e) {
    const deleteBtn = e.target.closest('.food-log__delete');
    if (!deleteBtn) return;

    const id = deleteBtn.dataset.id;
    const item = deleteBtn.closest('.food-log__item');

    // Animate removal
    item.classList.add('removing');

    setTimeout(function () {
      const entry = entries.find(function (e) {
        return e.id === id;
      });
      entries = entries.filter(function (e) {
        return e.id !== id;
      });
      saveEntries();
      refreshUI();

      if (entry) {
        showToast(`${entry.name} removed`, '🗑️');
      }
    }, 350);
  });

  // Clear all today's entries
  dom.btnClearAll.addEventListener('click', function () {
    const todayEntries = getTodayEntries();
    if (todayEntries.length === 0) {
      showToast('No entries to clear', '📋');
      return;
    }

    if (!confirm('Clear all entries for today? This cannot be undone.')) return;

    const today = getTodayKey();
    entries = entries.filter(function (e) {
      return e.date !== today;
    });
    saveEntries();
    refreshUI();
    showToast('Today\'s entries cleared', '🗑️');
  });

  // ——— Settings Modal ———

  function openModal() {
    dom.goalInput.value = dailyGoal;
    dom.modalOverlay.classList.add('active');
    dom.goalInput.focus();
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    dom.modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  dom.btnSettings.addEventListener('click', openModal);
  dom.btnModalClose.addEventListener('click', closeModal);

  dom.modalOverlay.addEventListener('click', function (e) {
    if (e.target === dom.modalOverlay) closeModal();
  });

  // Close modal on Escape
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dom.modalOverlay.classList.contains('active')) {
      closeModal();
    }
  });

  // Save goal
  dom.btnSaveGoal.addEventListener('click', function () {
    const newGoal = parseInt(dom.goalInput.value, 10);

    if (!newGoal || newGoal < 500 || newGoal > 10000) {
      showToast('Goal must be between 500 and 10,000', '⚠️');
      return;
    }

    dailyGoal = newGoal;
    saveGoal();
    refreshUI();
    closeModal();
    showToast(`Daily goal set to ${dailyGoal.toLocaleString()} cal`, '🎯');
  });

  // Reset all data
  dom.btnResetData.addEventListener('click', function () {
    if (!confirm('Reset ALL data? This will delete all your entries and settings. This cannot be undone.')) return;

    entries = [];
    dailyGoal = DEFAULT_GOAL;
    localStorage.removeItem(STORAGE_KEYS.ENTRIES);
    localStorage.removeItem(STORAGE_KEYS.GOAL);
    refreshUI();
    closeModal();
    showToast('All data has been reset', '♻️');
  });

  // Save goal on Enter key in goal input
  dom.goalInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      dom.btnSaveGoal.click();
    }
  });

  // ——— Init ———

  function init() {
    // Set header date
    dom.headerDate.textContent = formatHeaderDate();

    // Load persisted data
    loadData();

    // Render everything
    refreshUI();
  }

  init();
})();
