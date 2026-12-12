
// =============================
// 基本設定
// =============================

const STORAGE_KEY = 'class-todo-items-v1';
const THEME_KEY = 'class-todo-theme-v1';

const THEMES = [
  'sky',
  'lavender',
  'peach',
  'sage',
  'mix'
];

const CATEGORIES = [
  '勉強',
  '学校',
  'プライベート',
  'その他'
];

const $ = selector => document.querySelector(selector);

// =============================
// HTML要素の取得
// =============================

// ToDo追加
const form = $('#todo-form');
const input = $('#todo-input');
const categoryInput = $('#todo-category');
const dateInput = $('#todo-date');

// ToDo一覧
const list = $('#todo-list');
const emptyMessage = $('#empty-message');

// 集計
const totalCount = $('#total-count');
const activeCount = $('#active-count');
const completedCount = $('#completed-count');
const resultLabel = $('#result-label');

// 絞り込み
const categoryTabs = $('#category-tabs');
const deadlineTabs = $('#deadline-tabs');
const sortSelect = $('#todo-sort');

// テーマ
const themeDialog = $('#theme-dialog');
const themeOpen = $('#theme-open');
const themeClose = $('#theme-close');

// カレンダー
const calendarGrid = $('#calendar-grid');
const calendarTitle = $('#calendar-title');
const calendarPrev = $('#calendar-prev');
const calendarNext = $('#calendar-next');
const calendarToday = $('#calendar-today');

// カレンダー予定追加
const calendarDialog = $('#calendar-dialog');
const calendarForm = $('#calendar-form');
const calendarInput = $('#calendar-input');
const calendarCategory = $('#calendar-category');
const calendarDate = $('#calendar-date');

// 選択日の予定
const calendarDayList = $('#calendar-day-list');
const selectedDateTitle = $('#selected-date-title');
const calendarEmpty = $('#calendar-empty');

// ToDo編集
const editDialog = $('#edit-dialog');
const editForm = $('#edit-form');
const editInput = $('#edit-input');
const editCategory = $('#edit-category');
const editDate = $('#edit-date');
const editDialogClose = $('#edit-dialog-close');

// メイン表示切り替え
const mainViewButtons =
  document.querySelectorAll('[data-main-view]');

const todoListPanel = $('.list-panel');
const calendarPanel = $('.calendar-panel');
const dailyPanel = $('#daily-panel');

// =============================
// アプリの状態
// =============================

let todos = loadTodos();

let selectedCategory = 'すべて';
let selectedDeadline = 'すべて';
let sortOrder = 'date';

let calendarView = 'month';
let calendarCursor = new Date();
let selectedDate = getToday();

let editingId = null;

// =============================
// 初期化
// =============================

applyTheme(loadTheme());

updateTabStates();
render();
changeCalendarView('month');
changeMainView('both');

// =============================
// 日付関連
// =============================

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  return `${y}-${m}-${d}`;
}

function getToday() {
  return toDateString(new Date());
}

function parseDate(value) {
  if (!value) return new Date();

  const [y, m, d] = value.split('-').map(Number);

  return new Date(y, m - 1, d, 12);
}

function formatDate(value) {
  if (!value) return '締め切りなし';

  const [y, m, d] = value.split('-');

  return `${Number(y)}年${Number(m)}月${Number(d)}日`;
}

// 月末の日付がずれないように月を移動する
function addMonthsSafely(date, amount) {
  const result = new Date(date);
  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + amount);

  const lastDay = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();

  result.setDate(Math.min(originalDay, lastDay));

  return result;
}

// =============================
// データ保存
// =============================

function createId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored
      .filter(item =>
        item &&
        typeof item === 'object' &&
        typeof item.text === 'string' &&
        item.text.trim()
      )
      .map(item => ({
        id: String(item.id || createId()),
        text: item.text.trim(),

        category: CATEGORIES.includes(item.category)
          ? item.category
          : 'その他',

        dueDate:
          typeof item.dueDate === 'string' &&
          /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
            ? item.dueDate
            : (
                typeof item.date === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(item.date)
                  ? item.date
                  : ''
              ),

        completed: Boolean(item.completed),
        createdAt: Number(item.createdAt) || Date.now()
      }));

  } catch (error) {
    console.error('データを読み込めませんでした。', error);
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(todos)
    );

    return true;

  } catch (error) {
    console.error('データを保存できませんでした。', error);

    alert(
      '保存できませんでした。ブラウザの保存容量を確認してください。'
    );

    return false;
  }
}

// 保存後に一覧とカレンダーを更新
function saveAndRender() {
  saveTodos();
  render();
  renderCalendar();
}

// =============================
// ToDo追加
// =============================

function addTodo(text, category, dueDate) {
  const todo = {
    id: createId(),
    text: text.trim(),
    category,
    dueDate,
    completed: false,
    createdAt: Date.now()
  };

  todos.push(todo);

  saveAndRender();

  return todo;
}

form.addEventListener('submit', event => {
  event.preventDefault();

  const text = input.value.trim();

  if (!text) {
    input.focus();
    return;
  }

  addTodo(
    text,
    categoryInput.value,
    dateInput.value
  );

  input.value = '';
  dateInput.value = '';

  selectedCategory = 'すべて';
  selectedDeadline = 'すべて';

  updateTabStates();
  render();

  input.focus();
});

// =============================
// ToDo編集
// =============================

function openEditDialog(id) {
  const todo = todos.find(item => item.id === id);

  if (!todo) return;

  editingId = id;

  editInput.value = todo.text;
  editCategory.value = todo.category;
  editDate.value = todo.dueDate;

  editDialog.showModal();
  editInput.focus();
}

editForm.addEventListener('submit', event => {
  event.preventDefault();

  const todo = todos.find(
    item => item.id === editingId
  );

  if (!todo) return;

  const text = editInput.value.trim();

  if (!text) {
    editInput.focus();
    return;
  }

  todo.text = text;
  todo.category = editCategory.value;
  todo.dueDate = editDate.value;

  selectedDate = todo.dueDate || selectedDate;

  if (todo.dueDate) {
    calendarCursor = parseDate(todo.dueDate);
  }

  editingId = null;

  editDialog.close();

  saveAndRender();
});

// 編集画面を閉じる
editDialogClose.addEventListener('click', () => {
  editingId = null;
  editDialog.close();
});

editDialog.addEventListener('click', event => {
  if (event.target === editDialog) {
    editingId = null;
    editDialog.close();
  }
});

// =============================
// ToDo削除・完了
// =============================

function toggleTodo(id, completed) {
  const todo = todos.find(item => item.id === id);

  if (!todo) return;

  todo.completed = completed;

  saveAndRender();
}

function deleteTodo(id) {
  const todo = todos.find(item => item.id === id);

  if (!todo) return;

  const shouldDelete = confirm(
    `「${todo.text}」を削除しますか？`
  );

  if (!shouldDelete) return;

  todos = todos.filter(
    item => item.id !== id
  );

  saveAndRender();
}

// =============================
// 絞り込み
// =============================

categoryTabs.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');

  if (!button) return;

  selectedCategory = button.dataset.category;

  updateTabStates();
  render();
});

deadlineTabs.addEventListener('click', event => {
  const button = event.target.closest('[data-deadline]');

  if (!button) return;

  selectedDeadline = button.dataset.deadline;

  updateTabStates();
  render();
});

sortSelect.addEventListener('change', () => {
  sortOrder = sortSelect.value;

  render();
});

// タブの選択状態を更新
function updateTabStates() {
  categoryTabs
    .querySelectorAll('[data-category]')
    .forEach(button => {
      const active =
        button.dataset.category === selectedCategory;

      button.classList.toggle('active', active);

      button.setAttribute(
        'aria-pressed',
        String(active)
      );
    });

  deadlineTabs
    .querySelectorAll('[data-deadline]')
    .forEach(button => {
      const active =
        button.dataset.deadline === selectedDeadline;

      button.classList.toggle('active', active);

      button.setAttribute(
        'aria-pressed',
        String(active)
      );
    });
}

// 締め切りによる絞り込み
function isDeadlineMatch(todo, today) {
  if (selectedDeadline === 'すべて') {
    return true;
  }

  if (selectedDeadline === 'none') {
    return !todo.dueDate;
  }

  if (!todo.dueDate) {
    return false;
  }

  switch (selectedDeadline) {
    case 'today':
      return todo.dueDate === today;

    case 'upcoming':
      return todo.dueDate > today;

    case 'overdue':
      return todo.dueDate < today && !todo.completed;

    default:
      return true;
  }
}

// =============================
// ToDo一覧表示
// =============================

function getDateClass(todo, today) {
  if (!todo.dueDate || todo.completed) {
    return '';
  }

  if (todo.dueDate < today) {
    return 'overdue';
  }

  if (todo.dueDate === today) {
    return 'today';
  }

  return '';
}

// ボタンを作成する共通関数
function createActionButton(label, className, callback) {
  const button = document.createElement('button');

  button.type = 'button';
  button.className = className;
  button.textContent = label;

  button.addEventListener('click', callback);

  return button;
}

// ToDo一覧を描画
function render() {
  list.replaceChildren();

  const today = getToday();

  // 集計
  const completed = todos.filter(
    todo => todo.completed
  ).length;

  totalCount.textContent = todos.length;
  activeCount.textContent = todos.length - completed;
  completedCount.textContent = completed;

  // 絞り込み
  let visibleTodos = todos.filter(todo => {
    const categoryMatch =
      selectedCategory === 'すべて' ||
      todo.category === selectedCategory;

    return (
      categoryMatch &&
      isDeadlineMatch(todo, today)
    );
  });

  // 並び替え
  if (sortOrder === 'date') {
    visibleTodos.sort((a, b) => {
      if (a.completed !== b.completed) {
        return Number(a.completed) - Number(b.completed);
      }

      if (!a.dueDate && !b.dueDate) {
        return b.createdAt - a.createdAt;
      }

      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;

      return a.dueDate.localeCompare(b.dueDate);
    });

  } else {
    visibleTodos.sort((a, b) =>
      b.createdAt - a.createdAt
    );
  }

  // 表示ラベル
  const categoryText =
    selectedCategory === 'すべて'
      ? 'すべてのToDo'
      : `${selectedCategory}のToDo`;

  const deadlineNames = {
    すべて: '',
    today: '・今日が締め切り',
    upcoming: '・これからが締め切り',
    overdue: '・期限切れ',
    none: '・締め切りなし'
  };

  resultLabel.replaceChildren();

  resultLabel.append(
    document.createTextNode(
      categoryText + deadlineNames[selectedDeadline]
    )
  );

  const count = document.createElement('span');

  count.textContent = `${visibleTodos.length}件`;

  resultLabel.append(count);

  // ToDoカードを作成
  visibleTodos.forEach(todo => {
    const item = document.createElement('li');

    item.className =
      `todo-item${todo.completed ? ' completed' : ''}`;

    // 完了チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.className = 'todo-check';
    check.checked = todo.completed;

    check.setAttribute(
      'aria-label',
      `${todo.text}を完了にする`
    );

    check.addEventListener('change', () => {
      toggleTodo(todo.id, check.checked);
    });

    // ToDoの内容
    const main = document.createElement('div');

    main.className = 'todo-main';

    const text = document.createElement('span');

    text.className = 'todo-text';
    text.textContent = todo.text;

    // カテゴリーと日付
    const meta = document.createElement('div');

    meta.className = 'todo-meta';

    const category = document.createElement('span');

    category.className = 'category-chip';
    category.textContent = todo.category;

    const date = document.createElement('span');

    date.className =
      `date-chip ${getDateClass(todo, today)}`;

    date.textContent = todo.dueDate
      ? `締切：${formatDate(todo.dueDate)}`
      : '締め切りなし';

    meta.append(category, date);
    main.append(text, meta);

    // 編集・削除ボタン
    const actions = document.createElement('div');

    actions.className = 'todo-actions';

    const editButton = createActionButton(
      '編集',
      'edit-button',
      () => openEditDialog(todo.id)
    );

    const deleteButton = createActionButton(
      '削除',
      'delete-button',
      () => deleteTodo(todo.id)
    );

    deleteButton.setAttribute(
      'aria-label',
      `${todo.text}を削除`
    );

    actions.append(editButton, deleteButton);

    item.append(check, main, actions);

    list.append(item);
  });

  // ToDoがないときの表示
  emptyMessage.classList.toggle(
    'visible',
    visibleTodos.length === 0
  );

  updateThemeButtons();
}

// =============================
// デザイン設定
// =============================

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);

    return THEMES.includes(saved)
      ? saved
      : 'sky';

  } catch {
    return 'sky';
  }
}

function applyTheme(theme) {
  const safeTheme = THEMES.includes(theme)
    ? theme
    : 'sky';

  document.body.dataset.theme = safeTheme;
}

// テーマボタンの状態を更新
function updateThemeButtons() {
  const currentTheme = document.body.dataset.theme;

  themeDialog
    .querySelectorAll('[data-theme-choice]')
    .forEach(button => {
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.themeChoice === currentTheme)
      );
    });
}

// テーマ設定を開く
themeOpen.addEventListener('click', () => {
  updateThemeButtons();
  themeDialog.showModal();
});

// テーマ設定を閉じる
themeClose.addEventListener('click', () => {
  themeDialog.close();
});

themeDialog.addEventListener('click', event => {
  if (event.target === themeDialog) {
    themeDialog.close();
  }
});

// テーマを選択
themeDialog
  .querySelectorAll('[data-theme-choice]')
  .forEach(button => {
    button.addEventListener('click', () => {
      const theme = button.dataset.themeChoice;

      applyTheme(theme);

      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        console.warn('テーマを保存できませんでした。');
      }

      updateThemeButtons();
    });
  });

// =============================
// カレンダー表示切り替え
// =============================

function changeCalendarView(view) {
  if (!['month', 'week'].includes(view)) {
    return;
  }

  calendarView = view;

  document
    .querySelectorAll('[data-view]')
    .forEach(button => {
      const active = button.dataset.view === view;

      button.classList.toggle('active', active);

      button.setAttribute(
        'aria-pressed',
        String(active)
      );
    });

  renderCalendar();
}

// 月表示・週表示ボタン
document
  .querySelectorAll('[data-view]')
  .forEach(button => {
    button.addEventListener('click', () => {
      changeCalendarView(button.dataset.view);
    });
  });

// =============================
// カレンダー移動
// =============================

calendarPrev.addEventListener('click', () => {
  moveCalendar(-1);
});

calendarNext.addEventListener('click', () => {
  moveCalendar(1);
});

// 今日に戻る
calendarToday.addEventListener('click', () => {
  calendarCursor = new Date();
  selectedDate = getToday();

  renderCalendar();
});

// 前後の月・週に移動
function moveCalendar(amount) {
  if (calendarView === 'month') {
    calendarCursor = addMonthsSafely(
      calendarCursor,
      amount
    );

  } else {
    const result = new Date(calendarCursor);

    result.setDate(
      result.getDate() + amount * 7
    );

    calendarCursor = result;
  }

  renderCalendar();
}

// =============================
// カレンダー描画
// =============================

function renderCalendar() {
  if (!calendarGrid) return;

  calendarGrid.replaceChildren();

  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();

  if (calendarView === 'month') {
    // 月表示
    calendarTitle.textContent =
      `${year}年${month + 1}月`;

    const firstDay = new Date(
      year,
      month,
      1
    ).getDay();

    const lastDate = new Date(
      year,
      month + 1,
      0
    ).getDate();

    const totalCells =
      Math.ceil((firstDay + lastDate) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      const date = new Date(
        year,
        month,
        i - firstDay + 1,
        12
      );

      createCalendarCell(
        date,
        date.getMonth() !== month
      );
    }

  } else {
    // 週表示
    const start = new Date(calendarCursor);

    start.setDate(
      start.getDate() - start.getDay()
    );

    const end = new Date(start);

    end.setDate(
      end.getDate() + 6
    );

    calendarTitle.textContent =
      `${start.getFullYear()}/${start.getMonth() + 1}/${start.getDate()} ～ ` +
      `${end.getFullYear()}/${end.getMonth() + 1}/${end.getDate()}`;

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);

      date.setDate(
        start.getDate() + i
      );

      createCalendarCell(date, false);
    }
  }

  renderSelectedDay();
}

// =============================
// カレンダーの日付セル
// =============================

function createCalendarCell(date, outsideMonth) {
  const dateString = toDateString(date);

  const cell = document.createElement('button');

  cell.type = 'button';
  cell.className = 'calendar-day';

  if (outsideMonth) {
    cell.classList.add('outside-month');
  }

  if (dateString === getToday()) {
    cell.classList.add('is-today');
  }

  if (dateString === selectedDate) {
    cell.classList.add('is-selected');
  }

  // 日付
  const number = document.createElement('span');

  number.className = 'calendar-day-number';
  number.textContent = date.getDate();

  cell.append(number);

  // その日のToDo
  const dayTodos = todos.filter(
    todo => todo.dueDate === dateString
  );

  if (dayTodos.length) {
    const marks = document.createElement('span');

    marks.className = 'calendar-marks';

    dayTodos.slice(0, 3).forEach(todo => {
      const mark = document.createElement('i');

      mark.className = todo.completed
        ? 'calendar-dot done'
        : 'calendar-dot';

      marks.append(mark);
    });

    cell.append(marks);

    const count = document.createElement('span');

    count.className = 'calendar-count';
    count.textContent = `${dayTodos.length}件`;

    cell.append(count);
  }

  cell.setAttribute(
    'aria-label',
    `${formatDate(dateString)}、${dayTodos.length}件`
  );

  cell.setAttribute(
    'aria-pressed',
    String(dateString === selectedDate)
  );

  // 日付を選択
  cell.addEventListener('click', () => {
    selectedDate = dateString;
    calendarCursor = new Date(date);

    renderCalendar();
  });

  calendarGrid.append(cell);
}

// =============================
// 選択日の予定表示
// =============================

function renderSelectedDay() {
  selectedDateTitle.textContent =
    formatDate(selectedDate);

  calendarDayList.replaceChildren();

  const dayTodos = todos.filter(
    todo => todo.dueDate === selectedDate
  );

  // 未完了を先に表示
  dayTodos.sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    return a.createdAt - b.createdAt;
  });

  dayTodos.forEach(todo => {
    const item = document.createElement('li');

    item.className = 'calendar-day-item';

    // 完了チェック
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.checked = todo.completed;

    check.setAttribute(
      'aria-label',
      `${todo.text}を完了にする`
    );

    check.addEventListener('change', () => {
      toggleTodo(todo.id, check.checked);
    });

    // ToDo内容
    const text = document.createElement('span');

    text.className = todo.completed
      ? 'calendar-task-text completed'
      : 'calendar-task-text';

    text.textContent = todo.text;

    // カテゴリー
    const category = document.createElement('small');

    category.textContent = todo.category;

    // 編集・削除
    const actions = document.createElement('div');

    actions.className = 'todo-actions';

    const editButton = createActionButton(
      '編集',
      'edit-button',
      () => openEditDialog(todo.id)
    );

    const removeButton = createActionButton(
      '削除',
      'delete-button',
      () => deleteTodo(todo.id)
    );

    actions.append(editButton, removeButton);

    item.append(
      check,
      text,
      category,
      actions
    );

    calendarDayList.append(item);
  });

  // 予定がない場合
  calendarEmpty.hidden = dayTodos.length !== 0;
}

// =============================
// カレンダーから予定追加
// =============================

$('#calendar-add-button').addEventListener('click', () => {
  calendarDate.value = selectedDate;

  calendarInput.value = '';
  calendarCategory.value = '勉強';

  calendarDialog.showModal();
  calendarInput.focus();
});

// 予定追加ダイアログを閉じる
$('#calendar-dialog-close').addEventListener('click', () => {
  calendarDialog.close();
});

calendarDialog.addEventListener('click', event => {
  if (event.target === calendarDialog) {
    calendarDialog.close();
  }
});

// 予定を追加
calendarForm.addEventListener('submit', event => {
  event.preventDefault();

  const text = calendarInput.value.trim();
  const date = calendarDate.value;

  if (!text || !date) {
    return;
  }

  addTodo(
    text,
    calendarCategory.value,
    date
  );

  selectedDate = date;
  calendarCursor = parseDate(date);

  calendarDialog.close();
  calendarForm.reset();

  renderCalendar();
});

// =============================
// メイン表示切り替え
// =============================

function changeMainView(view) {
  const allowedViews = [
    'both',
    'calendar',
    'list',
    'daily'
  ];

  if (!allowedViews.includes(view)) {
    return;
  }

  // ToDo一覧の表示・非表示
  todoListPanel.hidden =
    view === 'calendar' || view === 'daily';

  // カレンダーの表示・非表示
  calendarPanel.hidden =
    view === 'list' || view === 'daily';

  // 今日だけリストの表示・非表示
  if (dailyPanel) {
    dailyPanel.hidden = view !== 'daily';
  }

  // ボタンの選択状態を更新
  mainViewButtons.forEach(button => {
    const active =
      button.dataset.mainView === view;

    button.classList.toggle('active', active);

    button.setAttribute(
      'aria-pressed',
      String(active)
    );
  });

  // 必要な画面だけ再描画
  if (view !== 'list' && view !== 'daily') {
    renderCalendar();
  }

  if (view === 'daily') {
    renderDailyList();
  }
}

// 表示切り替えボタンのクリック
mainViewButtons.forEach(button => {
  button.addEventListener('click', () => {
    changeMainView(button.dataset.mainView);
  });
});

// =============================
// タイマー・ストップウォッチ
// =============================

// HTML要素
const timerWidget = $('#timer-widget');
const timerPanel = $('#timer-panel');
const timerDragHandle = $('#timer-drag-handle');

const timerOpenButton = $('#timer-open');
const timerCollapseButton = $('#timer-collapse');
const timerCloseButton = $('#timer-close');
const timerMini = $('#timer-mini');
const timerMiniDisplay = $('#timer-mini-display');

const timerTabs = document.querySelectorAll('[data-timer-tab]');

const timerView = $('#timer-view');
const stopwatchView = $('#stopwatch-view');

const timerClockArea = $('.timer-clock-area');
const timerDisplay = $('#timer-display');
const timerStatus = $('#timer-status');
const timerTimeup = $('#timer-timeup');

const timerHoursInput = $('#timer-hours');
const timerMinutesInput = $('#timer-minutes');
const timerSecondsInput = $('#timer-seconds');

const timerStartButton = $('#timer-start');
const timerPauseButton = $('#timer-pause');
const timerResetButton = $('#timer-reset');

const stopwatchDisplay = $('#stopwatch-display');
const stopwatchStatus = $('#stopwatch-status');

const stopwatchStartButton = $('#stopwatch-start');
const stopwatchPauseButton = $('#stopwatch-pause');
const stopwatchResetButton = $('#stopwatch-reset');

// タイマーの状態
let timerMode = 'timer';

let timerRemainingMs = 25 * 60 * 1000;
let timerEndAt = null;
let timerRunning = false;

// ストップウォッチの状態
let stopwatchElapsedMs = 0;
let stopwatchStartedAt = null;
let stopwatchRunning = false;

// 共通更新処理
let clockInterval = null;

// 終了メッセージ用
let timeupTimeout = null;

// ドラッグ用
let dragState = null;

// =============================
// 時間表示のフォーマット
// =============================

function formatTimerTime(milliseconds) {
  const totalSeconds = Math.max(
    0,
    Math.ceil(milliseconds / 1000)
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return (
      `${hours}:` +
      `${String(minutes).padStart(2, '0')}:` +
      `${String(seconds).padStart(2, '0')}`
    );
  }

  return (
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')}`
  );
}

function formatStopwatchTime(milliseconds) {
  const totalTenths = Math.floor(milliseconds / 100);

  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return (
      `${hours}:` +
      `${String(minutes).padStart(2, '0')}:` +
      `${String(seconds).padStart(2, '0')}.` +
      tenths
    );
  }

  return (
    `${String(minutes).padStart(2, '0')}:` +
    `${String(seconds).padStart(2, '0')}.` +
    tenths
  );
}

// =============================
// タイマーの時間計算
// =============================

function getInputDuration() {
  const hours = Math.max(
    0,
    Math.min(99, Number(timerHoursInput.value) || 0)
  );

  const minutes = Math.max(
    0,
    Math.min(59, Number(timerMinutesInput.value) || 0)
  );

  const seconds = Math.max(
    0,
    Math.min(59, Number(timerSecondsInput.value) || 0)
  );

  timerHoursInput.value = hours;
  timerMinutesInput.value = minutes;
  timerSecondsInput.value = seconds;

  return (
    hours * 3600000 +
    minutes * 60000 +
    seconds * 1000
  );
}

function setTimerDuration(milliseconds) {
  if (timerRunning) return;

  timerRemainingMs = Math.max(0, milliseconds);

  const totalSeconds = Math.floor(
    timerRemainingMs / 1000
  );

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(
    (totalSeconds % 3600) / 60
  );
  const seconds = totalSeconds % 60;

  timerHoursInput.value = hours;
  timerMinutesInput.value = minutes;
  timerSecondsInput.value = seconds;

  clearTimerCompletion();

  updateTimerDisplay();
}

// =============================
// タイマー表示更新
// =============================

function updateTimerDisplay() {
  if (!timerDisplay) return;

  if (timerRunning && timerEndAt !== null) {
    timerRemainingMs = Math.max(
      0,
      timerEndAt - Date.now()
    );
  }

  timerDisplay.textContent =
    formatTimerTime(timerRemainingMs);

  if (timerRunning) {
    timerStatus.textContent = 'COUNTING...';
  } else if (timerRemainingMs === 0) {
    timerStatus.textContent = 'TIME UP';
  } else {
    timerStatus.textContent = 'READY';
  }

  updateMiniDisplay();
  updateTimerButtons();
}

// =============================
// ストップウォッチ表示更新
// =============================

function getStopwatchElapsed() {
  if (!stopwatchRunning || stopwatchStartedAt === null) {
    return stopwatchElapsedMs;
  }

  return (
    stopwatchElapsedMs +
    Date.now() -
    stopwatchStartedAt
  );
}

function updateStopwatchDisplay() {
  if (!stopwatchDisplay) return;

  const elapsed = getStopwatchElapsed();

  stopwatchDisplay.textContent =
    formatStopwatchTime(elapsed);

  if (stopwatchRunning) {
    stopwatchStatus.textContent = 'RUNNING...';
  } else if (elapsed > 0) {
    stopwatchStatus.textContent = 'PAUSED';
  } else {
    stopwatchStatus.textContent = 'READY';
  }

  updateMiniDisplay();
  updateStopwatchButtons();
}

// =============================
// ミニ表示
// =============================

function updateMiniDisplay() {
  if (!timerMiniDisplay) return;

  if (timerMode === 'timer') {
    timerMiniDisplay.textContent =
      formatTimerTime(timerRemainingMs);
  } else {
    timerMiniDisplay.textContent =
      formatStopwatchTime(getStopwatchElapsed());
  }
}

function hasClockActivity() {
  if (timerMode === 'timer') {
    return timerRunning || timerRemainingMs > 0;
  }

  return stopwatchRunning || stopwatchElapsedMs > 0;
}

// =============================
// ボタン状態の更新
// =============================

function updateTimerButtons() {
  if (!timerStartButton) return;

  timerStartButton.disabled = timerRunning;
  timerPauseButton.disabled = !timerRunning;

  timerResetButton.disabled =
    !timerRunning && timerRemainingMs === 0;
}

function updateStopwatchButtons() {
  if (!stopwatchStartButton) return;

  stopwatchStartButton.disabled = stopwatchRunning;
  stopwatchPauseButton.disabled = !stopwatchRunning;

  stopwatchResetButton.disabled =
    !stopwatchRunning && stopwatchElapsedMs === 0;
}

function updateModeButtons() {
  timerTabs.forEach(button => {
    const active = button.dataset.timerTab === timerMode;

    button.classList.toggle('active', active);

    button.setAttribute(
      'aria-pressed',
      String(active)
    );
  });

  timerView.hidden = timerMode !== 'timer';
  stopwatchView.hidden = timerMode !== 'stopwatch';

  updateMiniDisplay();
}

// =============================
// 共通タイマー更新
// =============================

function startClockInterval() {
  if (clockInterval !== null) {
    clearInterval(clockInterval);
  }

  clockInterval = setInterval(() => {
    if (timerRunning) {
      const remaining = timerEndAt - Date.now();

      if (remaining <= 0) {
        finishTimer();
      } else {
        updateTimerDisplay();
      }
    }

    if (stopwatchRunning) {
      updateStopwatchDisplay();
    }
  }, 50);
}

function stopClockIntervalIfIdle() {
  if (timerRunning || stopwatchRunning) {
    return;
  }

  if (clockInterval !== null) {
    clearInterval(clockInterval);
    clockInterval = null;
  }
}

// =============================
// タイマー開始
// =============================

function startTimer() {
  if (timerRunning) return;

  if (stopwatchRunning) return;

  if (timerRemainingMs <= 0) {
    timerRemainingMs = getInputDuration();
  }

  if (timerRemainingMs <= 0) {
    timerStatus.textContent = 'SET A TIME';
    timerDisplay.textContent = '00:00';
    return;
  }

  clearTimerCompletion();

  timerEndAt = Date.now() + timerRemainingMs;
  timerRunning = true;

  timerClockArea?.classList.add('is-running');

  updateTimerDisplay();
  startClockInterval();
}

// =============================
// タイマー一時停止
// =============================

function pauseTimer() {
  if (!timerRunning) return;

  timerRemainingMs = Math.max(
    0,
    timerEndAt - Date.now()
  );

  timerRunning = false;
  timerEndAt = null;

  timerClockArea?.classList.remove('is-running');

  updateTimerDisplay();
  stopClockIntervalIfIdle();
}

// =============================
// タイマーリセット
// =============================

function resetTimer() {
  timerRunning = false;
  timerEndAt = null;

  timerRemainingMs = getInputDuration();

  clearTimerCompletion();

  timerClockArea?.classList.remove('is-running');

  updateTimerDisplay();
  stopClockIntervalIfIdle();
}

// =============================
// タイマー終了
// =============================

function finishTimer() {
  timerRunning = false;
  timerEndAt = null;
  timerRemainingMs = 0;

  timerClockArea?.classList.remove('is-running');
  timerClockArea?.classList.add('is-complete');

  openTimerPanel();

  if (timerTimeup) {
    timerTimeup.hidden = false;
  }

  updateTimerDisplay();

  clearTimeout(timeupTimeout);

  timeupTimeout = setTimeout(() => {
    timerClockArea?.classList.remove('is-complete');

    if (timerTimeup) {
      timerTimeup.hidden = true;
    }
  }, 4000);

  stopClockIntervalIfIdle();
}

// =============================
// 完了演出のリセット
// =============================

function clearTimerCompletion() {
  clearTimeout(timeupTimeout);

  timerClockArea?.classList.remove(
    'is-complete',
    'is-running'
  );

  if (timerTimeup) {
    timerTimeup.hidden = true;
  }
}

// =============================
// ストップウォッチ開始
// =============================

function startStopwatch() {
  if (stopwatchRunning) return;

  if (timerRunning) return;

  stopwatchStartedAt = Date.now();
  stopwatchRunning = true;

  updateStopwatchDisplay();
  startClockInterval();
}

// =============================
// ストップウォッチ一時停止
// =============================

function pauseStopwatch() {
  if (!stopwatchRunning) return;

  stopwatchElapsedMs = getStopwatchElapsed();

  stopwatchRunning = false;
  stopwatchStartedAt = null;

  updateStopwatchDisplay();
  stopClockIntervalIfIdle();
}

// =============================
// ストップウォッチリセット
// =============================

function resetStopwatch() {
  stopwatchRunning = false;
  stopwatchElapsedMs = 0;
  stopwatchStartedAt = null;

  updateStopwatchDisplay();
  stopClockIntervalIfIdle();
}

// =============================
// モード切り替え
// =============================

function switchTimerMode(mode) {
  if (!['timer', 'stopwatch'].includes(mode)) {
    return;
  }

  if (timerRunning || stopwatchRunning) {
    return;
  }

  timerMode = mode;

  updateModeButtons();

  if (timerMode === 'timer') {
    updateTimerDisplay();
  } else {
    updateStopwatchDisplay();
  }
}

timerTabs.forEach(button => {
  button.addEventListener('click', () => {
    switchTimerMode(button.dataset.timerTab);
  });
});

// =============================
// プリセット
// =============================

document
  .querySelectorAll('[data-minutes]')
  .forEach(button => {
    button.addEventListener('click', () => {
      if (timerRunning) return;

      const minutes = Number(button.dataset.minutes);

      if (!Number.isFinite(minutes) || minutes <= 0) {
        return;
      }

      switchTimerMode('timer');

      setTimerDuration(minutes * 60000);
    });
  });

// =============================
// 時間入力の変更
// =============================

[
  timerHoursInput,
  timerMinutesInput,
  timerSecondsInput
].forEach(element => {
  if (!element) return;

  element.addEventListener('input', () => {
    if (timerRunning) return;

    timerRemainingMs = getInputDuration();

    clearTimerCompletion();

    updateTimerDisplay();
  });
});

// =============================
// タイマーボタン
// =============================

timerStartButton?.addEventListener('click', startTimer);
timerPauseButton?.addEventListener('click', pauseTimer);
timerResetButton?.addEventListener('click', resetTimer);

// =============================
// ストップウォッチボタン
// =============================

stopwatchStartButton?.addEventListener(
  'click',
  startStopwatch
);

stopwatchPauseButton?.addEventListener(
  'click',
  pauseStopwatch
);

stopwatchResetButton?.addEventListener(
  'click',
  resetStopwatch
);

// =============================
// タイマーパネルの開閉
// =============================

function openTimerPanel() {
  if (!timerWidget) return;

  timerWidget.hidden = false;

  timerWidget.classList.remove('is-collapsed');

  timerWidget.classList.add('is-expanded');

  timerWidget.classList.remove('is-active');

  updateMiniDisplay();
}

function collapseTimerPanel() {
  if (!timerWidget) return;

  timerWidget.classList.remove('is-expanded');

  timerWidget.classList.add('is-collapsed');

  if (hasClockActivity()) {
    timerWidget.classList.add('is-active');
  } else {
    timerWidget.classList.remove('is-active');
  }

  updateMiniDisplay();
}

// ヘッダーのタイマー起動ボタン
timerOpenButton?.addEventListener('click', () => {
  openTimerPanel();
});

// 折りたたみボタン
timerCollapseButton?.addEventListener('click', () => {
  collapseTimerPanel();
});

// 閉じるボタン
timerCloseButton?.addEventListener('click', () => {
  collapseTimerPanel();
});

// ミニ表示を押すと再び開く
timerMini?.addEventListener('click', () => {
  openTimerPanel();
});

// =============================
// タイマー位置のドラッグ移動
// =============================

if (timerDragHandle && timerWidget) {
  timerDragHandle.addEventListener('pointerdown', event => {
    if (event.target.closest('button')) {
      return;
    }

    if (event.button !== 0 && event.pointerType === 'mouse') {
      return;
    }

    const rect = timerWidget.getBoundingClientRect();

    dragState = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: rect.left,
      startTop: rect.top
    };

    timerWidget.classList.add('is-dragging');

    timerDragHandle.setPointerCapture(event.pointerId);
  });

  timerDragHandle.addEventListener('pointermove', event => {
    if (!dragState) return;

    if (event.pointerId !== dragState.pointerId) {
      return;
    }

    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;

    const width = timerWidget.offsetWidth;
    const height = timerWidget.offsetHeight;

    const maxLeft = Math.max(
      0,
      window.innerWidth - width
    );

    const maxTop = Math.max(
      0,
      window.innerHeight - height
    );

    const left = Math.min(
      maxLeft,
      Math.max(0, dragState.startLeft + deltaX)
    );

    const top = Math.min(
      maxTop,
      Math.max(0, dragState.startTop + deltaY)
    );

    timerWidget.style.left = `${left}px`;
    timerWidget.style.top = `${top}px`;

    timerWidget.style.right = 'auto';
    timerWidget.style.bottom = 'auto';
  });

  function finishTimerDrag(event) {
    if (!dragState) return;

    if (
      event.pointerId !== undefined &&
      event.pointerId !== dragState.pointerId
    ) {
      return;
    }

    dragState = null;

    timerWidget.classList.remove('is-dragging');
  }

  timerDragHandle.addEventListener(
    'pointerup',
    finishTimerDrag
  );

  timerDragHandle.addEventListener(
    'pointercancel',
    finishTimerDrag
  );
}

// =============================
// 画面サイズ変更時の位置調整
// =============================

window.addEventListener('resize', () => {
  if (!timerWidget || timerWidget.hidden) return;

  const rect = timerWidget.getBoundingClientRect();

  const left = Math.min(
    Math.max(0, rect.left),
    Math.max(0, window.innerWidth - rect.width)
  );

  const top = Math.min(
    Math.max(0, rect.top),
    Math.max(0, window.innerHeight - rect.height)
  );

  timerWidget.style.left = `${left}px`;
  timerWidget.style.top = `${top}px`;
  timerWidget.style.right = 'auto';
  timerWidget.style.bottom = 'auto';
});

// =============================
// タブ切り替え時の時間更新
// =============================

document.addEventListener('visibilitychange', () => {
  if (timerRunning) {
    if (timerEndAt <= Date.now()) {
      finishTimer();
    } else {
      updateTimerDisplay();
    }
  }

  if (stopwatchRunning) {
    updateStopwatchDisplay();
  }
});

// =============================
// タイマー初期化
// =============================

function initializeTimer() {
  if (!timerWidget) return;

  timerRemainingMs = 25 * 60 * 1000;

  timerMode = 'timer';

  timerRunning = false;
  timerEndAt = null;

  stopwatchRunning = false;
  stopwatchElapsedMs = 0;
  stopwatchStartedAt = null;

  if (timerHoursInput) {
    timerHoursInput.value = 0;
  }

  if (timerMinutesInput) {
    timerMinutesInput.value = 25;
  }

  if (timerSecondsInput) {
    timerSecondsInput.value = 0;
  }

  if (timerTimeup) {
    timerTimeup.hidden = true;
  }

  timerWidget.hidden = true;

  timerWidget.classList.remove(
    'is-active',
    'is-expanded',
    'is-collapsed',
    'is-dragging'
  );

  updateModeButtons();
  updateTimerDisplay();
  updateStopwatchDisplay();
}

// 初期化
initializeTimer();

// =============================
// キーボード操作
// =============================

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    editingId = null;
  }
});

// ==================================================
// 今日だけのやることリスト
// ==================================================

const DAILY_STORAGE_KEY = 'class-todo-daily-items-v1';
const DAILY_LAST_DATE_KEY = 'class-todo-daily-last-date-v1';

// HTML要素
const dailyForm = $('#daily-form');
const dailyInput = $('#daily-input');
const dailyList = $('#daily-list');
const dailyEmptyMessage = $('#daily-empty-message');

const dailyDateLabel = $('#daily-date-label');
const dailyDateTitle = $('#daily-date-title');
const dailyDateSubtitle = $('#daily-date-subtitle');

const dailyPrevButton = $('#daily-prev-day');
const dailyNextButton = $('#daily-next-day');
const dailyBackTodayButton = $('#daily-back-today');

const dailyProgressText = $('#daily-progress-text');
const dailyProgressTrack = $('#daily-progress-track');
const dailyProgressBar = $('#daily-progress-bar');

const dailyTaskCount = $('#daily-task-count');
const dailyAddArea = $('#daily-add-area');

// 表示中の日付
let dailySelectedDate = getToday();

// データ
let dailyHistory = loadDailyHistory();

// =============================
// 日付処理
// =============================

function moveDailyDate(dateString, amount) {
  const date = parseDate(dateString);

  date.setDate(date.getDate() + amount);

  return toDateString(date);
}

function isValidDailyDate(value) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(parseDate(value).getTime()) &&
    toDateString(parseDate(value)) === value
  );
}

// =============================
// データ読み込み
// =============================

function loadDailyHistory() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(DAILY_STORAGE_KEY) || '{}'
    );

    if (
      !stored ||
      typeof stored !== 'object' ||
      Array.isArray(stored)
    ) {
      return {};
    }

    const result = {};

    Object.entries(stored).forEach(([date, tasks]) => {
      if (!isValidDailyDate(date) || !Array.isArray(tasks)) {
        return;
      }

      result[date] = tasks
        .filter(task =>
          task &&
          typeof task === 'object' &&
          typeof task.text === 'string' &&
          task.text.trim()
        )
        .map(task => ({
          id: String(task.id || createId()),
          originId: String(task.originId || task.id || createId()),
          text: task.text.trim(),
          completed: Boolean(task.completed),
          createdAt: Number(task.createdAt) || Date.now(),
          carriedFrom: isValidDailyDate(task.carriedFrom)
            ? task.carriedFrom
            : null
        }));
    });

    return result;

  } catch (error) {
    console.error(
      '今日だけリストを読み込めませんでした。',
      error
    );

    return {};
  }
}

// =============================
// データ保存
// =============================

function saveDailyHistory() {
  try {
    localStorage.setItem(
      DAILY_STORAGE_KEY,
      JSON.stringify(dailyHistory)
    );

    return true;

  } catch (error) {
    console.error(
      '今日だけリストを保存できませんでした。',
      error
    );

    alert(
      '今日だけリストを保存できませんでした。ブラウザの保存容量を確認してください。'
    );

    return false;
  }
}

function saveDailyLastDate(date) {
  try {
    localStorage.setItem(
      DAILY_LAST_DATE_KEY,
      date
    );

    return true;

  } catch (error) {
    console.error(
      '日付情報を保存できませんでした。',
      error
    );

    return false;
  }
}

// =============================
// 日付が変わったときの引き継ぎ
// =============================

function processDailyRollover() {
  const today = getToday();

  let lastDate = null;

  try {
    lastDate = localStorage.getItem(
      DAILY_LAST_DATE_KEY
    );
  } catch (error) {
    console.warn('日付情報を読み込めませんでした。');
  }

  // 初回利用時
  if (!isValidDailyDate(lastDate)) {
    saveDailyLastDate(today);

    if (!dailyHistory[today]) {
      dailyHistory[today] = [];
    }

    saveDailyHistory();

    return;
  }

  // 保存日が今日より未来なら修正
  if (lastDate > today) {
    saveDailyLastDate(today);
    return;
  }

  // 日付が変わっていなければ終了
  if (lastDate === today) {
    if (!dailyHistory[today]) {
      dailyHistory[today] = [];
      saveDailyHistory();
    }

    return;
  }

  // 前回起動日から今日まで、1日ずつ処理
  let currentDate = lastDate;

  while (currentDate < today) {
    const nextDate = moveDailyDate(currentDate, 1);

    const previousTasks = dailyHistory[currentDate] || [];

    if (!dailyHistory[nextDate]) {
      dailyHistory[nextDate] = [];
    }

    const nextTasks = dailyHistory[nextDate];

    // 未完了のタスクだけを引き継ぐ
    previousTasks.forEach(task => {
      if (task.completed) {
        return;
      }

      const originId = task.originId || task.id;

      // 同じタスクが重複して引き継がれないようにする
      const alreadyExists = nextTasks.some(
        nextTask => nextTask.originId === originId
      );

      if (alreadyExists) {
        return;
      }

      nextTasks.push({
        id: createId(),
        originId,
        text: task.text,
        completed: false,
        createdAt: Date.now(),
        carriedFrom: currentDate
      });
    });

    currentDate = nextDate;
  }

  saveDailyHistory();
  saveDailyLastDate(today);
}

// =============================
// 今日だけリストの追加
// =============================

dailyForm?.addEventListener('submit', event => {
  event.preventDefault();

  const text = dailyInput.value.trim();

  if (!text) {
    dailyInput.focus();
    return;
  }

  // 過去の日付には追加できない
  if (dailySelectedDate !== getToday()) {
    return;
  }

  if (!dailyHistory[dailySelectedDate]) {
    dailyHistory[dailySelectedDate] = [];
  }

  dailyHistory[dailySelectedDate].push({
    id: createId(),
    originId: createId(),
    text,
    completed: false,
    createdAt: Date.now(),
    carriedFrom: null
  });

  if (!saveDailyHistory()) {
    dailyHistory[dailySelectedDate].pop();
    return;
  }

  dailyInput.value = '';

  renderDailyList();

  dailyInput.focus();
});

// =============================
// タスクの完了状態変更
// =============================

function toggleDailyTask(id, completed) {
  // 過去の履歴は変更できない
  if (dailySelectedDate !== getToday()) {
    return;
  }

  const tasks = dailyHistory[dailySelectedDate] || [];

  const task = tasks.find(item => item.id === id);

  if (!task) return;

  task.completed = completed;

  if (!saveDailyHistory()) {
    task.completed = !completed;
    return;
  }

  renderDailyList();
}

// =============================
// タスク削除
// =============================

function deleteDailyTask(id) {
  // 過去の履歴は変更できない
  if (dailySelectedDate !== getToday()) {
    return;
  }

  const tasks = dailyHistory[dailySelectedDate] || [];

  const task = tasks.find(item => item.id === id);

  if (!task) return;

  const shouldDelete = confirm(
    `「${task.text}」を削除しますか？`
  );

  if (!shouldDelete) return;

  dailyHistory[dailySelectedDate] = tasks.filter(
    item => item.id !== id
  );

  saveDailyHistory();

  renderDailyList();
}

// =============================
// 日付移動
// =============================

dailyPrevButton?.addEventListener('click', () => {
  dailySelectedDate = moveDailyDate(
    dailySelectedDate,
    -1
  );

  renderDailyList();
});

dailyNextButton?.addEventListener('click', () => {
  const today = getToday();

  if (dailySelectedDate >= today) {
    return;
  }

  dailySelectedDate = moveDailyDate(
    dailySelectedDate,
    1
  );

  renderDailyList();
});

dailyBackTodayButton?.addEventListener('click', () => {
  dailySelectedDate = getToday();

  renderDailyList();
});

// =============================
// 今日だけリスト描画
// =============================

function renderDailyList() {
  if (!dailyList) return;

  const today = getToday();

  const isToday = dailySelectedDate === today;
  const isFuture = dailySelectedDate > today;

  const tasks = dailyHistory[dailySelectedDate] || [];

  dailyList.replaceChildren();

  // 日付表示
  if (isToday) {
    dailyDateLabel.textContent = "TODAY'S TASKS";
    dailyDateTitle.textContent = '今日のやること';
    dailyDateSubtitle.textContent = '今日のタスクを整理しよう。';

  } else {
    dailyDateLabel.textContent = 'DAILY HISTORY';
    dailyDateTitle.textContent = formatDate(dailySelectedDate);
    dailyDateSubtitle.textContent = '過去の日付の履歴を表示しています。';
  }

  // 未来の日付には移動できない
  dailyNextButton.disabled =
    dailySelectedDate >= today;

  // 今日に戻るボタン
  dailyBackTodayButton.hidden = isToday;

  // 過去の日付は追加できない
  dailyAddArea.hidden = !isToday;

  // 完了数
  const completed = tasks.filter(
    task => task.completed
  ).length;

  const total = tasks.length;

  const percentage = total === 0
    ? 0
    : Math.round((completed / total) * 100);

  dailyProgressText.textContent =
    `${completed} / ${total} 完了`;

  dailyProgressBar.style.width =
    `${percentage}%`;

  dailyProgressTrack.setAttribute(
    'aria-valuenow',
    String(percentage)
  );

  dailyTaskCount.textContent = `${total}件`;

  // タスクを未完了優先で表示
  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    return a.createdAt - b.createdAt;
  });

  sortedTasks.forEach(task => {
    const item = document.createElement('li');

    item.className =
      `daily-task-item${task.completed ? ' completed' : ''}`;

    if (task.carriedFrom) {
      item.classList.add('is-carried');
    }

    // チェックボックス
    const check = document.createElement('input');

    check.type = 'checkbox';
    check.className = 'daily-task-check';
    check.checked = task.completed;
    check.disabled = !isToday;

    check.setAttribute(
      'aria-label',
      `${task.text}を完了にする`
    );

    check.addEventListener('change', () => {
      toggleDailyTask(task.id, check.checked);
    });

    // タスク内容
    const content = document.createElement('div');

    content.className = 'daily-task-content';

    const text = document.createElement('span');

    text.className = 'daily-task-text';
    text.textContent = task.text;

    content.append(text);

    // 引き継ぎ表示
    if (task.carriedFrom) {
      const carried = document.createElement('small');

      carried.className = 'daily-carried-label';
      carried.textContent = '前日からの引き継ぎ';

      content.append(carried);
    }

    // 削除ボタン
    const actions = document.createElement('div');

    actions.className = 'daily-task-actions';

    if (isToday) {
      const deleteButton = createActionButton(
        '削除',
        'delete-button',
        () => deleteDailyTask(task.id)
      );

      actions.append(deleteButton);
    }

    item.append(check, content, actions);

    dailyList.append(item);
  });

  // 空のとき
  dailyEmptyMessage.hidden = tasks.length !== 0;

  if (isFuture) {
    dailyDateSubtitle.textContent =
      '未来の日付は表示できません。';
  }
}

// =============================
// 今日だけリスト初期化
// =============================

function initializeDailyList() {
  processDailyRollover();

  dailySelectedDate = getToday();

  renderDailyList();
}

initializeDailyList();

