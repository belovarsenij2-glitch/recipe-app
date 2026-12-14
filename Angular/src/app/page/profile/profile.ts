import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../shared/services/auth.service';

@Component({
  selector: 'app-profile',
  imports: [RouterLink],
  template: `
    <div class="profile">
      <h1>Профиль</h1>

      @if (user(); as user) {
        <section class="card">
          <img class="avatar" src="img/user-img.png" alt="" />
          <div class="info">
            <div class="name">{{ user.name }}</div>
            <div class="email">{{ user.email }}</div>
            <div class="role">
              {{ user.role === 'admin' ? 'Администратор' : 'Пользователь' }}
            </div>
          </div>
        </section>

        <div class="actions">
          <button type="button" class="logout" (click)="logout()">
            Выйти
          </button>
          <a class="link" routerLink="/products">← Мои продукты</a>
        </div>
      }
    </div>
  `,
  styles: `
    .profile {
      max-width: 520px;
      margin: 0 auto;
    }

    h1 {
      margin-bottom: 20px;
      font-size: 28px;
      letter-spacing: -0.02em;
    }

    .card {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 20px;
      background: var(--surface);
      border: 1px solid var(--line);
      border-radius: 16px;
    }

    .avatar {
      width: 64px;
      height: 64px;
      border: 1px solid var(--line);
      border-radius: 50%;
      object-fit: cover;
    }

    .name {
      font-size: 18px;
      font-weight: 700;
    }

    .email {
      margin-top: 2px;
      color: var(--muted);
      font-size: 14px;
    }

    .role {
      display: inline-block;
      margin-top: 10px;
      padding: 3px 10px;
      color: #276b43;
      font-size: 12px;
      font-weight: 600;
      background: #eef5ee;
      border: 1px solid #cfe0cf;
      border-radius: 99px;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
      margin-top: 20px;
    }

    .logout {
      padding: 10px 16px;
      color: #fff;
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      background: #b4452f;
      border: 0;
      border-radius: 10px;
      cursor: pointer;
    }

    .logout:hover {
      background: #9c3925;
    }

    .link {
      color: var(--muted);
      font-size: 14px;
      text-decoration: none;
    }

    .link:hover {
      color: var(--text);
    }
  `,
})
export class Profile {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigate(['/auth/login']);
  }
}
