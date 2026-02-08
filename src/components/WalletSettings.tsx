import React, { useMemo, useState } from 'react';
import { Modal, Form, Input, Button, Popconfirm, ColorPicker, InputNumber, Typography } from 'antd';
import { DeleteOutlined, WalletOutlined } from '@ant-design/icons';
import * as Icons from '@ant-design/icons';
import { Wallet } from '../models/types';
import { formatCurrency, generateId } from '../utils/helpers';
import { iconOptions } from './iconOptions';

const { Text } = Typography;

interface Props {
  open: boolean;
  onClose: () => void;
  wallets: Wallet[];
  onAdd: (wallet: Wallet) => void;
  onUpdate: (wallet: Wallet) => void;
  onDelete: (id: string) => void;
}

const WalletSettings: React.FC<Props> = ({ open, onClose, wallets, onAdd, onUpdate, onDelete }) => {
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();
  const selectedIcon = Form.useWatch('icon', form);
  const availableIcons = useMemo(
    () => iconOptions.filter((icon) => (Icons as any)[icon.value]),
    []
  );

  const handleEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    form.setFieldsValue({
      name: wallet.name,
      color: wallet.color || '#d68c1e',
      icon: wallet.icon || 'WalletOutlined',
    });
    setIsEditModalOpen(true);
  };

  const handleAdd = () => {
    setEditingWallet(null);
    form.resetFields();
    form.setFieldsValue({ color: '#d68c1e', icon: 'WalletOutlined', balance: 0 });
    setIsEditModalOpen(true);
  };

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      const color = typeof values.color === 'string' ? values.color : values.color.toHexString();

      if (editingWallet) {
        const updatedWallet: Wallet = {
          ...editingWallet,
          name: values.name,
          color,
          icon: values.icon,
        };
        onUpdate(updatedWallet);
      } else {
        const balance = Number(values.balance || 0);
        const newWallet: Wallet = {
          id: generateId(),
          name: values.name,
          balance,
          initialBalance: balance,
          color,
          icon: values.icon,
        };
        onAdd(newWallet);
      }

      setIsEditModalOpen(false);
      form.resetFields();
      setEditingWallet(null);
    });
  };

  const handleDelete = () => {
    if (editingWallet) {
      onDelete(editingWallet.id);
      setIsEditModalOpen(false);
      form.resetFields();
      setEditingWallet(null);
    }
  };

  const renderIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent /> : null;
  };

  return (
    <>
      <Modal
        title={
          <div className="flex items-center gap-2">
            <WalletOutlined />
            <span>Настройки кошельков</span>
          </div>
        }
        open={open}
        onCancel={onClose}
        footer={null}
        width={{ xs: '90%', sm: 600, md: 700 }}
        centered
        className="rounded-xl"
      >
        <div className="space-y-4">
          <Button type="primary" className="w-full ml-btn-primary" onClick={handleAdd}>
            Добавить кошелек
          </Button>
          {wallets.length === 0 ? (
            <div className="text-[var(--ml-muted)] text-center py-4">Нет кошельков</div>
          ) : (
            <div className="space-y-2">
              {wallets.map((wallet) => (
                <div
                  key={wallet.id}
                  className="ml-option-item flex items-center justify-between p-3 cursor-pointer"
                  onClick={() => handleEdit(wallet)}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--ml-accent-text)] text-xl"
                      style={{ backgroundColor: wallet.color || 'var(--ml-accent)' }}
                    >
                      {renderIcon(wallet.icon || 'WalletOutlined')}
                    </div>
                    <div>
                      <div className="font-medium">{wallet.name}</div>
                      <Text className="text-[var(--ml-muted)] text-sm">{formatCurrency(wallet.balance)}</Text>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <Modal
        title={editingWallet ? 'Редактировать кошелек' : 'Новый кошелек'}
        open={isEditModalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setIsEditModalOpen(false);
          form.resetFields();
          setEditingWallet(null);
        }}
        okText={editingWallet ? 'Сохранить' : 'Добавить'}
        cancelText="Отмена"
        width={{ xs: '90%', sm: 500 }}
        centered
        footer={[
          editingWallet && (
            <Popconfirm
              key="delete"
              title="Удалить кошелек?"
              onConfirm={handleDelete}
              okText="Да"
              cancelText="Нет"
            >
              <Button danger className="mr-auto">
                <DeleteOutlined /> Удалить
              </Button>
            </Popconfirm>
          ),
          <Button key="cancel" onClick={() => setIsEditModalOpen(false)}>
            Отмена
          </Button>,
          <Button key="submit" type="primary" className="ml-btn-primary" onClick={handleSubmit}>
            {editingWallet ? 'Сохранить' : 'Добавить'}
          </Button>,
        ].filter(Boolean)}
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Название"
            rules={[{ required: true, message: 'Введите название кошелька' }]}
          >
            <Input placeholder="Например: Основной, Карта, Наличные" />
          </Form.Item>

      {!editingWallet && (
        <Form.Item
          name="balance"
          label="Начальный баланс"
          initialValue={0}
          rules={[{ type: 'number', min: 0, message: 'Баланс не может быть отрицательным' }]}
        >
          <InputNumber<number>
            className="w-full"
            placeholder="0"
            min={0}
            step={0.01}
            formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
            parser={(value) => {
              if (!value) return 0;
              const cleaned = value.replace(/\s/g, '').replace(',', '.');
              const parsed = parseFloat(cleaned);
              return Number.isNaN(parsed) ? 0 : parsed;
            }}
          />
        </Form.Item>
      )}

          <Form.Item name="icon" label="Иконка" rules={[{ required: true, message: 'Выберите иконку' }]}>
            <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-56 overflow-auto">
              {availableIcons.map((icon) => {
                const IconComponent = (Icons as any)[icon.value];
                const isActive = selectedIcon === icon.value;
                return (
                  <Button
                    key={icon.value}
                    type="default"
                    className={`ml-icon-option ${isActive ? 'is-selected' : ''}`}
                    onClick={() => form.setFieldsValue({ icon: icon.value })}
                    title={icon.label}
                  >
                    {IconComponent ? <IconComponent /> : null}
                  </Button>
                );
              })}
            </div>
          </Form.Item>

          <Form.Item name="color" label="Цвет" rules={[{ required: true }]}>
            <ColorPicker showText />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default WalletSettings;
