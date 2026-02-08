import React, { useMemo } from 'react';
import { Card, List, Tag, Popconfirm, Button, Empty, Typography, Space } from 'antd';
import { DeleteOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Transaction, Wallet, Category } from '../models/types';
import { formatCurrency } from '../utils/helpers';

const { Text } = Typography;

interface Props {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  onDelete: (id: string) => void;
}

const TransactionList: React.FC<Props> = ({ transactions, wallets, categories, onDelete }) => {
  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a, b) => {
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });
  }, [transactions]);

  const getWalletName = (walletId: string) => {
    return wallets.find((w) => w.id === walletId)?.name || 'Неизвестный кошелек';
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    return category ? { name: category.name, color: category.color } : { name: 'Без категории', color: 'var(--ml-muted)' };
  };

  const groupedByDate = useMemo(() => {
    const groups: { [key: string]: Transaction[] } = {};
    sortedTransactions.forEach((transaction) => {
      const dateKey = dayjs(transaction.date).format('DD.MM.YYYY');
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(transaction);
    });
    return groups;
  }, [sortedTransactions]);

  const totalExpenses = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  const totalIncome = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [transactions]);

  if (transactions.length === 0) {
    return (
      <Card title="История транзакций">
        <Empty description="Нет транзакций" />
      </Card>
    );
  }

  return (
    <Card
      title="История транзакций"
      extra={
        <Space>
          <Tag
            style={{
              fontSize: 14,
              padding: '4px 12px',
              background: 'var(--ml-surface-2)',
              borderColor: 'var(--ml-border)',
              color: 'var(--ml-danger)',
              borderRadius: 999,
            }}
          >
            Расходы: {formatCurrency(totalExpenses)}
          </Tag>
          <Tag
            style={{
              fontSize: 14,
              padding: '4px 12px',
              background: 'var(--ml-surface-2)',
              borderColor: 'var(--ml-border)',
              color: 'var(--ml-success)',
              borderRadius: 999,
            }}
          >
            Доходы: {formatCurrency(totalIncome)}
          </Tag>
        </Space>
      }
    >
      <List
        dataSource={Object.entries(groupedByDate)}
        renderItem={([date, dateTransactions]) => (
          <div key={date} style={{ marginBottom: 24 }}>
            <Text strong style={{ fontSize: 16, color: 'var(--ml-muted)' }}>
              {date}
            </Text>
            <List
              dataSource={dateTransactions}
              renderItem={(transaction) => {
                const category = getCategoryName(transaction.categoryId);
                const isExpense = transaction.type === 'expense';
                return (
                  <List.Item
                    style={{
                      backgroundColor: 'var(--ml-surface-2)',
                      marginTop: 8,
                      borderRadius: 12,
                      padding: '12px 16px',
                      border: '1px solid var(--ml-border)',
                    }}
                    actions={[
                      <Popconfirm
                        key="delete"
                        title="Удалить транзакцию?"
                        onConfirm={() => onDelete(transaction.id)}
                        okText="Да"
                        cancelText="Нет"
                      >
                        <Button danger icon={<DeleteOutlined />} size="small" />
                      </Popconfirm>,
                    ]}
                  >
                    <List.Item.Meta
                      avatar={
                        <div
                          style={{
                            fontSize: 24,
                            color: isExpense ? 'var(--ml-danger)' : 'var(--ml-success)',
                          }}
                        >
                          {isExpense ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
                        </div>
                      }
                      title={
                        <Space>
                          <Tag color={category.color}>{category.name}</Tag>
                          <Text>{getWalletName(transaction.walletId)}</Text>
                        </Space>
                      }
                      description={
                        <div>
                          {transaction.comment && (
                            <div style={{ marginBottom: 4, color: 'var(--ml-muted)' }}>
                              {transaction.comment}
                            </div>
                          )}
                          <Text
                            strong
                            style={{
                              fontSize: 18,
                              color: isExpense ? 'var(--ml-danger)' : 'var(--ml-success)',
                            }}
                          >
                            {isExpense ? '-' : '+'}
                            {formatCurrency(transaction.amount)}
                          </Text>
                        </div>
                      }
                    />
                  </List.Item>
                );
              }}
            />
          </div>
        )}
      />
    </Card>
  );
};

export default TransactionList;
