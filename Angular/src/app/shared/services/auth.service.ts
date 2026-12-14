import { Injectable, computed, inject, signal } from '@angular/core';
import { UserType } from '../interfaces/interfaces';
import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly users = inject(UserService);

  readonly user = signal<UserType | null>(null);
  readonly isAdmin = computed(() => this.user()?.role === 'admin');

  async login(data: { email: string; password: string }): Promise<void> {
    this.user.set(await this.users.login(data));
  }

  async register(data: {
    name: string;
    email: string;
    password: string;
  }): Promise<void> {
    this.user.set(await this.users.register(data));
  }

  async logout(): Promise<void> {
    await this.users.logout();
    this.user.set(null);
  }

  async checkSession(): Promise<boolean> {
    try {
      this.user.set(await this.users.getMe());
      return true;
    } catch {
      this.user.set(null);
      return false;
    }
  }
}
