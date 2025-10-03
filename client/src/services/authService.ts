import axios from 'axios';
import { LoginRequest, RegisterRequest, User, ApiResponse } from '../types';
import { apiClient } from './apiClient';

class AuthService {
  async login(credentials: LoginRequest): Promise<ApiResponse> {
    const response = await apiClient.post('/auth/login', credentials);
    return response.data;
  }

  async register(userData: RegisterRequest): Promise<ApiResponse> {
    const response = await apiClient.post('/auth/register', userData);
    return response.data;
  }

  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get('/auth/status');
    return response.data.data.user;
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<ApiResponse> {
    const response = await apiClient.put('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  }

  async logout(): Promise<ApiResponse> {
    const response = await apiClient.post('/auth/logout');
    return response.data;
  }
}

export const authService = new AuthService();

