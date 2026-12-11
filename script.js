
const STORAGE_KEY = 'class-todo-items-v1';
const THEME_KEY = 'class-todo-theme-v1';
const THEMES = ['sky', 'lavender', 'peach', 'sage', 'mix'];

const $ = (selector) => document.querySelector(selector);

const form = $('#todo-form');
const input = $('#todo-input');
const categoryInput = $('#todo-category');
const dateInput = $('#todo-date');
const list = $('#todo-list');
const emptyMessage = $('#empty-message');

const totalCount = $('#total-count');
const activeCount = $('#active-count');
const completedCount = $('#completed-count');
const resultLabel = $('#result-label');

const categoryTabs = $('#category-tabs');
const deadlineTabs = $('#deadline-tabs');
const sortSelect = $('#todo-sort');

const themeDialog = $('#theme-dialog');
const themeOpen = $('#theme-open');
const themeClose = $('#theme-close');

const calendarGrid = $('#calendar-grid');
const calendarTitle = $('#calendar-title');
const calendarPrev = $('#calendar-prev');
const calendarNext = $('#calendar-next');
const calendarToday = $('#calendar-today');

const calendarDialog = $('#calendar-dialog');
const calendarForm = $('#calendar-form');
const calendarInput = $('#calendar-input');
const calendarCategory = $('#calendar-category');
const calendarDate = $('#calendar-date');

const calendarDayList = $('#calendar-day-list');
const selectedDateTitle = $('#selected-date-title');
const calendarEmpty = $('#calendar-empty');

let todos = loadTodos();

let selectedCategory = 'すべて';
let selectedDeadline = 'すべて';
let sortOrder = 'date';

let calendarView = 'month';
let calendarCursor = new Date();
let selectedDate = toDateString(new Date());

applyTheme(loadTheme());
updateTabStates();
render();
renderCalendar();

// -----------------------------
// 基本機能
// -----------------------------

function createId() {
  if (window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function toDateString(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getToday() {
  return toDateString(new Date());
}

function loadTodos() {
  try {
    const stored = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || '[]'
    );

    if (!Array.isArray(stored)) return [];

    return stored
      .filter(item => item && typeof item === 'object')
      .map(item => ({
        id: item.id || createId(),
        text: typeof item.text === 'string' ? item.text : '',
        category: [
          '勉強', '学校', 'プライベート', 'その他'
        ].includes(item.category) ? item.category : 'その他',
        dueDate: typeof item.dueDate === 'string'
          ? item.dueDate
          : (typeof item.date === 'string' ? item.date : ''),
        completed: Boolean(item.completed),
        createdAt: Number(item.createdAt) || 0
      }));
  } catch {
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    console.warn('ToDoを保存できませんでした。');
  }
}

function saveAndRender() {
  saveTodos();
  render();
  renderCalendar();
}

function addTodo(text, category, dueDate) {
  todos.push({
    id: createId(),
    text: text.trim(),
    category,
    dueDate,
    completed: false,
    createdAt: Date.now()
  });

  saveAndRender();
}

// -----------------------------
// ToDo追加
// -----------------------------

form.addEventListener('submit', event => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  addTodo(text, categoryInput.value, dateInput.value);

  input.value = '';
  dateInput.value = '';

  selectedCategory = 'すべて';
  selectedDeadline = 'すべて';

  updateTabStates();
  render();
  input.focus();
});

// -----------------------------
// 絞り込み
// -----------------------------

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

function updateTabStates() {
  categoryTabs.querySelectorAll('[data-category]').forEach(button => {
    const active = button.dataset.category === selectedCategory;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  deadlineTabs.querySelectorAll('[data-deadline]').forEach(button => {
    const active = button.dataset.deadline === selectedDeadline;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function isDeadlineMatch(todo, today) {
  if (selectedDeadline === 'すべて') return true;
  if (selectedDeadline === 'none') return !todo.dueDate;
  if (!todo.dueDate) return false;

  if (selectedDeadline === 'today') {
    return todo.dueDate === today;
  }

  if (selectedDeadline === 'upcoming') {
    return todo.dueDate > today;
  }

  if (selectedDeadline === 'overdue') {
    return todo.dueDate < today && !todo.completed;
  }

  return true;
}

// -----------------------------
// ToDo一覧表示
// -----------------------------

function render() {
  list.replaceChildren();

  const today = getToday();

  const completed = todos.filter(todo => todo.completed).length;

  totalCount.textContent = todos.length;
  activeCount.textContent = todos.length - completed;
  completedCount.textContent = completed;

  let visibleTodos = todos.filter(todo => {
    const categoryMatch =
      selectedCategory === 'すべて' ||
      todo.category === selectedCategory;

    return categoryMatch && isDeadlineMatch(todo, today);
  });

  if (sortOrder === 'date') {
    visibleTodos.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) {
        return b.createdAt - a.createdAt;
      }
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  } else {
    visibleTodos.sort((a, b) => b.createdAt - a.createdAt);
  }

  const categoryText = selectedCategory === 'すべて'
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
      categoryText + (deadlineNames[selectedDeadline] || '')
    )
  );

  const count = document.createElement('span');
  count.textContent = `${visibleTodos.length}件`;
  resultLabel.append(count);

  visibleTodos.forEach(todo => {
    const item = document.createElement('li');
    item.className = `todo-item${todo.completed ? ' completed' : ''}`;

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'todo-check';
    check.checked = todo.completed;
    check.setAttribute('aria-label', `${todo.text}を完了にする`);

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    const main = document.createElement('div');
    main.className = 'todo-main';

    const text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;

    const meta = document.createElement('div');
    meta.className = 'todo-meta';

    const category = document.createElement('span');
    category.className = 'category-chip';
    category.textContent = todo.category;

    const date = document.createElement('span');
    date.className = `date-chip ${getDateClass(todo, today)}`;
    date.textContent = todo.dueDate
      ? `締切：${formatDate(todo.dueDate)}`
      : '締め切りなし';

    meta.append(category, date);
    main.append(text, meta);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';
    deleteButton.setAttribute('aria-label', `${todo.text}を削除`);

    deleteButton.addEventListener('click', () => {
      if (!confirm(`「${todo.text}」を削除しますか？`)) return;

      todos = todos.filter(itemTodo => itemTodo.id !== todo.id);
      saveAndRender();
    });

    item.append(check, main, deleteButton);
    list.append(item);
  });

  emptyMessage.classList.toggle(
    'visible',
    visibleTodos.length === 0
  );

  updateThemeButtons();
}

function formatDate(dateString) {
  if (!dateString) return '締め切りなし';

  const [year, month, day] = dateString.split('-').map(Number);
  return `${year}年${month}月${day}日`;
}

function getDateClass(todo, today) {
  if (!todo.dueDate || todo.completed) return '';
  if (todo.dueDate < today) return 'overdue';
  if (todo.dueDate === today) return 'today';
  return '';
}

// -----------------------------
// デザイン設定
// -----------------------------

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEMES.includes(saved) ? saved : 'sky';
  } catch {
    return 'sky';
  }
}

function applyTheme(theme) {
  const safeTheme = THEMES.includes(theme) ? theme : 'sky';
  document.body.dataset.theme = safeTheme;
}

function updateThemeButtons() {
  const currentTheme = document.body.dataset.theme;

  themeDialog.querySelectorAll('[data-theme-choice]').forEach(button => {
    button.setAttribute(
      'aria-pressed',
      String(button.dataset.themeChoice === currentTheme)
    );
  });
}

themeOpen.addEventListener('click', () => {
  updateThemeButtons();
  themeDialog.showModal();
});

themeClose.addEventListener('click', () => themeDialog.close());

themeDialog.addEventListener('click', event => {
  if (event.target === themeDialog) themeDialog.close();
});

themeDialog.querySelectorAll('[data-theme-choice]').forEach(button => {
  button.addEventListener('click', () => {
    const theme = button.dataset.themeChoice;

    applyTheme(theme);

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}

    updateThemeButtons();
  });
});

// -----------------------------
// カレンダー
// -----------------------------

function changeCalendarView(view) {
  calendarView = view;

  document.querySelectorAll('[data-view]').forEach(button => {
    const active = button.dataset.view === view;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  renderCalendar();
}

document.querySelectorAll('[data-view]').forEach(button => {
  button.addEventListener('click', () => {
    changeCalendarView(button.dataset.view);
  });
});

calendarPrev.addEventListener('click', () => {
  moveCalendar(-1);
});

calendarNext.addEventListener('click', () => {
  moveCalendar(1);
});

calendarToday.addEventListener('click', () => {
  calendarCursor = new Date();
  selectedDate = getToday();
  renderCalendar();
});

function moveCalendar(amount) {
  if (calendarView === 'month') {
    calendarCursor.setMonth(
      calendarCursor.getMonth() + amount
    );
  } else {
    calendarCursor.setDate(
      calendarCursor.getDate() + amount * 7
    );
  }

  renderCalendar();
}

function renderCalendar() {
  if (!calendarGrid) return;

  calendarGrid.replaceChildren();

  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();

  if (calendarView === 'month') {
    calendarTitle.textContent = `${year}年${month + 1}月`;

    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();

    const previousLastDate =
      new Date(year, month, 0).getDate();

    const totalCells = Math.ceil((firstDay + lastDate) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      let date;

      if (i < firstDay) {
        date = new Date(
          year, month - 1,
          previousLastDate - firstDay + i + 1
        );
      } else if (i >= firstDay + lastDate) {
        date = new Date(
          year, month + 1,
          i - firstDay - lastDate + 1
        );
      } else {
        date = new Date(year, month, i - firstDay + 1);
      }

      createCalendarCell(date, date.getMonth() !== month);
    }
  } else {
    const start = new Date(calendarCursor);
    start.setDate(start.getDate() - start.getDay());

    const end = new Date(start);
    end.setDate(end.getDate() + 6);

    calendarTitle.textContent =
      `${start.getMonth() + 1}/${start.getDate()} ～ ` +
      `${end.getMonth() + 1}/${end.getDate()}`;

    for (let i = 0; i < 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      createCalendarCell(date, false);
    }
  }

  renderSelectedDay();
}

function createCalendarCell(date, outsideMonth) {
  const dateString = toDateString(date);

  const cell = document.createElement('button');
  cell.type = 'button';
  cell.className = 'calendar-day';

  if (outsideMonth) cell.classList.add('outside-month');
  if (dateString === getToday()) cell.classList.add('is-today');
  if (dateString === selectedDate) cell.classList.add('is-selected');

  const number = document.createElement('span');
  number.className = 'calendar-day-number';
  number.textContent = date.getDate();

  cell.append(number);

  const dayTodos = todos.filter(todo => todo.dueDate === dateString);

  if (dayTodos.length) {
    const marks = document.createElement('span');
    marks.className = 'calendar-marks';

    const visibleMarks = Math.min(dayTodos.length, 3);

    for (let i = 0; i < visibleMarks; i++) {
      const mark = document.createElement('i');
      mark.className = dayTodos[i].completed
        ? 'calendar-dot done'
        : 'calendar-dot';

      marks.append(mark);
    }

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

  cell.addEventListener('click', () => {
    selectedDate = dateString;
    calendarCursor = new Date(date);
    renderCalendar();
  });

  calendarGrid.append(cell);
}

function renderSelectedDay() {
  selectedDateTitle.textContent = formatDate(selectedDate);
  calendarDayList.replaceChildren();

  const dayTodos = todos.filter(
    todo => todo.dueDate === selectedDate
  );

  dayTodos.sort((a, b) => a.createdAt - b.createdAt);

  dayTodos.forEach(todo => {
    const item = document.createElement('li');
    item.className = 'calendar-day-item';

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = todo.completed;
    check.setAttribute('aria-label', `${todo.text}を完了にする`);

    check.addEventListener('change', () => {
      todo.completed = check.checked;
      saveAndRender();
    });

    const text = document.createElement('span');
    text.className = todo.completed
      ? 'calendar-task-text completed'
      : 'calendar-task-text';
    text.textContent = todo.text;

    const category = document.createElement('small');
    category.textContent = todo.category;

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'delete-button';
    remove.textContent = '削除';

    remove.addEventListener('click', () => {
      if (!confirm(`「${todo.text}」を削除しますか？`)) return;

      todos = todos.filter(itemTodo => itemTodo.id !== todo.id);
      saveAndRender();
    });

    item.append(check, text, category, remove);
    calendarDayList.append(item);
  });

  calendarEmpty.hidden = dayTodos.length !== 0;
}

// -----------------------------
// カレンダーから予定を追加
// -----------------------------

$('#calendar-add-button').addEventListener('click', () => {
  calendarDate.value = selectedDate;
  calendarInput.value = '';
  calendarDialog.showModal();
  calendarInput.focus();
});

$('#calendar-dialog-close').addEventListener('click', () => {
  calendarDialog.close();
});

calendarDialog.addEventListener('click', event => {
  if (event.target === calendarDialog) {
    calendarDialog.close();
  }
});

calendarForm.addEventListener('submit', event => {
  event.preventDefault();

  const text = calendarInput.value.trim();
  const date = calendarDate.value;

  if (!text || !date) return;

  addTodo(text, calendarCategory.value, date);

  selectedDate = date;
  calendarCursor = new Date(`${date}T12:00:00`);

  calendarDialog.close();
  calendarForm.reset();

  renderCalendar();
});

// 初期表示
changeCalendarView('month');
