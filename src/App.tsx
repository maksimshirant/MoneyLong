import React, { useState, useEffect } from 'react';
import { Layout, Spin } from 'antd';
import { User } from './models/types';
import {
  initDatabase,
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
} from './utils/sqlite';
import { Wallet, Category, Transaction } from './models/types';
import Toolbar from './components/Toolbar';
import TransactionView from './components/TransactionView';

const { Content } = Layout;

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User>('София');
  const [currentWallet, setCurrentWallet] = useState<Wallet | null>(null);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [backgroundColor, setBackgroundColor] = useState<string>(() => {
    const stored = localStorage.getItem(`ml_bg_${currentUser}`);
    if (stored) return stored;
    return currentUser === 'Максим' ? '#eaf3fb' : '#f3efe9';
  });

  // Инициализация базы данных при загрузке
  useEffect(() => {
    const initialize = async () => {
      try {
        await initDatabase();
        loadUserData(currentUser);
        setIsLoading(false);
      } catch (error) {
        console.error('Ошибка инициализации базы данных:', error);
        setIsLoading(false);
      }
    };
    initialize();
  }, []);

  // Загрузка данных при смене пользователя
  const loadUserData = (user: User) => {
    const data = loadAppData(user);
    setWallets(data.wallets);
    setCategories(data.categories);
    setTransactions(data.transactions);
    
    // Автоматически выбираем первый кошелек или null
    if (data.wallets.length > 0) {
      setCurrentWallet(data.wallets[0]);
    } else {
      setCurrentWallet(null);
    }
  };

  useEffect(() => {
    if (!isLoading) {
      loadUserData(currentUser);
    }
  }, [currentUser, isLoading]);

  useEffect(() => {
    const stored = localStorage.getItem(`ml_bg_${currentUser}`);
    const defaultBg = currentUser === 'Максим' ? '#eaf3fb' : '#f3efe9';
    const nextColor = stored || defaultBg;
    setBackgroundColor(nextColor);
    document.documentElement.style.setProperty('--ml-bg', nextColor);
  }, [currentUser]);

  const handleBackgroundChange = (user: User, color: string) => {
    localStorage.setItem(`ml_bg_${user}`, color);
    if (user === currentUser) {
      setBackgroundColor(color);
      document.documentElement.style.setProperty('--ml-bg', color);
    }
  };

  const handleAddWallet = (wallet: Wallet, user: User) => {
    saveWallet(user, wallet);
    setWallets([...wallets, wallet]);
    setCurrentWallet(wallet);
  };

  const handleUpdateWallet = (wallet: Wallet, user: User) => {
    saveWallet(user, wallet);
    setWallets(wallets.map((w) => (w.id === wallet.id ? wallet : w)));
    if (currentWallet?.id === wallet.id) {
      setCurrentWallet(wallet);
    }
  };

  const handleDeleteWallet = (id: string) => {
    deleteWallet(id);
    setWallets(wallets.filter((w) => w.id !== id));
    setTransactions(transactions.filter((t) => t.walletId !== id));
    if (currentWallet?.id === id) {
      const remainingWallets = wallets.filter((w) => w.id !== id);
      setCurrentWallet(remainingWallets.length > 0 ? remainingWallets[0] : null);
    }
  };

  const handleAddCategory = (category: Category) => {
    saveCategory(currentUser, category);
    setCategories([...categories, category]);
  };

  const handleUpdateCategory = (category: Category) => {
    saveCategory(currentUser, category);
    setCategories(categories.map((c) => (c.id === category.id ? category : c)));
  };

  const handleDeleteCategory = (id: string) => {
    deleteCategory(id);
    setCategories(categories.filter((c) => c.id !== id));
  };

  const handleResetUserData = (user: User) => {
    deleteUserData(user);
    setWallets([]);
    setTransactions([]);
    setCurrentWallet(null);
  };

  const handleAddTransaction = (transaction: Transaction) => {
    saveTransaction(transaction);
    setTransactions([...transactions, transaction]);
  };

  const handleUpdateTransaction = (transaction: Transaction) => {
    updateTransaction(transaction);
    setTransactions(transactions.map((t) => (t.id === transaction.id ? transaction : t)));
  };

  const handleDeleteTransaction = (id: string) => {
    const transaction = getTransaction(id);
    if (!transaction) return;

    // Восстанавливаем баланс кошелька
    const wallet = wallets.find((w) => w.id === transaction.walletId);
    if (wallet) {
      const balanceChange = transaction.type === 'expense' ? transaction.amount : -transaction.amount;
      handleWalletUpdate(transaction.walletId, wallet.balance + balanceChange);
    }

    deleteTransaction(id);
    setTransactions(transactions.filter((t) => t.id !== id));
  };

  const handleWalletUpdate = (walletId: string, newBalance: number) => {
    updateWalletBalance(walletId, newBalance);
    setWallets(wallets.map((w) => (w.id === walletId ? { ...w, balance: newBalance } : w)));
    if (currentWallet?.id === walletId) {
      setCurrentWallet({ ...currentWallet, balance: newBalance });
    }
  };

  if (isLoading) {
    return (
      <Layout className="min-h-screen bg-[var(--ml-bg)]">
        <Content className="p-6 flex justify-center items-center min-h-screen">
          <Spin size="large" tip="Загрузка базы данных..." />
        </Content>
      </Layout>
    );
  }

  return (
    <Layout className="min-h-screen bg-[var(--ml-bg)]">
      <Toolbar
        currentUser={currentUser}
        currentWallet={currentWallet}
        wallets={wallets}
        categories={categories}
        onUserChange={setCurrentUser}
        onWalletChange={setCurrentWallet}
        onWalletAdd={(wallet) => handleAddWallet(wallet, currentUser)}
        onWalletUpdate={(wallet) => handleUpdateWallet(wallet, currentUser)}
        onWalletDelete={handleDeleteWallet}
        onCategoryAdd={handleAddCategory}
        onCategoryUpdate={handleUpdateCategory}
        onCategoryDelete={handleDeleteCategory}
        onResetUserData={handleResetUserData}
        backgroundColor={backgroundColor}
        onBackgroundChange={handleBackgroundChange}
      />
      <Content className="p-4 sm:p-6 max-w-7xl mx-auto w-full pb-24 sm:pb-6">
        {currentWallet ? (
          <TransactionView
            transactions={transactions}
            wallets={wallets}
            categories={categories}
            walletId={currentWallet.id}
            user={currentUser}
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
