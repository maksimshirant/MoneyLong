import React, { useState } from 'react';
import { Layout, Button, Dropdown, Menu, Popconfirm, Drawer } from 'antd';
import { WalletOutlined, UserOutlined, SettingOutlined, MenuOutlined, LogoutOutlined } from '@ant-design/icons';
import * as Icons from '@ant-design/icons';
import { Wallet } from '../models/types';
import { formatCurrency } from '../utils/helpers';
import CategorySettings from './CategorySettings';
import { Category } from '../models/types';
import WalletSettings from './WalletSettings';
import { User } from 'firebase/auth';

const { Header } = Layout;

interface Props {
  currentUser: User;
  currentWallet: Wallet | null;
  wallets: Wallet[];
  categories: Category[];
  onWalletChange: (wallet: Wallet | null) => void;
  onWalletAdd: (wallet: Wallet, user: string) => void;
  onWalletUpdate: (wallet: Wallet, user: string) => void;
  onWalletDelete: (id: string) => void;
  onCategoryAdd: (category: Category) => void;
  onCategoryUpdate: (category: Category) => void;
  onCategoryDelete: (id: string) => void;
  onResetUserData: () => void;
  onLogout: () => void;
}

const Toolbar: React.FC<Props> = ({
  currentUser,
  currentWallet,
  wallets,
  categories,
  onWalletChange,
  onWalletAdd,
  onWalletUpdate,
  onWalletDelete,
  onCategoryAdd,
  onCategoryUpdate,
  onCategoryDelete,
  onResetUserData,
  onLogout,
}) => {
  const [isWalletSettingsOpen, setIsWalletSettingsOpen] = useState(false);
  const [isCategorySettingsOpen, setIsCategorySettingsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleWalletSelect = (wallet: Wallet) => {
    onWalletChange(wallet);
  };

  const renderIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent /> : null;
  };

  const walletMenu = (
    <Menu className="rounded-lg">
      {wallets.map((wallet) => (
        <Menu.Item
          key={wallet.id}
          onClick={() => handleWalletSelect(wallet)}
          className={currentWallet?.id === wallet.id ? 'bg-[var(--ml-surface-2)]' : ''}
        >
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ml-accent-text)]"
                style={{ backgroundColor: wallet.color || 'var(--ml-accent)' }}
              >
                {renderIcon(wallet.icon || 'WalletOutlined')}
              </div>
              <div>
                <div className="font-semibold">{wallet.name}</div>
                <div className="text-xs text-[var(--ml-muted)]">{formatCurrency(wallet.balance)}</div>
              </div>
            </div>
          </div>
        </Menu.Item>
      ))}
    </Menu>
  );

  const settingsMenu = (
    <Menu className="rounded-lg">
      <Menu.ItemGroup title="Приложение">
        <Menu.Item key="wallets" icon={<WalletOutlined />} onClick={() => setIsWalletSettingsOpen(true)}>
          Кошельки
        </Menu.Item>
        <Menu.Item key="categories" icon={<SettingOutlined />} onClick={() => setIsCategorySettingsOpen(true)}>
          Категории
        </Menu.Item>
      </Menu.ItemGroup>
      <Menu.Divider />
      <Menu.ItemGroup title="Данные приложения:">
        <Menu.Item key="reset">
        <Popconfirm
          title="Удалить все транзакции и кошельки?"
          onConfirm={onResetUserData}
          okText="Удалить"
          cancelText="Отмена"
        >
          <span className="text-red-500">Сброс данных</span>
        </Popconfirm>
        </Menu.Item>
      </Menu.ItemGroup>
      <Menu.Divider />
      <Menu.ItemGroup title="Аккаунт">
        <Menu.Item key="logout" icon={<LogoutOutlined />} onClick={onLogout}>
          Выйти
        </Menu.Item>
      </Menu.ItemGroup>
    </Menu>
  );

  return (
    <>
      <Header className="bg-[var(--ml-surface)] px-4 sm:px-6 flex justify-between items-center shadow-sm sticky top-0 z-50 border-b border-[var(--ml-border)]">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="text-xs uppercase tracking-[0.45em] text-[var(--ml-muted)] hidden sm:block">Shirant</div>
          <div className="h-10 w-[2px] bg-gradient-to-b from-[var(--ml-border)] via-[var(--ml-border-strong)] to-[var(--ml-border)] hidden sm:block" />
          <div className="text-xs uppercase tracking-[0.45em] text-[var(--ml-muted)] hidden sm:block">
            учет расходов
          </div>
          <div className="text-sm uppercase tracking-[0.45em] text-[var(--ml-muted)] sm:hidden">
            Shirant
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden sm:flex items-center gap-4">
          <Dropdown overlay={walletMenu} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              className="h-10 flex items-center gap-2 hover:bg-[var(--ml-surface-2)] text-xs uppercase tracking-[0.12em] font-semibold text-[var(--ml-muted)]"
            >
              {renderIcon(currentWallet?.icon) || <WalletOutlined />}
              {currentWallet ? formatCurrency(currentWallet.balance) : null}
            </Button>
          </Dropdown>

          <Dropdown overlay={settingsMenu} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              shape="circle"
              icon={<SettingOutlined />}
              className="w-10 h-10 flex items-center justify-center hover:bg-[var(--ml-surface-2)] text-[var(--ml-muted)]"
            />
          </Dropdown>

          <Dropdown overlay={settingsMenu} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              className="h-10 flex items-center gap-2 hover:bg-[var(--ml-surface-2)] text-[var(--ml-muted)] text-xs uppercase tracking-[0.12em]"
            >
              <UserOutlined />
              <span className="font-semibold">{currentUser.displayName || currentUser.email}</span>
            </Button>
          </Dropdown>
        </div>

        {/* Mobile Navigation */}
        <div className="sm:hidden">
          <Button
            type="text"
            shape="circle"
            icon={<MenuOutlined />}
            className="w-10 h-10 flex items-center justify-center hover:bg-[var(--ml-surface-2)] text-[var(--ml-muted)]"
            onClick={() => setIsMenuOpen(true)}
          />
        </div>
      </Header>

      {/* Mobile Drawer Menu */}
      <Drawer
        title="Меню"
        placement="right"
        onClose={() => setIsMenuOpen(false)}
        open={isMenuOpen}
        width="80%"
      >
        <div className="space-y-4">
          {/* Wallet Selector */}
          <div className="border-b border-[var(--ml-border)] pb-4 px-4">
            <h3 className="text-sm font-semibold text-[var(--ml-muted)] mb-2">Кошелек</h3>
            {wallets.length === 0 ? (
              <p className="text-sm text-[var(--ml-muted)]">Нет кошельков</p>
            ) : (
              <Menu
                selectedKeys={currentWallet ? [currentWallet.id] : []}
                onClick={({ key }) => {
                  const wallet = wallets.find(w => w.id === key);
                  if (wallet) {
                    onWalletChange(wallet);
                    setIsMenuOpen(false);
                  }
                }}
                className="rounded-lg bg-[var(--ml-surface-2)]"
              >
                {wallets.map((wallet) => (
                  <Menu.Item key={wallet.id} className="border-b border-[var(--ml-border)] last:border-b-0">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--ml-accent-text)] mb-4"
                        style={{ backgroundColor: wallet.color || 'var(--ml-accent)' }}
                      >
                        {renderIcon(wallet.icon || 'WalletOutlined')}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{wallet.name}</div>
                        <div className="text-xs text-[var(--ml-muted)]">{formatCurrency(wallet.balance)}</div>
                      </div>
                    </div>
                  </Menu.Item>
                ))}
              </Menu>
            )}
          </div>

          {/* Settings */}
          <div className="border-b border-[var(--ml-border)] pb-4 px-4">
            <h3 className="text-sm font-semibold text-[var(--ml-muted)] mb-2">Настройки</h3>
            <Menu onClick={({ key }) => {
              switch (key) {
                case 'wallets':
                  setIsWalletSettingsOpen(true);
                  break;
                case 'categories':
                  setIsCategorySettingsOpen(true);
                  break;
                case 'logout':
                  onLogout();
                  break;
              }
              setIsMenuOpen(false);
            }} className="rounded-lg bg-[var(--ml-surface-2)]">
              <Menu.Item key="wallets" icon={<WalletOutlined />} className="border-b border-[var(--ml-border)]">
                Кошельки
              </Menu.Item>
              <Menu.Item key="categories" icon={<SettingOutlined />} className="border-b border-[var(--ml-border)]">
                Категории
              </Menu.Item>
            </Menu>
          </div>

          {/* Reset Data */}
          <div className="px-4">
            <h3 className="text-sm font-semibold text-[var(--ml-muted)] mb-2">Данные приложения</h3>
            <Popconfirm
              title="Удалить все транзакции и кошельки?"
              onConfirm={() => {
                onResetUserData();
                setIsMenuOpen(false);
              }}
              okText="Удалить"
              cancelText="Отмена"
            >
              <Button size="small" danger block>
                Сброс данных
              </Button>
            </Popconfirm>
          </div>

          {/* Logout */}
          <div className="px-4">
            <h3 className="text-sm font-semibold text-[var(--ml-muted)] mb-2">Аккаунт</h3>
            <Button
              size="small"
              block
              icon={<LogoutOutlined />}
              onClick={() => {
                onLogout();
                setIsMenuOpen(false);
              }}
            >
              Выйти
            </Button>
          </div>
        </div>
      </Drawer>

      <WalletSettings
        open={isWalletSettingsOpen}
        onClose={() => setIsWalletSettingsOpen(false)}
        wallets={wallets}
        onAdd={(wallet) => {
          onWalletAdd(wallet, currentUser.uid);
        }}
        onUpdate={(wallet) => {
          onWalletUpdate(wallet, currentUser.uid);
        }}
        onDelete={(id) => {
          onWalletDelete(id);
        }}
      />

      <CategorySettings
        open={isCategorySettingsOpen}
        onClose={() => setIsCategorySettingsOpen(false)}
        categories={categories}
        onAdd={onCategoryAdd}
        onUpdate={onCategoryUpdate}
        onDelete={onCategoryDelete}
      />
    </>
  );
};

export default Toolbar;
