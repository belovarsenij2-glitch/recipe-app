import { Injectable } from '@angular/core';
import { UserType } from '../interfaces/interfaces';
import { apiGet, apiPost } from './http';

@Injectable({ providedIn: 'root' })
export class UserService {
  register(data: {
    name: string;
    email: string;
    password: string;
  }): Promise<UserType> {
    return apiPost<UserType>('/users/register', data);
  }

  login(data: { email: string; password: string }): Promise<UserType> {
    return apiPost<UserType>('/users/login', data);
  }

  getMe(): Promise<UserType> {
    return apiGet<UserType>('/users/me');
  }

  logout(): Promise<{ ok: boolean }> {
    return apiPost<{ ok: boolean }>('/users/logout');
  }
}
