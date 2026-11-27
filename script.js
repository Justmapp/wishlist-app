// ============================================================================
// Список бажань (wishlist-app) — практикуми 6–7: основи JavaScript, робота з DOM
// Практикум 6: дані, цикли, умови, функції (результат — у консоль).
// Практикум 7: вивід списку на сторінку через createElement/append.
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

    const badge = document.createElement('p');
    badge.classList.add('badge');
    badge.textContent = `${item.priority[0].toUpperCase()}${item.priority.slice(1)} пріоритет`;

    card.append(title, price, badge);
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
