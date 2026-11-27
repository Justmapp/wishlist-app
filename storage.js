// ============================================================================
// Список бажань (wishlist-app) — практикум 11: локальні сховища даних
// Етап 1: localStorage (синхронний доступ, лише рядки → JSON.stringify/parse)
// ============================================================================

// Ключ, під яким у localStorage лежить масив бажань
const LS_KEY = 'wishlistItems';

// Зберігає масив бажань у localStorage як JSON-рядок (синхронно).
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
