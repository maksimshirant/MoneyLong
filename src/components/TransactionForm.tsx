import React, { useState, useEffect } from 'react';
import { Card, Form, Select, InputNumber, Radio, Input, Button, DatePicker, Typography } from 'antd';
import { PlusOutlined, CalculatorOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Wallet, Category, Transaction, User } from '../models/types';
import { formatCurrency, generateId, evaluateExpression } from '../utils/helpers';

const { TextArea } = Input;
const { Text } = Typography;

interface Props {
  wallets: Wallet[];
  categories: Category[];
  user: User;
  onSubmit: (transaction: Transaction) => void;
  onWalletUpdate: (walletId: string, newBalance: number) => void;
}

const TransactionForm: React.FC<Props> = ({
  wallets,
  categories,
  user,
  onSubmit,
  onWalletUpdate,
}) => {
  const [form] = Form.useForm();
  const [calcValue, setCalcValue] = useState<string>('');
  const [calcResult, setCalcResult] = useState<number | null>(null);

  useEffect(() => {
    if (calcValue) {
      try {
        // Безопасная оценка математического выражения
        const sanitized = calcValue.replace(/[^0-9+\-*/().\s,]/g, '');
        const result = sanitized ? evaluateExpression(sanitized) : null;
        if (typeof result === 'number' && Number.isFinite(result)) {
          setCalcResult(result);
          form.setFieldsValue({ amount: Math.abs(result) });
        } else {
          setCalcResult(null);
        }
      } catch {
        setCalcResult(null);
      }
    } else {
      setCalcResult(null);
    }
  }, [calcValue, form]);

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      const wallet = wallets.find((w) => w.id === values.walletId);
      if (!wallet) return;

      const amount = values.amount;
      const isExpense = values.type === 'expense';
      const newBalance = isExpense
        ? wallet.balance - amount
        : wallet.balance + amount;

      if (isExpense && newBalance < 0) {
        // Можно добавить предупреждение, но разрешим отрицательный баланс
      }

      const transaction: Transaction = {
        id: generateId(),
        walletId: values.walletId,
        categoryId: values.categoryId,
        user,
        amount,
        type: values.type,
        comment: values.comment,
        date: values.date ? values.date.toISOString() : new Date().toISOString(),
      };

      onSubmit(transaction);
      onWalletUpdate(values.walletId, newBalance);
      form.resetFields();
      setCalcValue('');
      setCalcResult(null);
    });
  };

  const selectedWallet = Form.useWatch('walletId', form);
  const selectedType = Form.useWatch('type', form);
  const currentWallet = wallets.find((w) => w.id === selectedWallet);

  return (
    <Card
      title={
        <span>
          <PlusOutlined /> Новая транзакция
        </span>
      }
      style={{ marginBottom: 16 }}
    >
      <Form
        form={form}
        layout="vertical"
        initialValues={{
          type: 'expense',
          date: dayjs(),
        }}
      >
        <Form.Item
          name="type"
          label="Тип операции"
          rules={[{ required: true }]}
        >
          <Radio.Group>
            <Radio.Button value="expense">Расход</Radio.Button>
            <Radio.Button value="income">Доход</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name="walletId"
          label="Кошелек"
          rules={[{ required: true, message: 'Выберите кошелек' }]}
        >
          <Select placeholder="Выберите кошелек" size="large">
            {wallets.map((wallet) => (
              <Select.Option key={wallet.id} value={wallet.id}>
                {wallet.name} ({formatCurrency(wallet.balance)})
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        {currentWallet && (
          <div style={{ marginBottom: 16, padding: 12, backgroundColor: 'var(--ml-surface-2)', borderRadius: 12, border: '1px solid var(--ml-border)' }}>
            <Text>
              Текущий баланс: <strong>{formatCurrency(currentWallet.balance)}</strong>
              {selectedType === 'expense' && (
                <span style={{ color: 'var(--ml-danger)' }}>
                  {' → '}
                  {formatCurrency(currentWallet.balance - (form.getFieldValue('amount') || 0))}
                </span>
              )}
              {selectedType === 'income' && (
                <span style={{ color: 'var(--ml-success)' }}>
                  {' → '}
                  {formatCurrency(currentWallet.balance + (form.getFieldValue('amount') || 0))}
                </span>
              )}
            </Text>
          </div>
        )}

        <Form.Item
          name="categoryId"
          label="Категория"
          rules={[{ required: true, message: 'Выберите категорию' }]}
        >
          <Select placeholder="Выберите категорию" size="large">
            {categories.map((category) => (
              <Select.Option key={category.id} value={category.id}>
                <span style={{ color: category.color }}>●</span> {category.name}
              </Select.Option>
            ))}
          </Select>
        </Form.Item>

        <Card size="small" style={{ marginBottom: 16, backgroundColor: 'var(--ml-surface-2)', borderColor: 'var(--ml-border)' }}>
          <div style={{ marginBottom: 8 }}>
            <CalculatorOutlined /> Калькулятор
          </div>
          <Input
            placeholder="Введите выражение, например: 100 + 50 - 20"
            value={calcValue}
            onChange={(e) => setCalcValue(e.target.value)}
            style={{ marginBottom: 8 }}
          />
          {calcResult !== null && (
            <Text strong style={{ color: 'var(--ml-accent)' }}>
              Результат: {formatCurrency(calcResult)}
            </Text>
          )}
        </Card>

        <Form.Item
          name="amount"
          label="Сумма"
          rules={[
            { required: true, message: 'Введите сумму' },
            { type: 'number', min: 0.01, message: 'Сумма должна быть больше 0' },
          ]}
        >
          <InputNumber<number>
            style={{ width: '100%' }}
            size="large"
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

        <Form.Item name="date" label="Дата" rules={[{ required: true }]}>
          <DatePicker style={{ width: '100%' }} size="large" format="DD.MM.YYYY" />
        </Form.Item>

        <Form.Item name="comment" label="Комментарий">
          <TextArea rows={3} placeholder="Добавьте комментарий к транзакции" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit" size="large" block onClick={handleSubmit}>
            <PlusOutlined /> Добавить транзакцию
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default TransactionForm;
