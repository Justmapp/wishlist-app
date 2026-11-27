// ============================================================================
// Список бажань (wishlist-app) — практикуми 6–8: JavaScript, DOM, події та форма
// Практикум 6: дані, цикли, умови, функції (результат — у консоль).
// Практикум 7: вивід списку на сторінку через createElement/append.
// Практикум 8: форма додавання бажання, валідація, зміна пріоритету (делегування).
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
const getNextId = items => Math.max(0, ...items.map(item => item.id)) + 1;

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
