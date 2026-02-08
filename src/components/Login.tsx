import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, message, Tabs } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined } from '@ant-design/icons';
import { loginUser, registerUser } from '../utils/auth';

const { Title, Text } = Typography;
const { TabPane } = Tabs;

interface Props {
  onLogin: (user: any) => void;
}

const Login: React.FC<Props> = ({ onLogin }) => {
  const [loading, setLoading] = useState(false);

  const handleLogin = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      const user = await loginUser(values.email, values.password);
      message.success('Вход выполнен успешно');
      onLogin(user);
    } catch (error: any) {
      message.error(error.message || 'Ошибка входа');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (values: { email: string; password: string; name: string }) => {
    setLoading(true);
    try {
      const user = await registerUser(values.email, values.password, values.name);
      message.success('Регистрация успешна');
      onLogin(user);
    } catch (error: any) {
      message.error(error.message || 'Ошибка регистрации');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent flex items-center justify-center p-4">
      <Card className="w-full max-w-md ml-card">
        <div className="text-center mb-6">
          <Title level={2} className="mb-0">
            <UserOutlined /> MoneyLong
          </Title>
          <Text type="secondary">Учет расходов</Text>
        </div>

        <Tabs defaultActiveKey="login" centered>
          <TabPane tab="Вход" key="login">
            <Form
              name="login"
              onFinish={handleLogin}
              size="large"
            >
              <Form.Item
                name="email"
                rules={[
                  { required: true, message: 'Пожалуйста, введите email' },
                  { type: 'email', message: 'Пожалуйста, введите корректный email' }
                ]}
              >
                <Input
                  prefix={<MailOutlined className="text-[var(--ml-muted)]" />}
                  placeholder="Email"
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[{ required: true, message: 'Пожалуйста, введите пароль' }]}
              >
                <Input.Password
                  prefix={<LockOutlined className="text-[var(--ml-muted)]" />}
                  placeholder="Пароль"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                  className="h-12 text-base ml-btn-primary"
                >
                  Войти
                </Button>
              </Form.Item>
            </Form>
          </TabPane>

          <TabPane tab="Регистрация" key="register">
            <Form
              name="register"
              onFinish={handleRegister}
              size="large"
            >
              <Form.Item
                name="name"
                rules={[{ required: true, message: 'Пожалуйста, введите ваше имя' }]}
              >
                <Input
                  prefix={<UserOutlined className="text-[var(--ml-muted)]" />}
                  placeholder="Ваше имя"
                />
              </Form.Item>

              <Form.Item
                name="email"
                rules={[
                  { required: true, message: 'Пожалуйста, введите email' },
                  { type: 'email', message: 'Пожалуйста, введите корректный email' }
                ]}
              >
                <Input
                  prefix={<MailOutlined className="text-[var(--ml-muted)]" />}
                  placeholder="Email"
                />
              </Form.Item>

              <Form.Item
                name="password"
                rules={[
                  { required: true, message: 'Пожалуйста, введите пароль' },
                  { min: 6, message: 'Пароль должен быть не менее 6 символов' }
                ]}
              >
                <Input.Password
                  prefix={<LockOutlined className="text-[var(--ml-muted)]" />}
                  placeholder="Пароль"
                />
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                  className="h-12 text-base ml-btn-primary"
                >
                  Зарегистрироваться
                </Button>
              </Form.Item>
            </Form>
          </TabPane>
        </Tabs>
      </Card>
    </div>
  );
};

export default Login;
