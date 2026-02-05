import React, { useState } from 'react';
import { Layout, Button, Dropdown, Menu, Popconfirm, Modal, ColorPicker, Drawer } from 'antd';
import { WalletOutlined, UserOutlined, SettingOutlined, MenuOutlined } from '@ant-design/icons';
import * as Icons from '@ant-design/icons';
import { Wallet, User } from '../models/types';
import { formatCurrency } from '../utils/helpers';
import CategorySettings from './CategorySettings';
import { Category } from '../models/types';
import WalletSettings from './WalletSettings';

const { Header } = Layout;

interface Props {
  currentUser: User;
  currentWallet: Wallet | null;
  wallets: Wallet[];
  categories: Category[];
  onUserChange: (user: User) => void;
  onWalletChange: (wallet: Wallet | null) => void;
  onWalletAdd: (wallet: Wallet, user: User) => void;
  onWalletUpdate: (wallet: Wallet, user: User) => void;
  onWalletDelete: (id: string) => void;
  onCategoryAdd: (category: Category) => void;
  onCategoryUpdate: (category: Category) => void;
  onCategoryDelete: (id: string) => void;
  onResetUserData: (user: User) => void;
  backgroundColor: string;
  onBackgroundChange: (user: User, color: string) => void;
}

const Toolbar: React.FC<Props> = ({
  currentUser,
  currentWallet,
  wallets,
  categories,
  onUserChange,
  onWalletChange,
  onWalletAdd,
  onWalletUpdate,
  onWalletDelete,
  onCategoryAdd,
  onCategoryUpdate,
  onCategoryDelete,
  onResetUserData,
  backgroundColor,
  onBackgroundChange,
}) => {
  const [isWalletSettingsOpen, setIsWalletSettingsOpen] = useState(false);
  const [isCategorySettingsOpen, setIsCategorySettingsOpen] = useState(false);
  const [isAppearanceOpen, setIsAppearanceOpen] = useState(false);
  const [appearanceColor, setAppearanceColor] = useState(backgroundColor);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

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
          className={currentWallet?.id === wallet.id ? 'bg-blue-50' : ''}
        >
          <div className="flex justify-between items-center gap-3">
            <div className="flex items-center gap-3">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-white"
                style={{ backgroundColor: wallet.color || '#1890ff' }}
              >
                {renderIcon(wallet.icon || 'WalletOutlined')}
              </div>
              <div>
                <div className="font-semibold">{wallet.name}</div>
                <div className="text-xs text-gray-500">{formatCurrency(wallet.balance)}</div>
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
      <Menu.ItemGroup title="Внешний вид">
        <Menu.Item
          key="appearance"
          onClick={() => {
            setAppearanceColor(backgroundColor);
            setIsAppearanceOpen(true);
          }}
        >
          Цвет фона
        </Menu.Item>
      </Menu.ItemGroup>
      <Menu.Divider />
      <Menu.ItemGroup title="Данные приложения:">
        <Menu.Item key="reset">
        <Popconfirm
          title={`Удалить все транзакции и кошельки пользователя ${currentUser}?`}
          onConfirm={() => onResetUserData(currentUser)}
          okText="Удалить"
          cancelText="Отмена"
        >
          <span className="text-red-500">Сброс данных</span>
        </Popconfirm>
        </Menu.Item>
      </Menu.ItemGroup>
    </Menu>
  );

  const userMenu = (
    <Menu selectedKeys={[currentUser]} className="rounded-lg">
      <Menu.Item key="София" onClick={() => onUserChange('София')}>
        София
      </Menu.Item>
      <Menu.Item key="Максим" onClick={() => onUserChange('Максим')}>
        Максим
      </Menu.Item>
    </Menu>
  );

  return (
    <>
      <Header className="bg-[var(--ml-surface)] px-4 sm:px-6 flex justify-between items-center shadow-sm sticky top-0 z-50 border-b border-[var(--ml-border)]">
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Mobile User Switcher */}
          <div className="sm:hidden">
            <Dropdown 
              overlay={userMenu} 
              trigger={['click']} 
              placement="bottomLeft"
              open={isUserMenuOpen}
              onOpenChange={setIsUserMenuOpen}
            >
              <Button
                type="text"
                shape="circle"
                icon={<UserOutlined />}
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 text-gray-500"
              />
            </Dropdown>
          </div>

          <div className="text-xs uppercase tracking-[0.45em] text-gray-500 hidden sm:block">Shirant</div>
          <div className="h-10 w-[2px] bg-gradient-to-b from-gray-200 via-gray-300 to-gray-200 hidden sm:block" />
          <div className="text-xs uppercase tracking-[0.45em] text-gray-500 hidden sm:block">
            учет расходов
          </div>
          <div className="text-sm uppercase tracking-[0.45em] text-gray-500 sm:hidden">
            Shirant
          </div>
        </div>

        {/* Desktop Navigation */}
        <div className="hidden sm:flex items-center gap-4">
          <Dropdown overlay={walletMenu} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              className="h-10 flex items-center gap-2 hover:bg-gray-100 text-xs uppercase tracking-[0.12em] font-semibold"
              style={{ color: currentWallet?.color || '#1890ff' }}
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
              className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 text-gray-500"
            />
          </Dropdown>

          <Dropdown overlay={userMenu} trigger={['click']} placement="bottomRight">
            <Button
              type="text"
              className="h-10 flex items-center gap-2 hover:bg-gray-100 text-gray-500 text-xs uppercase tracking-[0.12em]"
            >
              <UserOutlined />
              <span className="font-semibold">{currentUser}</span>
            </Button>
          </Dropdown>
        </div>

        {/* Mobile Navigation */}
        <div className="sm:hidden">
          <Button
            type="text"
            shape="circle"
            icon={<MenuOutlined />}
            className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 text-gray-500"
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
          <div className="border-b border-gray-200 pb-4 px-4">
            <h3 className="text-sm font-semibold text-gray-500 mb-2">Кошелек</h3>
            {wallets.length === 0 ? (
              <p className="text-sm text-gray-400">Нет кошельков</p>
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
                className="rounded-lg bg-gray-50"
              >
                {wallets.map((wallet) => (
                  <Menu.Item key={wallet.id} className="border-b border-gray-200 last:border-b-0">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white mb-4"
                        style={{ backgroundColor: wallet.color || '#1890ff' }}
                      >
                        {renderIcon(wallet.icon || 'WalletOutlined')}
                      </div>
                      <div className="flex-1">
                        <div className="font-medium">{wallet.name}</div>
                        <div className="text-xs text-gray-500">{formatCurrency(wallet.balance)}</div>
                      </div>
                    </div>
                  </Menu.Item>
                ))}
              </Menu>
            )}
          </div>

          {/* Settings */}
          <div className="border-b border-gray-200 pb-4 px-4">
            <h3 className="text-sm font-semibold text-gray-500 mb-2">Настройки</h3>
            <Menu onClick={({ key }) => {
              switch (key) {
                case 'wallets':
                  setIsWalletSettingsOpen(true);
                  break;
                case 'categories':
                  setIsCategorySettingsOpen(true);
                  break;
                case 'appearance':
                  setAppearanceColor(backgroundColor);
                  setIsAppearanceOpen(true);
                  break;
              }
              setIsMenuOpen(false);
            }} className="rounded-lg bg-gray-50">
              <Menu.Item key="wallets" icon={<WalletOutlined />} className="border-b border-gray-200">
                Кошельки
              </Menu.Item>
              <Menu.Item key="categories" icon={<SettingOutlined />} className="border-b border-gray-200">
                Категории
              </Menu.Item>
              <Menu.Item key="appearance">
                Цвет фона
              </Menu.Item>
            </Menu>
          </div>

          {/* Reset Data */}
          <div className="px-4">
            <h3 className="text-sm font-semibold text-gray-500 mb-2">Данные приложения</h3>
            <Popconfirm
              title={`Удалить все транзакции и кошельки пользователя ${currentUser}?`}
              onConfirm={() => {
                onResetUserData(currentUser);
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
        </div>
      </Drawer>

      <WalletSettings
        open={isWalletSettingsOpen}
        onClose={() => setIsWalletSettingsOpen(false)}
        wallets={wallets}
        onAdd={(wallet) => {
          onWalletAdd(wallet, currentUser);
        }}
        onUpdate={(wallet) => {
          onWalletUpdate(wallet, currentUser);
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

      <Modal
        title="Цвет фона"
        open={isAppearanceOpen}
        onCancel={() => setIsAppearanceOpen(false)}
        onOk={() => {
          onBackgroundChange(currentUser, appearanceColor);
          setIsAppearanceOpen(false);
        }}
        okText="Сохранить"
        cancelText="Отмена"
        width={360}
        centered
      >
        <div className="flex items-center gap-3">
          <ColorPicker
            value={appearanceColor}
            onChange={(value) => {
              const color = typeof value === 'string' ? value : value.toHexString();
              setAppearanceColor(color);
            }}
            showText
          />
          <span className="text-sm text-gray-500">Выберите цвет фона для пользователя.</span>
        </div>
      </Modal>
    </>
  );
};

export default Toolbar;