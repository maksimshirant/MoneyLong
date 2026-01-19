export type User = 'София' | 'Максим';

export interface Wallet {
  id: string;
  name: string;
  balance: number;
  initialBalance?: number;
  color?: string;
  icon?: string;
}

export interface Category {
  id: string;
  name: string;
  color?: string;
  icon?: string;
  type: 'expense' | 'income';
}

export interface Transaction {
  id: string;
  walletId: string;
  categoryId: string;
  user: User;
  amount: number;
  type: 'expense' | 'income';
  comment?: string;
  date: string; // ISO string
}

export interface AppData {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
}
