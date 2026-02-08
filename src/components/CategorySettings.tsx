import React, { useMemo, useState } from 'react';
import { Modal, Tabs, Form, Input, Button, Popconfirm, ColorPicker } from 'antd';
import { DeleteOutlined, TagsOutlined } from '@ant-design/icons';
import * as Icons from '@ant-design/icons';
import { Category } from '../models/types';
import { generateId } from '../utils/helpers';
import { iconOptions } from './iconOptions';

interface Props {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  onAdd: (category: Category) => void;
  onUpdate: (category: Category) => void;
  onDelete: (id: string) => void;
}

const CategorySettings: React.FC<Props> = ({
  open,
  onClose,
  categories,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [form] = Form.useForm();
  const selectedIcon = Form.useWatch('icon', form);

  const availableIcons = useMemo(
    () => iconOptions.filter((icon) => (Icons as any)[icon.value]),
    []
  );

  const expenseCategories = categories.filter((c) => c.type === 'expense');
  const incomeCategories = categories.filter((c) => c.type === 'income');

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    form.setFieldsValue(category);
    setIsEditModalOpen(true);
  };

  const handleAdd = (type: 'expense' | 'income') => {
    setEditingCategory(null);
    form.resetFields();
    form.setFieldsValue({ type, color: '#d68c1e' });
    setIsEditModalOpen(true);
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

      setIsEditModalOpen(false);
      form.resetFields();
      setEditingCategory(null);
    });
  };

  const handleDelete = () => {
    if (editingCategory) {
      onDelete(editingCategory.id);
      setIsEditModalOpen(false);
      form.resetFields();
      setEditingCategory(null);
    }
  };

  const renderIcon = (iconName?: string) => {
    if (!iconName) return null;
    const IconComponent = (Icons as any)[iconName];
    return IconComponent ? <IconComponent /> : null;
  };

  const renderCategoryList = (cats: Category[]) => (
    <div className="space-y-2">
      {cats.length === 0 ? (
        <div className="text-[var(--ml-muted)] text-center py-4">Нет категорий</div>
      ) : (
        cats.map((category) => (
          <div
            key={category.id}
            className="ml-option-item flex items-center justify-between p-3 cursor-pointer"
            onClick={() => handleEdit(category)}
          >
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center text-[var(--ml-accent-text)] text-xl"
                style={{ backgroundColor: category.color || 'var(--ml-accent)' }}
              >
                {renderIcon(category.icon)}
              </div>
              <span className="font-medium">{category.name}</span>
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <>
      <Modal
        title={
          <div className="flex items-center gap-2">
            <TagsOutlined />
            <span>Настройки категорий</span>
          </div>
        }
        open={open}
        onCancel={onClose}
        footer={null}
        width={{ xs: '90%', sm: 600, md: 700 }}
        centered
        className="rounded-xl"
      >
        <Tabs
          className="ml-tight-tabs"
          items={[
            {
              key: 'expense',
              label: 'Расходы',
              children: (
                <div className="space-y-4">
                  <Button
                    type="primary"
                    className="w-full ml-btn-primary"
                    onClick={() => handleAdd('expense')}
                  >
                    Добавить категорию расходов
                  </Button>
                  {renderCategoryList(expenseCategories)}
                </div>
              ),
            },
            {
              key: 'income',
              label: 'Доходы',
              children: (
                <div className="space-y-4">
                  <Button
                    type="primary"
                    className="w-full ml-btn-primary"
                    onClick={() => handleAdd('income')}
                  >
                    Добавить категорию доходов
                  </Button>
                  {renderCategoryList(incomeCategories)}
                </div>
              ),
            },
          ]}
        />
      </Modal>

      <Modal
        title={editingCategory ? 'Редактировать категорию' : 'Новая категория'}
        open={isEditModalOpen}
        onOk={handleSubmit}
        onCancel={() => {
          setIsEditModalOpen(false);
          form.resetFields();
          setEditingCategory(null);
        }}
        okText={editingCategory ? 'Сохранить' : 'Добавить'}
        cancelText="Отмена"
        width={{ xs: '90%', sm: 500 }}
        centered
        footer={[
          editingCategory && (
            <Popconfirm
              key="delete"
              title="Удалить категорию?"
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
            {editingCategory ? 'Сохранить' : 'Добавить'}
          </Button>,
        ].filter(Boolean)}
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

          <Form.Item name="type" hidden>
            <Input />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export default CategorySettings;
