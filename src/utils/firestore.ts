import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  query,
  where
} from 'firebase/firestore';
import { db } from './firebase';
import { Wallet, Category, Transaction, AppData } from '../models/types';

// Ссылки на коллекции
const getWalletsRef = (userId: string) => collection(db, 'users', userId, 'wallets');
const getWalletRef = (userId: string, walletId: string) => doc(db, 'users', userId, 'wallets', walletId);
const getCategoriesRef = (userId: string) => collection(db, 'users', userId, 'categories');
const getCategoryRef = (userId: string, categoryId: string) => doc(db, 'users', userId, 'categories', categoryId);
const getTransactionsRef = (userId: string) => collection(db, 'users', userId, 'transactions');
const getTransactionRef = (userId: string, transactionId: string) => doc(db, 'users', userId, 'transactions', transactionId);
const getSettingsRef = (userId: string) => doc(db, 'users', userId, 'settings');

// Загрузка данных пользователя
export const loadAppData = async (userId: string): Promise<AppData> => {
  try {
    const [walletsSnapshot, categoriesSnapshot, transactionsSnapshot] = await Promise.all([
      getDocs(getWalletsRef(userId)),
      getDocs(getCategoriesRef(userId)),
      getDocs(getTransactionsRef(userId))
    ]);

    const wallets: Wallet[] = walletsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Wallet[];

    const categories: Category[] = categoriesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    })) as Category[];

    const transactions: Transaction[] = transactionsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      user: userId
    })) as Transaction[];

    return { wallets, categories, transactions };
  } catch (error: any) {
    console.error('Ошибка загрузки данных пользователя:', error);
    return { wallets: [], categories: [], transactions: [] };
  }
};

// Сохранение кошелька
export const saveWallet = async (userId: string, wallet: Wallet): Promise<void> => {
  try {
    await setDoc(getWalletRef(userId, wallet.id), wallet);
  } catch (error: any) {
    console.error('Ошибка сохранения кошелька:', error);
    throw new Error('Не удалось сохранить кошелек');
  }
};

// Удаление кошелька
export const deleteWallet = async (userId: string, walletId: string): Promise<void> => {
  try {
    await deleteDoc(getWalletRef(userId, walletId));
    
    // Удаляем все транзакции для этого кошелька
    const transactionsQuery = query(getTransactionsRef(userId), where('walletId', '==', walletId));
    const transactionsSnapshot = await getDocs(transactionsQuery);
    const deletePromises = transactionsSnapshot.docs.map(doc => deleteDoc(getTransactionRef(userId, doc.id)));
    await Promise.all(deletePromises);
  } catch (error: any) {
    console.error('Ошибка удаления кошелька:', error);
    throw new Error('Не удалось удалить кошелек');
  }
};

// Обновление баланса кошелька
export const updateWalletBalance = async (userId: string, walletId: string, newBalance: number): Promise<void> => {
  try {
    await updateDoc(getWalletRef(userId, walletId), { balance: newBalance });
  } catch (error: any) {
    console.error('Ошибка обновления баланса:', error);
    throw new Error('Не удалось обновить баланс');
  }
};

// Сохранение категории
export const saveCategory = async (userId: string, category: Category): Promise<void> => {
  try {
    await setDoc(getCategoryRef(userId, category.id), category);
  } catch (error: any) {
    console.error('Ошибка сохранения категории:', error);
    throw new Error('Не удалось сохранить категорию');
  }
};

// Удаление категории
export const deleteCategory = async (userId: string, categoryId: string): Promise<void> => {
  try {
    await deleteDoc(getCategoryRef(userId, categoryId));
  } catch (error: any) {
    console.error('Ошибка удаления категории:', error);
    throw new Error('Не удалось удалить категорию');
  }
};

// Сохранение транзакции
export const saveTransaction = async (userId: string, transaction: Transaction): Promise<void> => {
  try {
    await setDoc(getTransactionRef(userId, transaction.id), transaction);
  } catch (error: any) {
    console.error('Ошибка сохранения транзакции:', error);
    throw new Error('Не удалось сохранить транзакцию');
  }
};

// Обновление транзакции
export const updateTransaction = async (userId: string, transaction: Transaction): Promise<void> => {
  try {
    await setDoc(getTransactionRef(userId, transaction.id), transaction);
  } catch (error: any) {
    console.error('Ошибка обновления транзакции:', error);
    throw new Error('Не удалось обновить транзакцию');
  }
};

// Удаление транзакции
export const deleteTransaction = async (userId: string, transactionId: string): Promise<void> => {
  try {
    await deleteDoc(getTransactionRef(userId, transactionId));
  } catch (error: any) {
    console.error('Ошибка удаления транзакции:', error);
    throw new Error('Не удалось удалить транзакцию');
  }
};

// Получение транзакции по ID
export const getTransaction = async (userId: string, transactionId: string): Promise<Transaction | null> => {
  try {
    const snapshot = await getDoc(getTransactionRef(userId, transactionId));
    if (snapshot.exists()) {
      return {
        id: snapshot.id,
        ...snapshot.data(),
        user: userId
      } as Transaction;
    }
    return null;
  } catch (error: any) {
    console.error('Ошибка получения транзакции:', error);
    return null;
  }
};

// Удаление всех данных пользователя
export const deleteUserData = async (userId: string): Promise<void> => {
  try {
    const [walletsSnapshot, categoriesSnapshot, transactionsSnapshot] = await Promise.all([
      getDocs(getWalletsRef(userId)),
      getDocs(getCategoriesRef(userId)),
      getDocs(getTransactionsRef(userId))
    ]);

    const deletePromises = [
      ...walletsSnapshot.docs.map(doc => deleteDoc(getWalletRef(userId, doc.id))),
      ...categoriesSnapshot.docs.map(doc => deleteDoc(getCategoryRef(userId, doc.id))),
      ...transactionsSnapshot.docs.map(doc => deleteDoc(getTransactionRef(userId, doc.id)))
    ];

    await Promise.all(deletePromises);
  } catch (error: any) {
    console.error('Ошибка удаления данных пользователя:', error);
    throw new Error('Не удалось удалить данные пользователя');
  }
};

// Сохранение настроек пользователя
export const saveUserSettings = async (userId: string, settings: { backgroundColor?: string }): Promise<void> => {
  try {
    await setDoc(getSettingsRef(userId), settings, { merge: true });
  } catch (error: any) {
    console.error('Ошибка сохранения настроек:', error);
    throw new Error('Не удалось сохранить настройки');
  }
};

// Загрузка настроек пользователя
export const loadUserSettings = async (userId: string): Promise<{ backgroundColor?: string }> => {
  try {
    const snapshot = await getDoc(getSettingsRef(userId));
    return snapshot.exists() ? (snapshot.data() as { backgroundColor?: string }) : {};
  } catch (error: any) {
    console.error('Ошибка загрузки настроек:', error);
    return {};
  }
};