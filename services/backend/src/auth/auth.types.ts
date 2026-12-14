import { UserRole } from '../common/user-role.enum';

export type StoredUser = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: 'active' | 'inactive';
  createdAt: Date | string;
  passwordHash: string;
};

export type SafeUser = Omit<StoredUser, 'passwordHash' | 'createdAt'> & {
  createdAt: string;
};

export type RegisterDto = {
  username?: string;
  email: string;
  password: string;
  fullName: string;
  role?: UserRole;
};

export type LoginDto = {
  email: string;
  password: string;
};

export type UpdateUserDto = {
  role?: UserRole;
  status?: 'active' | 'inactive';
};

export type RequestAccessDto = {
  fullName: string;
  email: string;
  phone: string;
  purpose?: string;
};

export type AccessRequestRecord = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
};

export type NotificationRecord = {
  id: string;
  title: string;
  message: string;
  channel: string;
  target: string;
  read: boolean;
  createdAt: string;
};

export type AuthResponse = {
  accessToken: string;
  user: SafeUser;
};
