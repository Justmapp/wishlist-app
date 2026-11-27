// ============================================================================
// Список бажань (wishlist-app) — практикуми 6–9: JavaScript, DOM, форма, fetch
// Практикум 6: дані, цикли, умови, функції (результат — у консоль).
// Практикум 7: вивід списку на сторінку через createElement/append.
// Практикум 8: форма додавання бажання, валідація, зміна пріоритету (делегування).
// Практикум 9: завантаження даних із публічного API через fetch + async/await.
// ============================================================================

// Перевірка підключення файлу до сторінки
console.log('script.js підключено');

// --- Дані варіанта: масив бажань [{id, title, price, priority, bought}] ---
// (id потрібен для data-id картки, bought — для позначки «куплено»)
const wishlist = [
    { id: 1, title: 'Бездротові навушники', price: 3499, priority: 'високий', bought: false },
    { id: 2, title: 'Настільна гра «Каркасон»', price: 1250, priority: 'середній', bought: true },
    { id: 3, title: 'Рюкзак для подорожей', price: 2100, priority: 'середній', bought: false },
    { id: 4, title: 'Електронна книга', price: 5200, priority: 'високий', bought: false },
    { id: 5, title: 'Набір фарб для акварелі', price: 640, priority: 'низький', bought: false },
    { id: 6, title: 'Термочашка', price: 450, priority: 'низький', bought: false }
];

// Підраховує загальну вартість усіх бажань класичним циклом for
// (потрібен індекс елемента, тому не for...of) і повертає суму.
function calcTotalPrice(items) {
    let total = 0; // let, бо значення накопичується в циклі
    for (let i = 0; i < items.length; i++) {
        total += items[i].price;
    }
    return total;
}

// Проходить по списку й позначає в консолі бажання з високим пріоритетом
// (if / else if / else + строге порівняння ===).
function markPriorities(items) {
    for (const item of items) {
        if (item.priority === 'високий') {
            console.log(`⭐ ${item.title} — ${item.price} грн (ВИСОКИЙ пріоритет)`);
        } else if (item.priority === 'середній') {
            console.log(`• ${item.title} — ${item.price} грн (середній)`);
        } else {
            console.log(`· ${item.title} — ${item.price} грн (низький)`);
        }
    }
}

// Стрілкова функція: чи вкладається ціна товару в заданий бюджет.
const withinBudget = (price, budget) => price <= budget;

// --- Виклики з реальними даними ---
console.log(`Кількість бажань: ${wishlist.length}`);
console.log(`Загальна вартість усіх бажань: ${calcTotalPrice(wishlist)} грн`);

markPriorities(wishlist);

const budget = 3000;
console.log(`Бюджет: ${budget} грн`);
for (const item of wishlist) {
    // потрійний оператор: короткий запис умови
    const verdict = withinBudget(item.price, budget) ? 'вкладається' : 'перевищує бюджет';
    console.log(`${item.title}: ${verdict}`);
}

// ============================================================================
// Практикум 7: маніпуляція DOM
// ============================================================================

// --- Вибір елементів (контейнер списку й підсумковий елемент) ---
const listContainer = document.querySelector('#wishlist');
const totalPriceElement = document.querySelector('#total-price');

// Прибираємо статичні приклади карток із практикуму 2 (динамічне видалення)
document.querySelectorAll('#wishlist .card--example').forEach(example => example.remove());

// Форматує число як ціну: 3499 → «3 499 грн»
const formatPrice = price => `${price.toLocaleString('uk-UA')} грн`;

// Можливі пріоритети (порядок = порядок у випадних списках)
const PRIORITIES = ['високий', 'середній', 'низький'];

// Текст бейджа: «високий» → «Високий пріоритет»
const priorityLabel = priority => `${priority[0].toUpperCase()}${priority.slice(1)} пріоритет`;

// Створює DOM-вузол однієї картки бажання (article > h3 + p + p.badge),
// заповнює його даними, ставить атрибути data-* і умовні класи.
function createWishCard(item) {
    const card = document.createElement('article');
    card.classList.add('card');
    card.dataset.id = item.id;                 // data-id
    card.dataset.priority = item.priority;     // data-priority

    // Клас priority-high — лише для бажань із пріоритетом «високий»
    if (item.priority === 'високий') {
        card.classList.add('priority-high');
    }
    // Модифікатор «куплено» (стилі — у style.css)
    card.classList.toggle('card--bought', item.bought);

    const title = document.createElement('h3');
    title.textContent = item.title;            // textContent — безпечно для тексту

    const price = document.createElement('p');
    price.classList.add('card__price');
    price.textContent = formatPrice(item.price);

    const badge = document.createElement('span');
    badge.classList.add('badge');
    badge.textContent = priorityLabel(item.priority);

    // Вибір пріоритету прямо в картці (подію change обробляємо делегуванням, див. нижче)
    const select = document.createElement('select');
    select.classList.add('priority-select');
    select.setAttribute('aria-label', `Змінити пріоритет: ${item.title}`);
    PRIORITIES.forEach(priority => {
        const option = document.createElement('option');
        option.value = priority;
        option.textContent = priority;
        select.append(option);
    });
    select.value = item.priority;

    const footer = document.createElement('div');
    footer.classList.add('card__footer');
    footer.append(badge, select);

    card.append(title, price, footer);
    return card;
}

// Рендер списку: очищає контейнер, створює картку для кожного елемента масиву
// і додає її в контейнер; наприкінці оновлює підсумкову суму в aside.
function renderWishlist(items) {
    listContainer.innerHTML = '';              // очищення (прийнятне використання innerHTML)
    items.forEach(item => {
        listContainer.append(createWishCard(item));
    });
    updateTotal(items);
}

// Оновлює вже наявний елемент #total-price (змінює вміст, а не створює новий)
function updateTotal(items) {
    totalPriceElement.textContent = formatPrice(calcTotalPrice(items));
}

// Перший рендер при завантаженні сторінки
renderWishlist(wishlist);

// ============================================================================
// Практикум 8: обробка подій, форма, валідація
// ============================================================================

// --- Елементи форми ---
const form = document.querySelector('#wish-form');
const nameInput = document.querySelector('#wish-name');
const priceInput = document.querySelector('#wish-price');
const prioritySelect = document.querySelector('#wish-priority');
const nameError = document.querySelector('#name-error');
const priceError = document.querySelector('#price-error');

// Наступний вільний id для нового бажання
// (враховуються лише власні бажання — id із сервера в іншому діапазоні)
const getNextId = items =>
    Math.max(0, ...items.filter(item => !item.fromServer).map(item => item.id)) + 1;

// Додаткова валідація (понад required/min): подія input на полі «Ціна».
// Від'ємне значення → власне повідомлення через setCustomValidity();
// порожній рядок повертає поле в коректний стан.
priceInput.addEventListener('input', () => {
    if (priceInput.value !== '' && Number(priceInput.value) < 0) {
        priceInput.setCustomValidity('Ціна не може бути від\u2019ємною');
    } else {
        priceInput.setCustomValidity('');
    }
    // Текст помилки також показуємо поруч із полем
    priceError.textContent = priceInput.validity.customError ? priceInput.validationMessage : '';
});

// Під час введення назви знімаємо повідомлення про помилку
nameInput.addEventListener('input', () => {
    nameInput.setCustomValidity('');
    nameError.textContent = '';
});

// Обробник submit: без перезавантаження сторінки читає поля, перевіряє їх,
// формує новий об'єкт, додає його в масив (push) і перемальовує список.
form.addEventListener('submit', event => {
    event.preventDefault();                    // скасовуємо перезавантаження сторінки

    const title = nameInput.value.trim();
    const price = Number(priceInput.value);
    const priority = prioritySelect.value;

    // required не помічає назву з самих пробілів — перевіряємо вручну
    if (title === '') {
        nameInput.setCustomValidity('Вкажіть назву бажання');
        nameError.textContent = nameInput.validationMessage;
        nameInput.reportValidity();
        return;
    }
    if (Number.isNaN(price) || price < 0) {
        return;                                // повідомлення вже показане обробником input
    }

    wishlist.push({ id: getNextId(wishlist), title, price, priority, bought: false });
    renderWishlist(wishlist);                  // повторний виклик рендеру з практикуму 7

    form.reset();                              // очищення форми після успішного додавання
    nameInput.focus();
});

// Друга подія варіанта — change на select пріоритету вже доданої картки.
// Делегування: один обробник на контейнер #wishlist замість окремого на кожну
// картку (картки створюються динамічно). Список не перемальовується повністю —
// змінюємо лише data-priority (CSS перефарбовує картку й бейдж), клас і текст бейджа.
listContainer.addEventListener('change', event => {
    const select = event.target.closest('.priority-select');
    if (!select) return;                       // змінилося щось інше

    const card = select.closest('.card');
    const item = wishlist.find(wish => wish.id === Number(card.dataset.id));
    if (!item) return;

    item.priority = select.value;              // оновлюємо дані
    card.dataset.priority = item.priority;     // → змінюється колір картки
    card.classList.toggle('priority-high', item.priority === 'високий');
    card.querySelector('.badge').textContent = priorityLabel(item.priority);
});

// ============================================================================
// Практикум 9: клієнт для API (Fetch API, async/await, обробка помилок)
// ============================================================================

// Ендпоінт винесено в константу. JSONPlaceholder (https://jsonplaceholder.typicode.com)
// — безкоштовний API без ключа; тут використовуємо як мок: title — назва бажаного,
// completed — «вже придбано».
const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=2';
const SERVER_ID_OFFSET = 1000;                 // id із сервера не перетинаються з власними

const refreshButton = document.querySelector('#refresh-btn');
const loadStatus = document.querySelector('#load-status');
const loadError = document.querySelector('#load-error');

// Вмикає/вимикає ознаку завантаження: текст «Завантаження…» і заблокована кнопка
function setLoading(isLoading) {
    refreshButton.disabled = isLoading;
    loadStatus.textContent = isLoading ? 'Завантаження…' : '';
}

// Показує зрозуміле користувачу повідомлення про помилку (порожній текст — ховає блок)
function showError(message) {
    loadError.textContent = message;
    loadError.hidden = message === '';
}

// Перетворює запис API ({id, title, completed}) на об'єкт бажання нашого застосунку.
// API не має ціни й пріоритету, тому для демонстрації вони детерміновано
// обчислюються з id (щоб після кожного оновлення були однаковими).
function todoToWish(todo) {
    return {
        id: SERVER_ID_OFFSET + todo.id,
        title: todo.title,
        price: 100 + (todo.id * 137) % 1900,
        priority: PRIORITIES[todo.id % PRIORITIES.length],
        bought: todo.completed,
        fromServer: true
    };
}

// Асинхронно завантажує список бажань із API (JSONPlaceholder, /todos?userId=2),
// перевіряє статус відповіді, розбирає JSON і викликає renderWishlist (практикум 7).
// Власні бажання користувача лишаються, попередні серверні — замінюються новими.
async function loadData() {
    setLoading(true);                          // стан завантаження — ДО запиту
    showError('');
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {                    // fetch не вважає 404/500 помилкою — перевіряємо вручну
            throw new Error(`Сервер відповів кодом ${response.status}`);
        }
        const todos = await response.json();
        if (!Array.isArray(todos)) {
            throw new Error('Неочікувана структура відповіді');
        }

        const ownWishes = wishlist.filter(wish => !wish.fromServer);
        wishlist.splice(0, wishlist.length, ...ownWishes, ...todos.map(todoToWish));
        renderWishlist(wishlist);
    } catch (error) {
        // Мережевий збій (offline, CORS) — fetch відхиляє Promise з TypeError
        const message = error.name === 'TypeError'
            ? 'Список бажань недоступний офлайн'
            : 'Не вдалося завантажити список бажань. Спробуйте пізніше.';
        showError(message);                    // повідомлення для користувача
        console.error(error);                  // технічні деталі — для розробника
    } finally {
        setLoading(false);                     // вимикаємо індикатор і за успіху, і за помилки
    }
}

// Кнопка «Оновити з сервера» повторює запит без перезавантаження сторінки
refreshButton.addEventListener('click', loadData);

// Перше завантаження при відкритті сторінки
loadData();
