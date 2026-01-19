import React, { useState, useEffect } from 'react';
import { Card, Radio, List, Button, Modal, Form, Select, InputNumber, Input, DatePicker, Space, Typography, Empty, TimePicker, Popover, Popconfirm } from 'antd';
import { PlusOutlined, ArrowUpOutlined, ArrowDownOutlined, CalculatorOutlined, CalendarOutlined, DeleteOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import * as Icons from '@ant-design/icons';
import { Transaction, Wallet, Category, User } from '../models/types';
import { formatCurrency, generateId, parseAmount, evaluateExpression } from '../utils/helpers';

const { TextArea } = Input;
const { Text } = Typography;

interface Props {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  walletId: string | null;
  user: User;
  onTransactionAdd: (transaction: Transaction) => void;
  onTransactionUpdate: (transaction: Transaction) => void;
  onTransactionDelete: (id: string) => void;
  onWalletUpdate: (walletId: string, newBalance: number) => void;
}

const TransactionView: React.FC<Props> = ({
  transactions,
  wallets,
  categories,
  walletId,
  user,
  onTransactionAdd,
  onTransactionUpdate,
  onTransactionDelete,
  onWalletUpdate,
}) => {
  const [transactionType, setTransactionType] = useState<'expense' | 'income'>('expense');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [calcValue, setCalcValue] = useState<string>('');
  const [calcResult, setCalcResult] = useState<number | null>(null);
  const [calcOpen, setCalcOpen] = useState(false);
  const [dateFilter, setDateFilter] = useState<'all' | 'day' | 'range'>('all');
  const [selectedDate, setSelectedDate] = useState<Dayjs | null>(null);
  const [dateRange, setDateRange] = useState<[Dayjs | null, Dayjs | null]>([null, null]);
  const [form] = Form.useForm();

  // Калькулятор
  useEffect(() => {
    if (calcValue) {
      try {
        const sanitized = calcValue.replace(/[^0-9+\-*/().\s,]/g, '');
        const result = sanitized ? evaluateExpression(sanitized) : null;
        setCalcResult(result);
      } catch {
        setCalcResult(null);
      }
    } else {
      setCalcResult(null);
    }
  }, [calcValue]);

  const handleCalcApply = () => {
    if (calcResult !== null) {
      form.setFieldsValue({ amount: Math.abs(calcResult) });
      setCalcOpen(false);
      setCalcValue('');
      setCalcResult(null);
    }
  };

  if (!walletId) {
    return (
      <Card className="text-center py-10">
        <Empty description="Выберите кошелек для просмотра транзакций" />
      </Card>
    );
  }

  const currentWallet = wallets.find((w) => w.id === walletId);
  let filteredTransactions = transactions.filter(
    (t) => t.walletId === walletId && t.type === transactionType
  );

  // Фильтрация по дате
  if (dateFilter === 'day' && selectedDate) {
    const dayStart = selectedDate.startOf('day').toISOString();
    const dayEnd = selectedDate.endOf('day').toISOString();
    filteredTransactions = filteredTransactions.filter(
      (t) => t.date >= dayStart && t.date <= dayEnd
    );
  } else if (dateFilter === 'range' && dateRange[0] && dateRange[1]) {
    const rangeStart = dateRange[0].startOf('day').toISOString();
    const rangeEnd = dateRange[1].endOf('day').toISOString();
    filteredTransactions = filteredTransactions.filter(
      (t) => t.date >= rangeStart && t.date <= rangeEnd
    );
  }

  // Сортировка по дате (новые сначала)
  filteredTransactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Группировка по датам
  const groupedByDate: { [key: string]: Transaction[] } = {};
  filteredTransactions.forEach((transaction) => {
    const dateKey = dayjs(transaction.date).format('YYYY-MM-DD');
    if (!groupedByDate[dateKey]) {
      groupedByDate[dateKey] = [];
    }
    groupedByDate[dateKey].push(transaction);
  });

  // Сортировка дат (новые сначала)
  const sortedDates = Object.keys(groupedByDate).sort((a, b) => {
    return new Date(b).getTime() - new Date(a).getTime();
  });

  const filteredCategories = categories.filter((c) => c.type === transactionType);
  const total = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);

  const handleAddClick = () => {
    setEditingTransaction(null);
    form.resetFields();
    form.setFieldsValue({
      type: transactionType,
      walletId: walletId,
      date: dayjs(),
      time: dayjs(),
    });
    setIsModalOpen(true);
  };

  const handleEditClick = (transaction: Transaction) => {
    setEditingTransaction(transaction);
    const dateTime = dayjs(transaction.date);
    form.setFieldsValue({
      ...transaction,
      date: dateTime,
      time: dateTime,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      const wallet = wallets.find((w) => w.id === walletId);
      if (!wallet) return;

      const isEdit = !!editingTransaction;
      let oldAmount = 0;
      let oldType: 'expense' | 'income' = 'expense';

      if (isEdit && editingTransaction) {
        oldAmount = editingTransaction.amount;
        oldType = editingTransaction.type;
      }

      const amount = parseAmount(values.amount);
      if (!amount || amount <= 0) {
        return;
      }

      const isExpense = values.type === 'expense';
      let newBalance = wallet.balance;

      if (isEdit) {
        const oldBalanceChange = oldType === 'expense' ? oldAmount : -oldAmount;
        newBalance = wallet.balance + oldBalanceChange;
      }

      const balanceChange = isExpense ? -amount : amount;
      newBalance = newBalance + balanceChange;

      // Объединяем дату и время
      const date = values.date || dayjs();
      const time = values.time || dayjs();
      const dateTime = date.hour(time.hour()).minute(time.minute()).second(0).millisecond(0);

      const transaction: Transaction = {
        id: editingTransaction?.id || generateId(),
        walletId: walletId,
        categoryId: values.categoryId,
        user: user,
        amount,
        type: values.type,
        comment: values.comment,
        date: dateTime.toISOString(),
      };

      if (isEdit) {
        onTransactionUpdate(transaction);
      } else {
        onTransactionAdd(transaction);
      }

      onWalletUpdate(walletId, newBalance);
      handleModalClose();
    }).catch((error) => {
      console.error('Validation error:', error);
    });
  };

  const handleDelete = (transaction: Transaction) => {
    const wallet = wallets.find((w) => w.id === transaction.walletId);
    if (!wallet) return;

    const balanceChange = transaction.type === 'expense' ? transaction.amount : -transaction.amount;
    const newBalance = wallet.balance + balanceChange;

    onTransactionDelete(transaction.id);
    onWalletUpdate(transaction.walletId, newBalance);
  };

  const handleDeleteFromModal = () => {
    if (!editingTransaction) return;
    handleDelete(editingTransaction);
    handleModalClose();
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    form.resetFields();
    setEditingTransaction(null);
    setCalcValue('');
    setCalcResult(null);
  };

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((c) => c.id === categoryId);
    return category ? { name: category.name, color: category.color, icon: category.icon } : { name: 'Без категории', color: '#999', icon: undefined };
  };

  const renderIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent /> : null;
  };

  const getDayTotal = (dayTransactions: Transaction[]) => {
    return dayTransactions.reduce((sum, t) => sum + t.amount, 0);
  };

  const calculatorContent = (
    <div className="w-80 p-4">
      <div className="mb-3">
        <Text strong>Калькулятор</Text>
      </div>
      <Input
        placeholder="Например: 100 + 50.5 - 20.25"
        value={calcValue}
        onChange={(e) => setCalcValue(e.target.value)}
        className="mb-3"
      />
      {calcResult !== null && (
        <div className="mb-3">
          <Text strong className="text-blue-600 text-lg">
            Результат: {formatCurrency(calcResult)}
          </Text>
        </div>
      )}
      <div className="flex gap-2">
        <Button type="primary" onClick={handleCalcApply} className="flex-1">
          Применить
        </Button>
        <Button onClick={() => {
          setCalcOpen(false);
          setCalcValue('');
          setCalcResult(null);
        }}>
          Отмена
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <Card className="card">
        {/* Заголовок с выбором типа и фильтрами */}
        <div className="mb-6">
          <div className="flex justify-center mb-4">
            <Radio.Group
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              buttonStyle="solid"
              size="large"
            >
              <Radio.Button value="expense">
                <ArrowDownOutlined /> Расходы
              </Radio.Button>
              <Radio.Button value="income">
                <ArrowUpOutlined /> Доходы
              </Radio.Button>
            </Radio.Group>
          </div>

          {/* Фильтры по дате */}
          <div className="flex gap-2 justify-center mb-4">
            <Button
              type={dateFilter === 'all' ? 'primary' : 'default'}
              onClick={() => setDateFilter('all')}
            >
              Все
            </Button>
            <Button
              type={dateFilter === 'day' ? 'primary' : 'default'}
              icon={<CalendarOutlined />}
              onClick={() => setDateFilter('day')}
            >
              День
            </Button>
            <Button
              type={dateFilter === 'range' ? 'primary' : 'default'}
              icon={<CalendarOutlined />}
              onClick={() => setDateFilter('range')}
            >
              Период
            </Button>
          </div>

          {dateFilter === 'day' && (
            <div className="flex justify-center mb-4">
              <DatePicker
                value={selectedDate}
                onChange={(date) => setSelectedDate(date)}
                format="DD.MM.YYYY"
                placeholder="Выберите день"
              />
            </div>
          )}

          {dateFilter === 'range' && (
            <div className="flex justify-center mb-4">
              <DatePicker.RangePicker
                value={dateRange}
                onChange={(dates) => setDateRange(dates as [Dayjs | null, Dayjs | null])}
                format="DD.MM.YYYY"
              />
            </div>
          )}
        </div>

        {/* Итоги и добавление */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
          {dateFilter !== 'all' ? (
            <div>
              <Text className="text-gray-600">
                {transactionType === 'expense' ? 'Всего потрачено: ' : 'Всего получено: '}
              </Text>
              <Text
                strong
                className="text-base ml-2"
                style={{ color: currentWallet?.color || '#1890ff' }}
              >
                {formatCurrency(total)}
              </Text>
            </div>
          ) : (
            <div />
          )}
          <Button type="primary" icon={<PlusOutlined />} size="large" onClick={handleAddClick}>
            Добавить
          </Button>
        </div>

        {/* Список транзакций */}
        {sortedDates.length === 0 ? (
          <Empty description="Нет транзакций" />
        ) : (
          <div className="space-y-6">
            {sortedDates.map((dateKey) => {
              const dayTransactions = groupedByDate[dateKey].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
              );
              const dayTotal = getDayTotal(dayTransactions);
              const date = dayjs(dateKey);

              return (
                <div key={dateKey} className="space-y-3">
                  <div className="flex justify-between items-center pb-2 border-b border-gray-200">
                    <div>
                      <Text strong className="text-lg">
                        {date.format('D MMMM')}
                      </Text>
                      <Text className="text-gray-500 ml-2">
                        {dayTransactions.length} {dayTransactions.length === 1 ? 'транзакция' : 'транзакций'}
                      </Text>
                    </div>
                    <Text strong className="text-xs text-gray-500">
                      {formatCurrency(dayTotal)}
                    </Text>
                  </div>

                  <List
                    dataSource={dayTransactions}
                    renderItem={(transaction) => {
                      const category = getCategoryName(transaction.categoryId);

                      return (
                        <List.Item
                          className="bg-gray-50 rounded-lg mb-2 p-4 cursor-pointer transition-all hover:bg-gray-100 hover:shadow-sm"
                          onClick={() => handleEditClick(transaction)}
                        >
                          <List.Item.Meta
                            avatar={
                              <div
                                className="w-12 h-12 rounded-full flex items-center justify-center text-white text-xl"
                                style={{ backgroundColor: category.color || '#1890ff' }}
                              >
                                {renderIcon(category.icon)}
                              </div>
                            }
                            title={
                              <div className="flex items-center gap-2">
                                <Text strong>{category.name}</Text>
                                {transaction.comment && (
                                  <Text className="text-gray-500 text-sm">
                                    {transaction.comment}
                                  </Text>
                                )}
                              </div>
                            }
                            description={
                              <Text className="text-gray-500 text-sm">
                                {dayjs(transaction.date).format('HH:mm')}
                              </Text>
                            }
                          />
                          <div>
                            <Text
                              strong
                              className={`text-xl ${transaction.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}
                            >
                              {transaction.type === 'expense' ? '-' : '+'}
                              {formatCurrency(transaction.amount)}
                            </Text>
                          </div>
                        </List.Item>
                      );
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Modal
        title={editingTransaction ? 'Редактировать транзакцию' : 'Новая транзакция'}
        open={isModalOpen}
        onCancel={handleModalClose}
        width={600}
        className="rounded-xl"
        footer={
          <div className="flex items-center justify-between w-full">
            <div>
              {editingTransaction && (
                <Popconfirm
                  title="Удалить транзакцию?"
                  onConfirm={handleDeleteFromModal}
                  okText="Да"
                  cancelText="Нет"
                >
                  <Button danger className="text-red-500">
                    <DeleteOutlined /> Удалить
                  </Button>
                </Popconfirm>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button onClick={handleModalClose}>Отмена</Button>
              <Button type="primary" onClick={handleSubmit}>
                {editingTransaction ? 'Сохранить' : 'Добавить'}
              </Button>
            </div>
          </div>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" hidden>
            <Input />
          </Form.Item>
          <Form.Item
            name="categoryId"
            label="Категория"
            rules={[{ required: true, message: 'Выберите категорию' }]}
          >
            <Select placeholder="Выберите категорию" size="large">
              {filteredCategories.map((category) => (
                <Select.Option key={category.id} value={category.id}>
                  <Space>
                    {renderIcon(category.icon)}
                    <span style={{ color: category.color }}>{category.name}</span>
                  </Space>
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="amount"
            label="Сумма"
            rules={[
              { required: true, message: 'Введите сумму' },
              { type: 'number', min: 0.01, message: 'Сумма должна быть больше 0' },
            ]}
          >
            <InputNumber<number>
              className="w-full"
              size="large"
              placeholder="0.00"
              min={0}
              step={0.01}
              precision={2}
              formatter={(value) => {
                if (value === null || value === undefined) return '';
                const str = value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
                return str;
              }}
              parser={(value) => {
                if (!value) return 0;
                // Поддержка и точки, и запятой
                const cleaned = value.replace(/\s/g, '').replace(',', '.');
                const parsed = parseFloat(cleaned);
                return Number.isNaN(parsed) ? 0 : parsed;
              }}
              addonAfter={
                <Popover
                  content={calculatorContent}
                  title={null}
                  trigger="click"
                  open={calcOpen}
                  onOpenChange={setCalcOpen}
                  placement="bottomRight"
                >
                  <Button icon={<CalculatorOutlined />} type="text" />
                </Popover>
              }
            />
          </Form.Item>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item name="date" label="Дата" rules={[{ required: true }]}>
              <DatePicker className="w-full" size="large" format="DD.MM.YYYY" />
            </Form.Item>
            <Form.Item name="time" label="Время" rules={[{ required: true }]}>
              <TimePicker className="w-full" size="large" format="HH:mm" />
            </Form.Item>
          </div>

          <Form.Item name="comment" label="Комментарий">
            <TextArea rows={3} placeholder="Добавьте комментарий" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default TransactionView;
