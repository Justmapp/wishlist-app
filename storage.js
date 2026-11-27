// ============================================================================
// Список бажань (wishlist-app) — практикум 11: локальні сховища даних
// Етап 1: localStorage (синхронний доступ, лише рядки → JSON.stringify/parse)
// Етап 2: IndexedDB (асинхронна БД: транзакції, об'єктне сховище «wishes»)
// ============================================================================

// Ключ, під яким у localStorage лежить масив бажань
const LS_KEY = 'wishlistItems';

// Зберігає масив бажань у localStorage як JSON-рядок (синхронно).
// Після переходу на IndexedDB не використовується застосунком (залишена для відкату
// й перевірок у консолі), а ключ LS_KEY читається лише під час одноразової міграції.
function saveToLocalStorage(items) {
    localStorage.setItem(LS_KEY, JSON.stringify(items));
}

// Читає масив бажань із localStorage. Пошкоджений JSON не «валить» застосунок:
// помилку розбору перехоплюємо й повертаємо порожній список.
function loadFromLocalStorage() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (error) {
        console.error('Пошкоджені дані в localStorage:', error);
        return [];
    }
}

// ============================================================================
// Етап 2: IndexedDB
// ============================================================================

const DB_NAME = 'WishlistDB';          // назва бази
const DB_VERSION = 1;                  // версія схеми
const STORE_NAME = 'wishes';           // об'єктне сховище (аналог таблиці); keyPath = 'id'
const MIGRATED_KEY = 'wishlistMigrated'; // прапорець «міграцію з localStorage виконано»

let dbPromise = null;                  // одна відкрита база на всю сторінку

// Відкриває базу WishlistDB. onupgradeneeded спрацьовує лише для нової бази або
// нижчої версії — тут (і тільки тут) створюється сховище «wishes».
// Результат кешується, тому наступні виклики не відкривають базу вдруге.
function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
        if (!('indexedDB' in window)) {
            reject(new Error('IndexedDB недоступна'));
            return;
        }
        const request = indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = event => {
            const db = event.target.result;
            if (!db.objectStoreNames.contains(STORE_NAME)) {
                db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => {
            const db = request.result;
            db.onversionchange = () => db.close();   // не блокуємо оновлення схеми з іншої вкладки
            resolve(db);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Відкриття бази заблоковано іншою вкладкою'));
    });
    // Якщо відкрити не вдалося — наступна спроба має почати з нуля
    dbPromise.catch(() => { dbPromise = null; });
    return dbPromise;
}

// Додає запис або оновлює наявний із тим самим id (put зручніший за add,
// бо не кидає помилку при дублюванні ключа). Транзакція readwrite.
async function addItem(item) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

// Оновлення — це той самий put: запис із таким id перезаписується, дубліката не буде.
// Саме так працює позначка «куплено» (поле purchased) у варіанті 7.
const updateItem = addItem;

// Повертає всі записи сховища (транзакція readonly).
async function getAllItems() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const request = tx.objectStore(STORE_NAME).getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

// Видаляє запис за ключем id (транзакція readwrite).
async function deleteItem(id) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
    });
}

// Одноразова міграція: якщо сховище порожнє, переносимо в нього дані з localStorage
// (етап 1) або, якщо їх ніколи не було, — початковий список. Усі записи пишуться
// однією транзакцією, після чого ставиться прапорець, щоб не дублювати перенесення.
async function migrateFromLocalStorage(defaultItems) {
    if (localStorage.getItem(MIGRATED_KEY) === 'true') return false;

    const existing = await getAllItems();
    if (existing.length === 0) {
        const hasOldData = localStorage.getItem(LS_KEY) !== null;
        const source = hasOldData ? loadFromLocalStorage() : defaultItems;
        const db = await openDB();
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite');
            source.forEach(item => tx.objectStore(STORE_NAME).put(item));
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    }
    localStorage.setItem(MIGRATED_KEY, 'true');
    return true;
}
