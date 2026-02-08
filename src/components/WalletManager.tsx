import React, { useState } from 'react';
import { Card, Button, Input, Modal, Form, InputNumber, Space, Tag, Popconfirm } from 'antd';
import { PlusOutlined, WalletOutlined, DeleteOutlined } from '@ant-design/icons';
import { Wallet } from '../models/types';
import { formatCurrency } from '../utils/helpers';
import { generateId } from '../utils/helpers';

interface Props {
  wallets: Wallet[];
  onAdd: (wallet: Wallet) => void;
  onDelete: (id: string) => void;
}

const WalletManager: React.FC<Props> = ({ wallets, onAdd, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const handleAdd = () => {
    form.validateFields().then((values) => {
      const newWallet: Wallet = {
        id: generateId(),
        name: values.name,
        balance: values.balance || 0,
        initialBalance: values.balance || 0,
      };
      onAdd(newWallet);
      form.resetFields();
      setIsModalOpen(false);
    });
  };

  const totalBalance = wallets.reduce((sum, wallet) => sum + wallet.balance, 0);

  return (
    <Card
      title={
        <span>
          <WalletOutlined /> Кошельки
        </span>
      }
      extra={
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setIsModalOpen(true)}
        >
          Добавить
        </Button>
      }
      style={{ marginBottom: 16 }}
    >
      <div style={{ marginBottom: 16 }}>
        <Tag
          style={{
            fontSize: 16,
            padding: '4px 12px',
            background: 'var(--ml-surface-2)',
            borderColor: 'var(--ml-border)',
            color: 'var(--ml-text)',
            borderRadius: 999,
          }}
        >
          Общий баланс: {formatCurrency(totalBalance)}
        </Tag>
      </div>
      <Space direction="vertical" style={{ width: '100%' }} size="middle">
        {wallets.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--ml-muted)', padding: 20 }}>
            Нет кошельков. Добавьте первый кошелек.
          </div>
        ) : (
          wallets.map((wallet) => (
            <Card
              key={wallet.id}
              size="small"
              style={{
                backgroundColor: 'var(--ml-surface-2)',
                borderColor: wallet.balance >= 0 ? 'var(--ml-success)' : 'var(--ml-danger)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 16 }}>{wallet.name}</div>
                  <div style={{ fontSize: 18, fontWeight: 'bold', color: wallet.balance >= 0 ? 'var(--ml-success)' : 'var(--ml-danger)' }}>
                    {formatCurrency(wallet.balance)}
                  </div>
                </div>
                <Popconfirm
                  title="Удалить кошелек?"
                  onConfirm={() => onDelete(wallet.id)}
                  okText="Да"
                  cancelText="Нет"
                >
                  <Button
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                  />
                </Popconfirm>
              </div>
            </Card>
          ))
        )}
      </Space>

      <Modal
        title="Новый кошелек"
        open={isModalOpen}
        onOk={handleAdd}
        onCancel={() => {
          setIsModalOpen(false);
          form.resetFields();
        }}
        okText="Добавить"
        cancelText="Отмена"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Название"
            rules={[{ required: true, message: 'Введите название кошелька' }]}
          >
            <Input placeholder="Например: Основной, Карта, Наличные" />
          </Form.Item>
          <Form.Item
            name="balance"
            label="Начальный баланс"
            initialValue={0}
          >
            <InputNumber
              style={{ width: '100%' }}
              placeholder="0"
              min={0}
              formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}
            />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default WalletManager;
