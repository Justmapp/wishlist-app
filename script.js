// ============================================================================
// Список бажань (wishlist-app) — практикум 6: основи JavaScript
// Результат виводиться в консоль браузера (DevTools → Console).
// DOM у цьому практикумі ще не змінюємо — це тема практикуму 7.
// ============================================================================

// Перевірка підключення файлу до сторінки
console.log('script.js підключено');

// --- Дані варіанта: масив бажань [{title, price, priority}] ---
const wishlist = [
    { title: 'Бездротові навушники', price: 3499, priority: 'високий' },
    { title: 'Настільна гра «Каркасон»', price: 1250, priority: 'середній' },
    { title: 'Рюкзак для подорожей', price: 2100, priority: 'середній' },
    { title: 'Електронна книга', price: 5200, priority: 'високий' },
    { title: 'Набір фарб для акварелі', price: 640, priority: 'низький' },
    { title: 'Термочашка', price: 450, priority: 'низький' }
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
