import React from 'react';
import { Radio, Typography } from 'antd';
import { UserOutlined } from '@ant-design/icons';
import { User } from '../models/types';

const { Title } = Typography;

interface Props {
  currentUser: User;
  onUserChange: (user: User) => void;
}

const UserSwitcher: React.FC<Props> = ({ currentUser, onUserChange }) => {
  return (
    <div style={{ marginBottom: 24, textAlign: 'center' }}>
      <Title level={2} style={{ marginBottom: 16 }}>
        <UserOutlined /> Учет расходов
      </Title>
      <Radio.Group
        value={currentUser}
        onChange={(e) => onUserChange(e.target.value)}
        size="large"
        buttonStyle="solid"
      >
        <Radio.Button value="София">София</Radio.Button>
        <Radio.Button value="Максим">Максим</Radio.Button>
      </Radio.Group>
    </div>
  );
};

export default UserSwitcher;