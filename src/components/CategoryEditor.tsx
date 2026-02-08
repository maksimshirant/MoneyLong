import React, { useState } from 'react';
import { Card, Button, Modal, Form, Input, Select, Space, Tag, Popconfirm, ColorPicker } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, TagsOutlined } from '@ant-design/icons';
import * as Icons from '@ant-design/icons';
import { Category } from '../models/types';
import { generateId } from '../utils/helpers';

interface Props {
  categories: Category[];
  type: 'expense' | 'income';
  onAdd: (category: Category) => void;
  onUpdate: (category: Category) => void;
  onDelete: (id: string) => void;
}

const iconOptions = [
  'ShoppingCartOutlined',
  'CarOutlined',
  'PlayCircleOutlined',
  'MedicineBoxOutlined',
  'SkinOutlined',
  'HomeOutlined',
  'BookOutlined',
  'GiftOutlined',
  'DollarOutlined',
  'RiseOutlined',
  'LaptopOutlined',
  'ShoppingOutlined',
  'CoffeeOutlined',
  'RestOutlined',
  'PhoneOutlined',
  'WifiOutlined',
  'BankOutlined',
  'CreditCardOutlined',
  'PoundOutlined',
  'EuroOutlined',
];

const CategoryEditor: React.FC<Props> = ({ categories, type, onAdd, onUpdate, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [form] = Form.useForm();

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleAdd = () => {
    setEditingCategory(null);
    form.resetFields();
    form.setFieldsValue({ type, color: '#d68c1e' });
    setIsModalOpen(true);
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    form.setFieldsValue(category);
    setIsModalOpen(true);
  };

  const handleSubmit = () => {
    form.validateFields().then((values) => {
      const category: Category = {
        id: editingCategory?.id || generateId(),
        name: values.name,
        color: typeof values.color === 'string' ? values.color : values.color.toHexString(),
        icon: values.icon,
        type: values.type,
      };

      if (editingCategory) {
        onUpdate(category);
      } else {
        onAdd(category);
      }

      setIsModalOpen(false);
      form.resetFields();
      setEditingCategory(null);
    });
  };

  const renderIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent /> : null;
  };

  return (
    <>
      <Card
        title={
          <span>
            <TagsOutlined /> {type === 'expense' ? 'Категории расходов' : 'Категории доходов'}
          </span>
        }
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            Добавить
          </Button>
        }
        style={{ marginBottom: 16 }}
      >
        <Space wrap>
          {filteredCategories.length === 0 ? (
            <div style={{ color: 'var(--ml-muted)' }}>Нет категорий. Добавьте первую категорию.</div>
          ) : (
            filteredCategories.map((category) => (
              <div key={category.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Tag
                  color={category.color}
                  style={{
                    fontSize: 14,
                    padding: '6px 12px',
                    margin: 0,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                  }}
                  onClick={() => handleEdit(category)}
                >
                  {renderIcon(category.icon)}
                  {category.name}
                </Tag>
                <Space>
                  <Button
                    type="text"
                    icon={<EditOutlined />}
                    size="small"
                    onClick={() => handleEdit(category)}
                  />
                  <Popconfirm
                    title="Удалить категорию?"
                    onConfirm={() => onDelete(category.id)}
                    okText="Да"
                    cancelText="Нет"
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} size="small" />
                  </Popconfirm>
                </Space>
              </div>
            ))
          )}
        </Space>
      </Card>

      <Modal
        title={editingCategory ? 'Редактировать категорию' : 'Новая категория'}
        open={isModalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setIsModalOpen(false);
          form.resetFields();
          setEditingCategory(null);
        }}
        okText={editingCategory ? 'Сохранить' : 'Добавить'}
        cancelText="Отмена"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="Название"
            rules={[{ required: true, message: 'Введите название категории' }]}
          >
            <Input placeholder="Например: Еда, Транспорт" />
          </Form.Item>

          <Form.Item name="icon" label="Иконка" rules={[{ required: true, message: 'Выберите иконку' }]}>
            <Select placeholder="Выберите иконку" showSearch>
              {iconOptions.map((icon) => {
                const IconComponent = (Icons as any)[icon];
                return (
                  <Select.Option key={icon} value={icon}>
                    <Space>
                      {IconComponent ? <IconComponent /> : null}
                      {icon}
                    </Space>
                  </Select.Option>
                );
              })}
            </Select>
          </Form.Item>

          <Form.Item name="color" label="Цвет" rules={[{ required: true }]}>
            <ColorPicker showText />
          </Form.Item>

          <Form.Item name="type" hidden>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default CategoryEditor;
