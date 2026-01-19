import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import { Wallet, Category, Transaction, User, AppData } from '../models/types';
import { parseAmount } from './helpers';

let SQL: SqlJsStatic | null = null;
let db: Database | null = null;

// Инициализация SQL.js
export async function initDatabase(): Promise<void> {
  if (!SQL) {
    SQL = await initSqlJs({
      locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
    });
  }

  if (!db) {
    // Загружаем базу из localStorage или создаем новую
    const savedDb = localStorage.getItem('moneylong_sqlite_db');
    
    if (savedDb) {
      try {
        const buffer = Uint8Array.from(JSON.parse(savedDb));
        db = new SQL.Database(buffer);
      } catch (e) {
        console.error('Ошибка загрузки базы данных, создаем новую', e);
        db = new SQL.Database();
        createSchema();
      }
    } else {
      db = new SQL.Database();
      createSchema();
    }

    ensureWalletColumns();

    // Сохраняем базу при изменении
    setInterval(saveDatabase, 1000);
  }
}

// Создание схемы базы данных
function createSchema(): void {
  if (!db) return;

  db.run(`
    CREATE TABLE IF NOT EXISTS wallets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      balance REAL NOT NULL DEFAULT 0,
      initialBalance REAL,
      color TEXT,
      icon TEXT,
      user TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT,
      icon TEXT,
      type TEXT NOT NULL,
      user TEXT NOT NULL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      walletId TEXT NOT NULL,
      categoryId TEXT NOT NULL,
      user TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL,
      comment TEXT,
      date TEXT NOT NULL,
      FOREIGN KEY (walletId) REFERENCES wallets(id),
      FOREIGN KEY (categoryId) REFERENCES categories(id)
    )
  `);

  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_wallets_user ON wallets(user)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_categories_user ON categories(user)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_categories_type ON categories(type, user)`);
  
  // Инициализация базовых категорий для всех пользователей
  initDefaultCategories();
}

function ensureWalletColumns(): void {
  if (!db) return;
  const columns: string[] = [];
  const stmt = db.prepare('PRAGMA table_info(wallets)');
  while (stmt.step()) {
    const row = stmt.getAsObject() as any;
    columns.push(row.name);
  }
  stmt.free();

  if (!columns.includes('color')) {
    db.run('ALTER TABLE wallets ADD COLUMN color TEXT');
  }
  if (!columns.includes('icon')) {
    db.run('ALTER TABLE wallets ADD COLUMN icon TEXT');
  }
}

// Базовые категории
const defaultExpenseCategories = [
  { name: 'Еда', icon: 'ShoppingCartOutlined', color: '#ff4d4f' },
  { name: 'Транспорт', icon: 'CarOutlined', color: '#ff7a45' },
  { name: 'Развлечения', icon: 'PlayCircleOutlined', color: '#ffa940' },
  { name: 'Здоровье', icon: 'MedicineBoxOutlined', color: '#ffc53d' },
  { name: 'Одежда', icon: 'SkinOutlined', color: '#bae637' },
  { name: 'Жилье', icon: 'HomeOutlined', color: '#73d13d' },
  { name: 'Образование', icon: 'BookOutlined', color: '#36cfc9' },
  { name: 'Подарки', icon: 'GiftOutlined', color: '#40a9ff' },
];

const defaultIncomeCategories = [
  { name: 'Зарплата', icon: 'DollarOutlined', color: '#52c41a' },
  { name: 'Подарки', icon: 'GiftOutlined', color: '#73d13d' },
  { name: 'Инвестиции', icon: 'RiseOutlined', color: '#36cfc9' },
  { name: 'Фриланс', icon: 'LaptopOutlined', color: '#40a9ff' },
  { name: 'Продажи', icon: 'ShoppingOutlined', color: '#597ef7' },
];

// Инициализация базовых категорий
function initDefaultCategories(): void {
  if (!db) return;
  
  const users: User[] = ['София', 'Максим'];
  
  users.forEach((user) => {
    // Проверяем, есть ли уже категории для пользователя
    const checkStmt = db!.prepare('SELECT COUNT(*) as count FROM categories WHERE user = ?');
    checkStmt.bind([user]);
    checkStmt.step();
    const count = (checkStmt.getAsObject() as any).count;
    checkStmt.free();
    
    if (count === 0) {
      // Добавляем базовые категории расходов
      defaultExpenseCategories.forEach((cat, index) => {
        const id = `default_expense_${user}_${index}`;
        db!.run(
          'INSERT OR IGNORE INTO categories (id, name, color, icon, type, user) VALUES (?, ?, ?, ?, ?, ?)',
          [id, cat.name, cat.color, cat.icon, 'expense', user]
        );
      });
      
      // Добавляем базовые категории доходов
      defaultIncomeCategories.forEach((cat, index) => {
        const id = `default_income_${user}_${index}`;
        db!.run(
          'INSERT OR IGNORE INTO categories (id, name, color, icon, type, user) VALUES (?, ?, ?, ?, ?, ?)',
          [id, cat.name, cat.color, cat.icon, 'income', user]
        );
      });
    }
  });
  
  saveDatabase();
}

// Сохранение базы данных в localStorage
function saveDatabase(): void {
  if (!db) return;
  try {
    const data = db.export();
    const buffer = Array.from(data);
    localStorage.setItem('moneylong_sqlite_db', JSON.stringify(buffer));
  } catch (e) {
    console.error('Ошибка сохранения базы данных', e);
  }
}

// Загрузка данных пользователя
export function loadAppData(user: User): AppData {
  if (!db) {
    return { wallets: [], categories: [], transactions: [] };
  }

  // Загружаем кошельки
  const walletsStmt = db.prepare('SELECT * FROM wallets WHERE user = ?');
  walletsStmt.bind([user]);
  const wallets: Wallet[] = [];
  while (walletsStmt.step()) {
    const row = walletsStmt.getAsObject() as any;
    const balance = parseAmount(row.balance) ?? 0;
    const initialBalance = parseAmount(row.initialBalance) ?? balance;
    wallets.push({
      id: row.id,
      name: row.name,
      balance,
      initialBalance,
      color: row.color || undefined,
      icon: row.icon || undefined,
    });
  }
  walletsStmt.free();

  // Загружаем категории
  const categoriesStmt = db.prepare('SELECT * FROM categories WHERE user = ?');
  categoriesStmt.bind([user]);
  const categories: Category[] = [];
  while (categoriesStmt.step()) {
    const row = categoriesStmt.getAsObject() as any;
    categories.push({
      id: row.id,
      name: row.name,
      color: row.color || undefined,
      icon: row.icon || undefined,
      type: (row.type || 'expense') as 'expense' | 'income',
    });
  }
  categoriesStmt.free();

  // Загружаем транзакции
  const transactionsStmt = db.prepare('SELECT * FROM transactions WHERE user = ? ORDER BY date DESC');
  transactionsStmt.bind([user]);
  const transactions: Transaction[] = [];
  while (transactionsStmt.step()) {
    const row = transactionsStmt.getAsObject() as any;
    const amount = parseAmount(row.amount) ?? 0;
    transactions.push({
      id: row.id,
      walletId: row.walletId,
      categoryId: row.categoryId,
      user: row.user as User,
      amount,
      type: row.type as 'expense' | 'income',
      comment: row.comment,
      date: row.date,
    });
  }
  transactionsStmt.free();

  return { wallets, categories, transactions };
}

// Сохранение кошелька
export function saveWallet(user: User, wallet: Wallet): void {
  if (!db) return;
  db.run(
    'INSERT OR REPLACE INTO wallets (id, name, balance, initialBalance, color, icon, user) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      wallet.id,
      wallet.name,
      wallet.balance,
      wallet.initialBalance || wallet.balance,
      wallet.color || '',
      wallet.icon || '',
      user,
    ]
  );
  saveDatabase();
}

// Удаление кошелька
export function deleteWallet(walletId: string): void {
  if (!db) return;
  db.run('DELETE FROM wallets WHERE id = ?', [walletId]);
  db.run('DELETE FROM transactions WHERE walletId = ?', [walletId]);
  saveDatabase();
}

// Обновление баланса кошелька
export function updateWalletBalance(walletId: string, newBalance: number): void {
  if (!db) return;
  db.run('UPDATE wallets SET balance = ? WHERE id = ?', [newBalance, walletId]);
  saveDatabase();
}

// Обновление транзакции
export function updateTransaction(transaction: Transaction): void {
  if (!db) return;
  db.run(
    'UPDATE transactions SET walletId = ?, categoryId = ?, amount = ?, type = ?, comment = ?, date = ? WHERE id = ?',
    [
      transaction.walletId,
      transaction.categoryId,
      transaction.amount,
      transaction.type,
      transaction.comment || null,
      transaction.date,
      transaction.id,
    ]
  );
  saveDatabase();
}

// Сохранение категории
export function saveCategory(user: User, category: Category): void {
  if (!db) return;
  db.run(
    'INSERT OR REPLACE INTO categories (id, name, color, icon, type, user) VALUES (?, ?, ?, ?, ?, ?)',
    [category.id, category.name, category.color || '', category.icon || '', category.type || 'expense', user]
  );
  saveDatabase();
}

// Удаление категории
export function deleteCategory(categoryId: string): void {
  if (!db) return;
  db.run('DELETE FROM categories WHERE id = ?', [categoryId]);
  saveDatabase();
}

// Сохранение транзакции
export function saveTransaction(transaction: Transaction): void {
  if (!db) return;
  db.run(
    'INSERT INTO transactions (id, walletId, categoryId, user, amount, type, comment, date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [
      transaction.id,
      transaction.walletId,
      transaction.categoryId,
      transaction.user,
      transaction.amount,
      transaction.type,
      transaction.comment || null,
      transaction.date,
    ]
  );
  saveDatabase();
}

// Удаление транзакции
export function deleteTransaction(transactionId: string): void {
  if (!db) return;
  db.run('DELETE FROM transactions WHERE id = ?', [transactionId]);
  saveDatabase();
}

export function deleteUserData(user: User): void {
  if (!db) return;
  db.run('DELETE FROM transactions WHERE user = ?', [user]);
  db.run('DELETE FROM wallets WHERE user = ?', [user]);
  saveDatabase();
}

// Получение транзакции по ID
export function getTransaction(transactionId: string): Transaction | null {
  if (!db) return null;
  const stmt = db.prepare('SELECT * FROM transactions WHERE id = ?');
  stmt.bind([transactionId]);
  if (stmt.step()) {
    const row = stmt.getAsObject() as any;
    const amount = parseAmount(row.amount) ?? 0;
    const transaction: Transaction = {
      id: row.id,
      walletId: row.walletId,
      categoryId: row.categoryId,
      user: row.user as User,
      amount,
      type: row.type as 'expense' | 'income',
      comment: row.comment,
      date: row.date,
    };
    stmt.free();
    return transaction;
  }
  stmt.free();
  return null;
}
