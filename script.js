// ============================================================================
// Список бажань (wishlist-app) — практикум 10: Vue 3 (компонентний підхід)
//
// ВИБІР ФРЕЙМВОРКА: Vue 3 — його шаблони пишуться звичайним HTML (той самий
// index.html, що й раніше), а глобальна збірка з CDN працює без Babel/JSX і
// без Node.js, тому підхід простіший і швидший для навчального проєкту, ніж React.
//
// Історія файлу: практикуми 6–9 (дані, ручний рендер через DOM, форма,
// fetch) працювали на чистому JavaScript — їхня логіка тепер перенесена в
// компонент WishItem і методи кореневого застосунку (див. нижче).
// ============================================================================

// Захист: якщо CDN Vue не завантажився (немає інтернету) — не лишаємо порожню сторінку
if (typeof Vue === 'undefined') {
    document.querySelector('#app').removeAttribute('v-cloak');
    document.querySelector('#app').textContent =
        'Не вдалося завантажити бібліотеку Vue. Перевірте підключення до інтернету й оновіть сторінку.';
    throw new Error('Vue не завантажено');
}

const { createApp } = Vue;

// --- Допоміжні дані й чисті функції (з практикумів 6–7) ---

// Можливі пріоритети
const PRIORITIES = ['високий', 'середній', 'низький'];

// Форматує число як ціну: 3499 → «3 499 грн»
const formatPrice = price => `${price.toLocaleString('uk-UA')} грн`;

// Сума цін усіх бажань (практикум 6, цикл for)
function calcTotalPrice(items) {
    let total = 0;
    for (let i = 0; i < items.length; i++) {
        total += items[i].price;
    }
    return total;
}

// --- API (практикум 9) ---
// JSONPlaceholder — безкоштовний мок-API без ключа: title — назва бажаного, completed — «придбано».
const API_URL = 'https://jsonplaceholder.typicode.com/todos?userId=2';
const SERVER_ID_OFFSET = 1000; // id із сервера не перетинаються з власними

// Перетворює запис API на бажання (ціна й пріоритет у API відсутні —
// для демонстрації детерміновано обчислюються з id)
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

// ============================================================================
// Компонент WishItem — одна картка бажання.
// Props: name, price, priority (+ itemId, bought). Дані тільки читає з props
// і не звертається до глобальних змінних: про дії повідомляє батькові через $emit.
// ============================================================================
const WishItem = {
    props: ['itemId', 'name', 'price', 'priority', 'bought'],
    emits: ['toggle', 'change-priority'],
    data() {
        return { priorities: PRIORITIES };
    },
    computed: {
        // Похідні значення — обчислюються з props, окремо не зберігаються
        formattedPrice() {
            return formatPrice(this.price);
        },
        priorityText() {
            return `${this.priority[0].toUpperCase()}${this.priority.slice(1)} пріоритет`;
        }
    },
    template: `
        <article class="card"
                 :class="{ 'card--bought': bought, 'priority-high': priority === 'високий' }"
                 :data-id="itemId" :data-priority="priority">
            <h3>{{ name }}</h3>
            <p class="card__price">{{ formattedPrice }}</p>
            <div class="card__footer">
                <span class="badge">{{ priorityText }}</span>
                <select class="priority-select" :value="priority"
                        :aria-label="'Змінити пріоритет: ' + name"
                        @change="$emit('change-priority', itemId, $event.target.value)">
                    <option v-for="p in priorities" :key="p" :value="p">{{ p }}</option>
                </select>
            </div>
            <label class="card__bought">
                <input type="checkbox" :checked="bought" @change="$emit('toggle', itemId)">
                Придбано
            </label>
        </article>`
};

// ============================================================================
// Кореневий застосунок: реактивний стан, обчислювані значення, методи
// ============================================================================
createApp({
    components: { WishItem },

    // Масив бажань (практикум 6) тепер у реактивному стані data(), а не в зовнішній змінній
    data() {
        return {
            items: [
                { id: 1, title: 'Бездротові навушники', price: 3499, priority: 'високий', bought: false },
                { id: 2, title: 'Настільна гра «Каркасон»', price: 1250, priority: 'середній', bought: true },
                { id: 3, title: 'Рюкзак для подорожей', price: 2100, priority: 'середній', bought: false },
                { id: 4, title: 'Електронна книга', price: 5200, priority: 'високий', bought: false },
                { id: 5, title: 'Набір фарб для акварелі', price: 640, priority: 'низький', bought: false },
                { id: 6, title: 'Термочашка', price: 450, priority: 'низький', bought: false }
            ],
            priorities: PRIORITIES,
            form: { title: '', price: '', priority: 'середній' },
            titleError: '',
            priceError: '',
            loading: false,
            error: ''
        };
    },

    computed: {
        // Похідні значення: перераховуються автоматично при зміні items
        total() {
            return calcTotalPrice(this.items);
        },
        remaining() {
            return calcTotalPrice(this.items.filter(item => !item.bought));
        }
    },

    methods: {
        formatPrice,

        // Подія toggle(id) від дочірнього WishItem: перемикає «придбано».
        // Vue сам відстежує зміну й перемальовує лише потрібну картку.
        toggleBought(id) {
            const item = this.items.find(wish => wish.id === id);
            if (item) item.bought = !item.bought;
        },

        // Подія change-priority(id, значення) від WishItem
        changePriority(id, priority) {
            const item = this.items.find(wish => wish.id === id);
            if (item) item.priority = priority;
        },

        // Додаткова валідація ціни (практикум 8): від'ємне значення → власне повідомлення
        onPriceInput(event) {
            const input = event.target;
            if (input.value !== '' && Number(input.value) < 0) {
                input.setCustomValidity('Ціна не може бути від’ємною');
            } else {
                input.setCustomValidity('');
            }
            this.priceError = input.validity.customError ? input.validationMessage : '';
        },

        // Додавання нового бажання з форми (submit без перезавантаження — @submit.prevent)
        addWish() {
            const title = this.form.title.trim();
            const price = Number(this.form.price);

            if (title === '') {                // required не помічає назву з самих пробілів
                this.titleError = 'Вкажіть назву бажання';
                return;
            }
            if (Number.isNaN(price) || price < 0) return;

            // id рахуємо лише серед власних бажань (серверні мають інший діапазон)
            const ownIds = this.items.filter(item => !item.fromServer).map(item => item.id);
            const id = Math.max(0, ...ownIds) + 1;

            this.items.push({ id, title, price, priority: this.form.priority, bought: false });
            this.form = { title: '', price: '', priority: 'середній' };   // очищення форми
            this.titleError = '';
            this.priceError = '';
        },

        // Завантаження бажань із API (практикум 9): fetch + async/await, перевірка
        // response.ok, стан «Завантаження…», зрозуміле повідомлення про помилку.
        async loadData() {
            this.loading = true;
            this.error = '';
            try {
                const response = await fetch(API_URL);
                if (!response.ok) {
                    throw new Error(`Сервер відповів кодом ${response.status}`);
                }
                const todos = await response.json();
                if (!Array.isArray(todos)) {
                    throw new Error('Неочікувана структура відповіді');
                }
                const ownWishes = this.items.filter(item => !item.fromServer);
                this.items = [...ownWishes, ...todos.map(todoToWish)];
            } catch (error) {
                // Мережевий збій (offline, CORS) — fetch відхиляє Promise з TypeError
                this.error = error.name === 'TypeError'
                    ? 'Список бажань недоступний офлайн'
                    : 'Не вдалося завантажити список бажань. Спробуйте пізніше.';
                console.error(error);
            } finally {
                this.loading = false;
            }
        }
    },

    // Перше завантаження при відкритті сторінки
    mounted() {
        this.loadData();
    }
}).mount('#app');

/* ============================================================================
   ЗАМІНЕНО КОМПОНЕНТОМ (практикум 10)

   Ручний рендер списку з практикуму 7 (createElement / append / innerHTML = '' /
   querySelector) закоментовано: тепер за DOM відповідає шаблон компонента
   WishItem (v-for + :key у index.html). Після зміни масиву items Vue САМ
   оновлює потрібні вузли — повторно викликати рендер і навішувати обробники
   на кожну картку вручну більше не потрібно.

   // Рендер списку: очищає контейнер і створює картку для кожного елемента масиву
   // function renderWishlist(items) {
   //     listContainer.innerHTML = '';
   //     items.forEach(item => listContainer.append(createWishCard(item)));
   //     updateTotal(items);
   // }
   //
   // Оновлення підсумку (замінено computed total + {{ formatPrice(total) }})
   // function updateTotal(items) {
   //     totalPriceElement.textContent = formatPrice(calcTotalPrice(items));
   // }
   ============================================================================ */
