// ============================================================================
// Список бажань (wishlist-app) — практикуми 10–12: Vue 3, збереження даних, анімація
//
// ВИБІР ФРЕЙМВОРКА: Vue 3 — його шаблони пишуться звичайним HTML (той самий
// index.html, що й раніше), а глобальна збірка з CDN працює без Babel/JSX і
// без Node.js, тому підхід простіший і швидший для навчального проєкту, ніж React.
//
// Практикум 11: бажання зберігаються між перезавантаженнями — спочатку в localStorage,
// потім в IndexedDB (див. storage.js).
// Практикум 12: CSS-прогрес-бар «накопичено на купівлю» (ширина анімується через transition).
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
        url: '',
        purchased: todo.completed,
        saved: 0,
        fromServer: true
    };
}

// Відсоток накопичення (0–100) для ціни й накопиченої суми — єдина формула
// і для прогрес-бара картки, і для загального прогрес-бара в aside.
function progressPercent(saved, price) {
    if (price <= 0) return 0;
    return Math.min(100, Math.round((saved / price) * 100));
}

// --- Модель даних: {id, title, price, url, purchased} (практикум 11) + priority,
//     saved — скільки вже накопичено на купівлю, грн (практикум 12) ---
// Початковий список — показується при першому запуску, поки в сховищі нічого немає
const DEFAULT_WISHES = [
    { id: 1, title: 'Бездротові навушники', price: 3499, url: 'https://example.com/headphones', purchased: false, priority: 'високий', saved: 1200 },
    { id: 2, title: 'Настільна гра «Каркасон»', price: 1250, url: '', purchased: true, priority: 'середній', saved: 1250 },
    { id: 3, title: 'Рюкзак для подорожей', price: 2100, url: '', purchased: false, priority: 'середній', saved: 700 },
    { id: 4, title: 'Електронна книга', price: 5200, url: 'https://example.com/ebook-reader', purchased: false, priority: 'високий', saved: 5200 },
    { id: 5, title: 'Набір фарб для акварелі', price: 640, url: '', purchased: false, priority: 'низький', saved: 160 },
    { id: 6, title: 'Термочашка', price: 450, url: '', purchased: false, priority: 'низький', saved: 0 }
];

// Приводить будь-який збережений запис до актуальної моделі: старі записи
// (з практикумів 6–10) мали поле bought, але не мали url і saved.
function normalizeWish(raw) {
    return {
        id: raw.id,
        title: String(raw.title ?? ''),
        price: Number(raw.price) || 0,
        url: raw.url || '',
        purchased: Boolean(raw.purchased ?? raw.bought),
        priority: PRIORITIES.includes(raw.priority) ? raw.priority : 'середній',
        saved: Math.max(0, Number(raw.saved) || 0)
    };
}

// ============================================================================
// Компонент WishItem — одна картка бажання.
// Props: name, price, priority (+ itemId, purchased, url). Дані тільки читає з props
// і не звертається до глобальних змінних: про дії повідомляє батькові через $emit.
// ============================================================================
const WishItem = {
    props: ['itemId', 'name', 'price', 'priority', 'purchased', 'url', 'saved'],
    emits: ['toggle', 'change-priority', 'remove', 'add-savings'],
    data() {
        return {
            priorities: PRIORITIES,
            displayPercent: 0,          // ширина смуги, що реально малюється (стартує з 0 → анімація появи)
            amount: ''                  // сума з поля «Відкласти»
        };
    },
    watch: {
        // Змінилися дані (відклали гроші) → нова ширина → CSS-transition плавно її анімує
        percent(value) {
            this.displayPercent = value;
        }
    },
    mounted() {
        void this.$el.offsetWidth;      // примусово фіксуємо стан «0 %», щоб перший показ теж анімувався
        this.displayPercent = this.percent;
    },
    methods: {
        formatPrice,

        // Подія add-savings(id, сума) → батьківський застосунок збільшує saved і зберігає запис
        submitSaving() {
            const value = Number(this.amount);
            if (!(value > 0)) return;
            this.$emit('add-savings', this.itemId, value);
            this.amount = '';
        }
    },
    computed: {
        // Похідні значення — обчислюються з props, окремо не зберігаються
        formattedPrice() {
            return formatPrice(this.price);
        },
        percent() {
            return progressPercent(this.saved, this.price);
        },
        priorityText() {
            return `${this.priority[0].toUpperCase()}${this.priority.slice(1)} пріоритет`;
        }
    },
    template: `
        <article class="card"
                 :class="{ 'card--bought': purchased, 'priority-high': priority === 'високий' }"
                 :data-id="itemId" :data-priority="priority">
            <h3>{{ name }}</h3>
            <p class="card__price">{{ formattedPrice }}</p>
            <a v-if="url" class="card__link" :href="url" target="_blank" rel="noopener noreferrer">Відкрити в магазині</a>
            <div class="progress" role="progressbar" :aria-label="'Накопичено на купівлю: ' + name"
                 aria-valuemin="0" aria-valuemax="100" :aria-valuenow="percent">
                <div class="progress__fill" :class="{ 'progress__fill--done': percent >= 100 }"
                     :style="{ width: displayPercent + '%' }"></div>
            </div>
            <p class="progress__label">
                Накопичено {{ formatPrice(saved) }} ({{ percent }}%)
                <span v-if="percent >= 100" class="goal-badge">Мета досягнута!</span>
            </p>
            <form v-if="!purchased" class="saving-form" @submit.prevent="submitSaving">
                <input type="number" min="1" step="1" inputmode="numeric" v-model="amount"
                       :aria-label="'Скільки відкласти на: ' + name" placeholder="грн">
                <button type="submit" class="btn-secondary btn-small">Відкласти</button>
            </form>
            <div class="card__footer">
                <span class="badge">{{ priorityText }}</span>
                <select class="priority-select" :value="priority"
                        :aria-label="'Змінити пріоритет: ' + name"
                        @change="$emit('change-priority', itemId, $event.target.value)">
                    <option v-for="p in priorities" :key="p" :value="p">{{ p }}</option>
                </select>
            </div>
            <div class="card__actions">
                <label class="card__bought">
                    <input type="checkbox" :checked="purchased" @change="$emit('toggle', itemId)">
                    Придбано
                </label>
                <button type="button" class="btn-remove" :aria-label="'Видалити: ' + name"
                        @click="$emit('remove', itemId)">Видалити</button>
            </div>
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
            items: [],                     // заповнюється зі сховища в mounted()
            priorities: PRIORITIES,
            form: { title: '', price: '', url: '', priority: 'середній' },
            titleError: '',
            priceError: '',
            loading: false,
            error: '',
            storageError: ''
        };
    },

    computed: {
        // Похідні значення: перераховуються автоматично при зміні items
        total() {
            return calcTotalPrice(this.items);
        },
        remaining() {
            return calcTotalPrice(this.items.filter(item => !item.purchased));
        },
        // Загальний прогрес: скільки вже накопичено з вартості ще не придбаних речей
        // (накопичене по одній речі не може перевищувати її ціну)
        savedTotal() {
            return this.items
                .filter(item => !item.purchased)
                .reduce((sum, item) => sum + Math.min(item.saved, item.price), 0);
        },
        overallPercent() {
            return progressPercent(this.savedTotal, this.remaining);
        }
    },

    methods: {
        formatPrice,

        // Відновлює список з IndexedDB. Під час першого запуску виконується одноразова
        // міграція (localStorage → IndexedDB). Якщо базу відкрити не вдалося (наприклад,
        // у деяких режимах приватного перегляду) — показуємо повідомлення й працюємо в пам'яті.
        async restoreFromStorage() {
            try {
                await migrateFromLocalStorage(DEFAULT_WISHES);
                const stored = await getAllItems();
                this.items = stored.map(normalizeWish).sort((a, b) => a.id - b.id);
            } catch (error) {
                this.reportStorageError(error);
                this.items = DEFAULT_WISHES.map(wish => ({ ...wish }));
            }
        },

        // Показує користувачу зрозуміле повідомлення про збій сховища, а застосунок
        // продовжує працювати з даними в пам'яті.
        reportStorageError(error) {
            console.error('Помилка IndexedDB:', error);
            this.storageError = 'Локальне сховище недоступне (можливо, увімкнено приватний режим): зміни не збережуться після закриття сторінки.';
        },

        // Записує бажання в IndexedDB (put: додає новий або оновлює наявний запис).
        // Записи з API (fromServer) не зберігаємо — вони щоразу завантажуються заново.
        async saveItem(item) {
            if (item.fromServer || this.storageError) return;
            try {
                await updateItem({ ...item });   // {...} — звичайна копія реактивного об'єкта (структурне клонування)
            } catch (error) {
                this.reportStorageError(error);
            }
        },

        // Подія toggle(id) від дочірнього WishItem: перемикає «придбано».
        // Vue сам відстежує зміну й перемальовує лише потрібну картку.
        async togglePurchased(id) {
            const item = this.items.find(wish => wish.id === id);
            if (item) {
                item.purchased = !item.purchased;
                await this.saveItem(item);       // put з оновленим полем purchased
            }
        },

        // Подія change-priority(id, значення) від WishItem
        async changePriority(id, priority) {
            const item = this.items.find(wish => wish.id === id);
            if (item) {
                item.priority = priority;
                await this.saveItem(item);
            }
        },

        // Подія add-savings(id, сума) від WishItem: збільшує накопичене й зберігає в IndexedDB.
        // Прогрес-бар сам анімується: змінюється saved → percent → ширина смуги (transition у CSS).
        async addSavings(id, amount) {
            const item = this.items.find(wish => wish.id === id);
            if (item) {
                item.saved = Math.round((item.saved + amount) * 100) / 100;
                await this.saveItem(item);
            }
        },

        // Подія remove(id): видаляє бажання зі списку й зі сховища
        async removeWish(id) {
            const removed = this.items.find(wish => wish.id === id);
            this.items = this.items.filter(wish => wish.id !== id);
            if (removed && !removed.fromServer && !this.storageError) {
                try {
                    await deleteItem(id);        // delete у транзакції readwrite
                } catch (error) {
                    this.reportStorageError(error);
                }
            }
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
        async addWish() {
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

            const wish = {
                id, title, price, url: this.form.url, purchased: false, priority: this.form.priority, saved: 0
            };
            this.items.push(wish);
            this.form = { title: '', price: '', url: '', priority: 'середній' };   // очищення форми
            this.titleError = '';
            this.priceError = '';
            await this.saveItem(wish);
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

    // При відкритті сторінки: спочатку відновлюємо збережений список, потім — свіжі дані з API
    async mounted() {
        await this.restoreFromStorage();   // спочатку власні дані, щоб loadData їх не затер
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
