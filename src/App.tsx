import React, { useState, useEffect } from 'react';
import { Layout, Spin, message } from 'antd';
import { User } from 'firebase/auth';
import {
  loadAppData,
  saveWallet,
  deleteWallet,
  updateWalletBalance,
  saveCategory,
  deleteCategory,
  saveTransaction,
  deleteTransaction,
  updateTransaction,
  getTransaction,
  deleteUserData,
  saveUserSettings,
  loadUserSettings
} from './utils/firestore';
import { Wallet, Category, Transaction } from './models/types';
import Toolbar from './components/Toolbar';
import TransactionView from './components/TransactionView';
import Login from './components/Login';
import { onAuthChange, logoutUser } from './utils/auth';

const { Content } = Layout;

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentWallet, setCurrentWallet] = useState<Wallet | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [backgroundColor, setBackgroundColor] = useState<string>('#eaf3fb');

  // Проверка статуса авторизации
  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      setCurrentUser(user);
      setIsLoading(false);
    });

    return unsubscribe;
  }, []);

  // Загрузка данных пользователя при авторизации
  useEffect(() => {
    if (currentUser) {
      loadUserData(currentUser.uid);
      loadUserSettings(currentUser.uid).then(settings => {
        if (settings.backgroundColor) {
          setBackgroundColor(settings.backgroundColor);
          document.documentElement.style.setProperty('--ml-bg', settings.backgroundColor);
        }
      });
    }
  }, [currentUser]);

  const loadUserData = async (userId: string) => {
    try {
      const data = await loadAppData(userId);
      setWallets(data.wallets);
      setCategories(data.categories);
      setTransactions(data.transactions);
      
      if (data.wallets.length > 0) {
        setCurrentWallet(data.wallets[0]);
      } else {
        setCurrentWallet(null);
      }
    } catch (error: any) {
      console.error('Ошибка загрузки данных пользователя:', error);
      message.error('Не удалось загрузить данные');
    }
  };

  const handleBackgroundChange = async (userId: string, color: string) => {
    try {
      await saveUserSettings(userId, { backgroundColor: color });
      setBackgroundColor(color);
      document.documentElement.style.setProperty('--ml-bg', color);
    } catch (error: any) {
      console.error('Ошибка сохранения настроек:', error);
      message.error('Не удалось сохранить настройки');
    }
  };

  const handleAddWallet = async (wallet: Wallet, userId: string) => {
    try {
      await saveWallet(userId, wallet);
      setWallets([...wallets, wallet]);
      setCurrentWallet(wallet);
    } catch (error: any) {
      console.error('Ошибка сохранения кошелька:', error);
      message.error('Не удалось сохранить кошелек');
    }
  };

  const handleUpdateWallet = async (wallet: Wallet, userId: string) => {
    try {
      await saveWallet(userId, wallet);
      setWallets(wallets.map((w) => (w.id === wallet.id ? wallet : w)));
      if (currentWallet?.id === wallet.id) {
        setCurrentWallet(wallet);
      }
    } catch (error: any) {
      console.error('Ошибка обновления кошелька:', error);
      message.error('Не удалось обновить кошелек');
    }
  };

  const handleDeleteWallet = async (id: string) => {
    if (!currentUser) return;
    
    try {
      await deleteWallet(currentUser.uid, id);
      setWallets(wallets.filter((w) => w.id !== id));
      setTransactions(transactions.filter((t) => t.walletId !== id));
      if (currentWallet?.id === id) {
        const remainingWallets = wallets.filter((w) => w.id !== id);
        setCurrentWallet(remainingWallets.length > 0 ? remainingWallets[0] : null);
      }
    } catch (error: any) {
      console.error('Ошибка удаления кошелька:', error);
      message.error('Не удалось удалить кошелек');
    }
  };

  const handleAddCategory = async (category: Category) => {
    if (!currentUser) return;
    
    try {
      await saveCategory(currentUser.uid, category);
      setCategories([...categories, category]);
    } catch (error: any) {
      console.error('Ошибка сохранения категории:', error);
      message.error('Не удалось сохранить категорию');
    }
  };

  const handleUpdateCategory = async (category: Category) => {
    if (!currentUser) return;
    
    try {
      await saveCategory(currentUser.uid, category);
      setCategories(categories.map((c) => (c.id === category.id ? category : c)));
    } catch (error: any) {
      console.error('Ошибка обновления категории:', error);
      message.error('Не удалось обновить категорию');
    }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!currentUser) return;
    
    try {
      await deleteCategory(currentUser.uid, id);
      setCategories(categories.filter((c) => c.id !== id));
    } catch (error: any) {
      console.error('Ошибка удаления категории:', error);
      message.error('Не удалось удалить категорию');
    }
  };

  const handleResetUserData = async () => {
    if (!currentUser) return;
    
    try {
      await deleteUserData(currentUser.uid);
      setWallets([]);
      setTransactions([]);
      setCurrentWallet(null);
      message.success('Данные сброшены');
    } catch (error: any) {
      console.error('Ошибка сброса данных:', error);
      message.error('Не удалось сбросить данные');
    }
  };

  const handleAddTransaction = async (transaction: Transaction) => {
    if (!currentUser) return;
    
    try {
      await saveTransaction(currentUser.uid, transaction);
      setTransactions([...transactions, transaction]);
    } catch (error: any) {
      console.error('Ошибка сохранения транзакции:', error);
      message.error('Не удалось сохранить транзакцию');
    }
  };

  const handleUpdateTransaction = async (transaction: Transaction) => {
    if (!currentUser) return;
    
    try {
      await updateTransaction(currentUser.uid, transaction);
      setTransactions(transactions.map((t) => (t.id === transaction.id ? transaction : t)));
    } catch (error: any) {
      console.error('Ошибка обновления транзакции:', error);
      message.error('Не удалось обновить транзакцию');
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!currentUser) return;
    
    try {
      const transaction = await getTransaction(currentUser.uid, id);
      if (!transaction) return;

      const wallet = wallets.find((w) => w.id === transaction.walletId);
      if (wallet) {
        const balanceChange = transaction.type === 'expense' ? transaction.amount : -transaction.amount;
        handleWalletUpdate(transaction.walletId, wallet.balance + balanceChange);
      }

      await deleteTransaction(currentUser.uid, id);
      setTransactions(transactions.filter((t) => t.id !== id));
    } catch (error: any) {
      console.error('Ошибка удаления транзакции:', error);
      message.error('Не удалось удалить транзакцию');
    }
  };

  const handleWalletUpdate = async (walletId: string, newBalance: number) => {
    if (!currentUser) return;
    
    try {
      await updateWalletBalance(currentUser.uid, walletId, newBalance);
      setWallets(wallets.map((w) => (w.id === walletId ? { ...w, balance: newBalance } : w)));
      if (currentWallet?.id === walletId) {
        setCurrentWallet({ ...currentWallet, balance: newBalance });
      }
    } catch (error: any) {
      console.error('Ошибка обновления баланса:', error);
      message.error('Не удалось обновить баланс');
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      setCurrentUser(null);
      setWallets([]);
      setCategories([]);
      setTransactions([]);
      setCurrentWallet(null);
      message.success('Выход выполнен успешно');
    } catch (error: any) {
      console.error('Ошибка выхода:', error);
      message.error('Ошибка выхода');
    }
  };

  if (isLoading) {
    return (
      <Layout className="min-h-screen bg-[var(--ml-bg)]">
        <Content className="p-6 flex justify-center items-center min-h-screen">
          <Spin size="large" tip="Загрузка..." />
        </Content>
      </Layout>
    );
  }

  if (!currentUser) {
    return <Login onLogin={setCurrentUser} />;
  }

  return (
    <Layout className="min-h-screen bg-[var(--ml-bg)]">
      <Toolbar
        currentUser={currentUser}
        currentWallet={currentWallet}
        wallets={wallets}
        categories={categories}
        onWalletChange={setCurrentWallet}
        onWalletAdd={handleAddWallet}
        onWalletUpdate={handleUpdateWallet}
        onWalletDelete={handleDeleteWallet}
        onCategoryAdd={handleAddCategory}
        onCategoryUpdate={handleUpdateCategory}
        onCategoryDelete={handleDeleteCategory}
        onResetUserData={handleResetUserData}
        backgroundColor={backgroundColor}
        onBackgroundChange={handleBackgroundChange}
        onLogout={handleLogout}
      />
      <Content className="p-4 sm:p-6 max-w-7xl mx-auto w-full pb-24 sm:pb-6">
        {currentWallet ? (
          <TransactionView
            transactions={transactions}
            wallets={wallets}
            categories={categories}
            walletId={currentWallet.id}
            user={currentUser.uid}
            onTransactionAdd={handleAddTransaction}
            onTransactionUpdate={handleUpdateTransaction}
            onTransactionDelete={handleDeleteTransaction}
            onWalletUpdate={handleWalletUpdate}
          />
        ) : (
          <div className="text-center py-16">
            <p className="text-lg text-gray-500">
              Выберите или создайте кошелек для начала работы
            </p>
          </div>
        )}
      </Content>
    </Layout>
  );
};

export default App;