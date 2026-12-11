// ToDoの追加・完了・削除・絞り込み・デザイン設定
// ToDoと選択中のデザインは、このブラウザ内のlocalStorageに保存します。
const STORAGE_KEY = 'class-todo-items-v1';
const THEME_KEY = 'class-todo-theme-v1';
const THEMES = ['sky', 'lavender', 'peach', 'sage', 'mix'];

const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const categoryInput = document.getElementById('todo-category');
const dateInput = document.getElementById('todo-date');
const list = document.getElementById('todo-list');
const emptyMessage = document.getElementById('empty-message');
const totalCount = document.getElementById('total-count');
const activeCount = document.getElementById('active-count');
const completedCount = document.getElementById('completed-count');
const resultLabel = document.getElementById('result-label');
const categoryTabs = document.getElementById('category-tabs');
const deadlineTabs = document.getElementById('deadline-tabs');
const sortSelect = document.getElementById('todo-sort');
const themeDialog = document.getElementById('theme-dialog');
const themeOpen = document.getElementById('theme-open');
const themeClose = document.getElementById('theme-close');

let todos = loadTodos();
let selectedCategory = 'すべて';
let selectedDeadline = 'すべて';
let sortOrder = 'date';

applyTheme(loadTheme());
render();

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  todos.push({
    id: createId(),
    text,
    category: categoryInput.value,
    dueDate: dateInput.value,
    completed: false,
    createdAt: Date.now()
  });

  input.value = '';
  dateInput.value = '';
  selectedCategory = 'すべて';
  selectedDeadline = 'すべて';
  updateTabStates();
  saveAndRender();
  input.focus();
});

categoryTabs.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-category]');
  if (!button) return;
  selectedCategory = button.dataset.category;
  updateTabStates();
  render();
});

deadlineTabs.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-deadline]');
  if (!button) return;
  selectedDeadline = button.dataset.deadline;
  updateTabStates();
  render();
});

sortSelect.addEventListener('change', () => {
  sortOrder = sortSelect.value;
  render();
});

themeOpen.addEventListener('click', () => {
  updateThemeButtons();
  themeDialog.showModal();
});
themeClose.addEventListener('click', () => themeDialog.close());
themeDialog.addEventListener('click', (event) => {
  if (event.target === themeDialog) themeDialog.close();
});
themeDialog.querySelectorAll('[data-theme-choice]').forEach((button) => {
  button.addEventListener('click', () => {
    applyTheme(button.dataset.themeChoice);
    try {
      localStorage.setItem(THEME_KEY, button.dataset.themeChoice);
    } catch {
      // 保存できない環境でも、選択中の画面には反映します。
    }
    updateThemeButtons();
  });
});

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function loadTodos() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (!Array.isArray(stored)) return [];
    // 以前のバージョンで保存されたToDoにもカテゴリー等の初期値を補います。
    return stored
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        id: item.id || createId(),
        text: typeof item.text === 'string' ? item.text : '',
        category: ['勉強', '学校', 'プライベート', 'その他'].includes(item.category)
          ? item.category : 'その他',
        dueDate: typeof item.dueDate === 'string' ? item.dueDate
          : (typeof item.date === 'string' ? item.date : ''),
        completed: Boolean(item.completed),
        createdAt: Number(item.createdAt) || 0
      }));
  } catch {
    return [];
  }
}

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
  themeDialog.querySelectorAll('[data-theme-choice]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === currentTheme));
  });
}

function updateTabStates() {
  categoryTabs.querySelectorAll('[data-category]').forEach((button) => {
    const active = button.dataset.category === selectedCategory;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  deadlineTabs.querySelectorAll('[data-deadline]').forEach((button) => {
    const active = button.dataset.deadline === selectedDeadline;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function saveAndRender() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // localStorageが使えない場合も、ページを開いている間は操作できます。
  }
  render();
}

function isDeadlineMatch(todo, today) {
  if (selectedDeadline === 'すべて') return true;
  if (selectedDeadline === 'none') return !todo.dueDate;
  if (!todo.dueDate) return false;
  if (selectedDeadline === 'today') return todo.dueDate === today;
  if (selectedDeadline === 'upcoming') return todo.dueDate > today;
  if (selectedDeadline === 'overdue') return todo.dueDate < today && !todo.completed;
  return true;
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

function render() {
  list.replaceChildren();

  const today = new Date();
  const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')
  ].join('-');

  const completed = todos.filter((todo) => todo.completed).length;
  totalCount.textContent = String(todos.length);
  activeCount.textContent = String(todos.length - completed);
  completedCount.textContent = String(completed);

  let visibleTodos = todos.filter((todo) => {
    const categoryMatch = selectedCategory === 'すべて' || todo.category === selectedCategory;
    return categoryMatch && isDeadlineMatch(todo, todayString);
  });

  if (sortOrder === 'date') {
    visibleTodos.sort((a, b) => {
      if (!a.dueDate && !b.dueDate) return (b.createdAt || 0) - (a.createdAt || 0);
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      return a.dueDate.localeCompare(b.dueDate);
    });
  } else {
    visibleTodos.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }

  const categoryText = selectedCategory === 'すべて' ? 'すべてのToDo' : `${selectedCategory}のToDo`;
  const deadlineNames = {
    すべて: '',
    today: '・今日が締め切り',
    upcoming: '・これからが締め切り',
    overdue: '・期限切れ',
    none: '・締め切りなし'
  };
  resultLabel.replaceChildren();
  resultLabel.append(document.createTextNode(categoryText + (deadlineNames[selectedDeadline] || '')));
  const count = document.createElement('span');
  count.textContent = `${visibleTodos.length}件`;
  resultLabel.append(count);

  visibleTodos.forEach((todo) => {
    const item = document.createElement('li');
    item.className = `todo-item${todo.completed ? ' completed' : ''}`;

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'todo-check';
    check.checked = Boolean(todo.completed);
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
    category.textContent = todo.category || 'その他';

    const date = document.createElement('span');
    date.className = `date-chip ${getDateClass(todo, todayString)}`;
    date.textContent = todo.dueDate ? `締切：${formatDate(todo.dueDate)}` : '締め切りなし';

    meta.append(category, date);
    main.append(text, meta);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '削除';
    deleteButton.setAttribute('aria-label', `${todo.text}を削除`);
    deleteButton.addEventListener('click', () => {
      todos = todos.filter((itemTodo) => itemTodo.id !== todo.id);
      saveAndRender();
    });

    item.append(check, main, deleteButton);
    list.append(item);
  });

  emptyMessage.classList.toggle('visible', visibleTodos.length === 0);
  updateThemeButtons();
}
