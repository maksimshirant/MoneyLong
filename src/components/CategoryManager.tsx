import React, { useState } from 'react';
import { Card, Button, Input, Modal, Form, Space, Tag, Popconfirm } from 'antd';
import { PlusOutlined, TagsOutlined, DeleteOutlined } from '@ant-design/icons';
import { Category } from '../models/types';
import { generateId } from '../utils/helpers';

const categoryColors = [
  '#ff4d4f', '#ff7a45', '#ffa940', '#ffc53d', '#bae637',
  '#73d13d', '#36cfc9', '#40a9ff', '#597ef7', '#9254de',
  '#f759ab', '#ff85c0'
];

interface Props {
  categories: Category[];
  onAdd: (category: Category) => void;
  onDelete: (id: string) => void;
}

const CategoryManager: React.FC<Props> = ({ categories, onAdd, onDelete }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form] = Form.useForm();

  const handleAdd = () => {
    form.validateFields().then((values) => {
      const colorIndex = categories.length % categoryColors.length;
      const newCategory: Category = {
        id: generateId(),
        name: values.name,
        color: categoryColors[colorIndex],
        type: 'expense',
      };
      onAdd(newCategory);
      form.resetFields();
      setIsModalOpen(false);
    });
  };

  return (
    <Card
      title={
        <span>
          <TagsOutlined /> Категории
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
      <Space wrap>
        {categories.length === 0 ? (
          <div style={{ color: 'var(--ml-muted)' }}>Нет категорий. Добавьте первую категорию.</div>
        ) : (
          categories.map((category) => (
            <div key={category.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <Tag color={category.color} style={{ fontSize: 14, padding: '4px 12px', margin: 0 }}>
                {category.name}
              </Tag>
              <Popconfirm
                title="Удалить категорию?"
                onConfirm={() => onDelete(category.id)}
                okText="Да"
                cancelText="Нет"
              >
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  size="small"
                  type="text"
                />
              </Popconfirm>
            </div>
          ))
        )}
      </Space>

      <Modal
        title="Новая категория"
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
            label="Название категории"
            rules={[{ required: true, message: 'Введите название категории' }]}
          >
            <Input placeholder="Например: Еда, Транспорт, Развлечения" />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default CategoryManager;
