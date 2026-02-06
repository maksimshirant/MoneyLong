import React, { useState, useEffect } from 'react';
import { Card, Radio, List, Button, Modal, Form, Select, InputNumber, Input, DatePicker, Space, Typography, Empty, TimePicker, Popover, Popconfirm, Dropdown, Menu } from 'antd';
import { PlusOutlined, ArrowUpOutlined, ArrowDownOutlined, CalculatorOutlined, CalendarOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import * as Icons from '@ant-design/icons';
import { Transaction, Wallet, Category } from '../models/types';
import { formatCurrency, generateId, parseAmount, evaluateExpression } from '../utils/helpers';

const { TextArea } = Input;
const { Text } = Typography;

interface Props {
  transactions: Transaction[];
  wallets: Wallet[];
  categories: Category[];
  walletId: string | null;
  user: string;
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

  const handleCalcClear = () => {
    setCalcValue('');
    setCalcResult(null);
  };

  const handleCalcPress = (value: string) => {
    if (value === '=') {
      handleCalcApply();
    } else if (value === 'C') {
      handleCalcClear();
    } else {
      setCalcValue(prev => prev + value);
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

  const calculatorButtons = [
    ['7', '8', '9', '/'],
    ['4', '5', '6', '*'],
    ['1', '2', '3', '-'],
    ['0', '.', '=', '+'],
    ['C'],
  ];

  const calculatorContent = (
    <div className="w-full sm:w-80 p-4">
      <div className="mb-3">
        <Text strong>Калькулятор</Text>
      </div>
      <div className="mb-3 p-3 bg-gray-100 rounded-lg text-right min-h-[60px] flex flex-col justify-center">
        <Text className="text-sm text-gray-600">{calcValue}</Text>
        {calcResult !== null && (
          <Text strong className="text-blue-600 text-lg">
            = {formatCurrency(calcResult)}
          </Text>
        )}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {calculatorButtons.map((row, rowIndex) => (
          <React.Fragment key={rowIndex}>
            {row.map((btn) => (
              <Button
                key={btn}
                type={btn === '=' ? 'primary' : btn === 'C' ? 'default' : 'default'}
                danger={btn === 'C'}
                onClick={() => handleCalcPress(btn)}
                className={`h-12 ${btn === 'C' ? 'col-span-4' : ''}`}
              >
                {btn}
              </Button>
            ))}
          </React.Fragment>
        ))}
      </div>
    </div>
  );

  // Date filter menu for mobile
  const dateFilterMenu = (
    <Menu
      selectedKeys={[dateFilter]}
      onClick={({ key }) => setDateFilter(key as 'all' | 'day' | 'range')}
    >
      <Menu.Item key="all">Все</Menu.Item>
      <Menu.Item key="day">День</Menu.Item>
      <Menu.Item key="range">Период</Menu.Item>
    </Menu>
  );

  return (
    <>
      {/* Mobile: Full width card without container */}
      <div className="sm:hidden ">
        {/* Заголовок с выбором типа и фильтрами */}
        <div className="mb-4">
          <div className="flex justify-center mb-3">
            <Radio.Group
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value)}
              buttonStyle="solid"
              size="large"
            >
              <Radio.Button value="expense">
                <ArrowDownOutlined />
              </Radio.Button>
              <Radio.Button value="income">
                <ArrowUpOutlined />
              </Radio.Button>
            </Radio.Group>
          </div>

          {/* Фильтры по дате - Dropdown */}
          <div className="flex justify-center mb-3">
            <Dropdown overlay={dateFilterMenu} trigger={['click']} placement="bottom">
              <Button size="middle">
                <CalendarOutlined />
                <span className="ml-1">
                  {dateFilter === 'all' ? 'Все' : dateFilter === 'day' ? 'День' : 'Период'}
                </span>
              </Button>
            </Dropdown>
          </div>

          {dateFilter === 'day' && (
            <div className="flex justify-center mb-3">
              <DatePicker
                value={selectedDate}
                onChange={(date) => setSelectedDate(date)}
                format="DD.MM.YYYY"
                placeholder="Выберите день"
                size="middle"
              />
            </div>
          )}

          {dateFilter === 'range' && (
            <div className="flex justify-center mb-3">
              <DatePicker.RangePicker
                value={dateRange}
                onChange={(dates) => setDateRange(dates as [Dayjs | null, Dayjs | null])}
                format="DD.MM.YYYY"
                size="middle"
              />
            </div>
          )}
        </div>

        {/* Итоги */}
        <div className="flex justify-center mb-4">
          {dateFilter !== 'all' && (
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
          )}
        </div>

        {/* Список транзакций */}
        {sortedDates.length === 0 ? (
          <Empty description="Нет транзакций" />
        ) : (
          <div className="space-y-4 px-4">
            {sortedDates.map((dateKey) => {
              const dayTransactions = groupedByDate[dateKey].sort(
                (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
              );
              const dayTotal = getDayTotal(dayTransactions);
              const date = dayjs(dateKey);

              return (
                <div key={dateKey} className="space-y-2">
                  <div className="flex justify-between items-center pb-1 border-b border-gray-200">
                    <div>
                      <Text strong className="text-sm">
                        {date.format('D MMMM')}
                      </Text>
                      <Text className="text-gray-500 ml-2 text-xs">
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
                          className="bg-gray-50 rounded-lg mb-2 p-4 cursor-pointer transition-all hover:bg-gray-100"
                          onClick={() => handleEditClick(transaction)}
                        >
                          <List.Item.Meta
                            avatar={
                              <div
                                className="w-8 h-8 ml-3 rounded-full flex items-center justify-center text-white text-sm"
                                style={{ backgroundColor: category.color || '#1890ff' }}
                              >
                                {renderIcon(category.icon)}
                              </div>
                            }
                            title={
                              <div className="flex items-center gap-2">
                                <Text strong className="text-sm">{category.name}</Text>
                              </div>
                            }
                            description={
                              transaction.comment && (
                                <Text className="text-gray-500 text-xs">
                                  {transaction.comment}
                                </Text>
                              )
                            }
                          />
                          <div>
                            <Text
                              strong
                              className={`text-sm mr-3 ${transaction.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}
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
      </div>

      {/* Desktop: Original card with container */}
      <div className="hidden sm:block">
        <Card className="card mx-2 sm:mx-0">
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
            <div className="flex flex-wrap gap-2 justify-center mb-4">
              <Button
                type={dateFilter === 'all' ? 'primary' : 'default'}
                onClick={() => setDateFilter('all')}
                size="middle"
              >
                Все
              </Button>
              <Button
                type={dateFilter === 'day' ? 'primary' : 'default'}
                icon={<CalendarOutlined />}
                onClick={() => setDateFilter('day')}
                size="middle"
              >
                День
              </Button>
              <Button
                type={dateFilter === 'range' ? 'primary' : 'default'}
                icon={<CalendarOutlined />}
                onClick={() => setDateFilter('range')}
                size="middle"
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
                  size="large"
                />
              </div>
            )}

            {dateFilter === 'range' && (
              <div className="flex justify-center mb-4">
                <DatePicker.RangePicker
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates as [Dayjs | null, Dayjs | null])}
                  format="DD.MM.YYYY"
                  size="large"
                />
              </div>
            )}
          </div>

          {/* Итоги и добавление */}
          <div className="flex flex-col sm:flex-row justify-between items-center mb-6 pb-4 border-b border-gray-200 gap-4">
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
                                  className="w-12 h-12 ml-4 rounded-full flex items-center justify-center text-white text-xl"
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
                                className={`text-xl mr-4 ${transaction.type === 'expense' ? 'text-red-500' : 'text-green-500'}`}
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
      </div>

      {/* Fixed "Добавить" button on mobile */}
      <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 sm:hidden z-40">
        <Button
          type="primary"
          icon={<PlusOutlined />}
          size="large"
          style={{ width: '56px', height: '56px', borderRadius: '50%', minWidth: '56px' }}
          className="shadow-lg"
          onClick={handleAddClick}
        />
      </div>

      <Modal
        title={editingTransaction ? 'Редактировать транзакцию' : 'Новая транзакция'}
        open={isModalOpen}
        onCancel={handleModalClose}
        width={{ xs: '90%', sm: 600 }}
        centered
        className="rounded-xl"
        footer={
          <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-3">
            <div className="sm:hidden">
              {editingTransaction && (
                <Dropdown overlay={
                  <Menu>
                    <Menu.Item key="delete" danger onClick={handleDeleteFromModal}>
                      <DeleteOutlined /> Удалить
                    </Menu.Item>
                  </Menu>
                } placement="bottomRight">
                  <Button type="text" icon={<MoreOutlined />} />
                </Dropdown>
              )}
            </div>
            <div className="hidden sm:block">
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
        <Form form={form} layout="vertical" className="sm:space-y-4 space-y-3">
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

          {/* Mobile: Show calculator directly */}
          <div className="sm:hidden">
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
              />
            </Form.Item>

            <div className="mb-3">
              <Text strong>Калькулятор</Text>
            </div>
            <div className="mb-3 p-3 bg-gray-100 rounded-lg text-right min-h-[60px] flex flex-col justify-center">
              <Text className="text-sm text-gray-600">{calcValue}</Text>
              {calcResult !== null && (
                <Text strong className="text-blue-600 text-lg">
                  = {formatCurrency(calcResult)}
                </Text>
              )}
            </div>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {calculatorButtons.map((row, rowIndex) => (
                <React.Fragment key={rowIndex}>
                  {row.map((btn) => (
                    <Button
                      key={btn}
                      type={btn === '=' ? 'primary' : btn === 'C' ? 'default' : 'default'}
                      danger={btn === 'C'}
                      onClick={() => handleCalcPress(btn)}
                      className={`h-12 ${btn === 'C' ? 'col-span-4' : ''}`}
                    >
                      {btn}
                    </Button>
                  ))}
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Desktop: Show calculator as popover */}
          <div className="hidden sm:block">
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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