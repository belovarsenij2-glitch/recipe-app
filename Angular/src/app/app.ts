import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './shared/services/auth.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar">
      <a class="brand" routerLink="/products">🍳 Что приготовить</a>
      <div class="topbar-right">
        <nav class="nav-links">
          <a
            routerLink="/products"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            >Мои продукты</a
          >
          <a routerLink="/recipes" routerLinkActive="active">Рецепты</a>
        </nav>

        @if (user(); as user) {
          <a class="account" routerLink="/profile" routerLinkActive="active">
            <img class="avatar" src="img/user-img.png" alt="" />
            <span>{{ user.name }}</span>
          </a>
          <button type="button" class="logout" (click)="logout()">
            Выйти
          </button>
        }
      </div>
    </header>

    <main class="container">
      <router-outlet />
    </main>
  `,
  styles: `
    :host {
      display: block;
    }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 10;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      padding: 16px 24px;
      background: rgba(255, 253, 249, 0.94);
      border-bottom: 1px solid var(--line);
      backdrop-filter: blur(8px);
    }

    .brand {
      font-size: 17px;
      font-weight: 700;
      letter-spacing: -0.02em;
      text-decoration: none;
    }

    .topbar-right {
      display: flex;
      align-items: center;
      gap: 22px;
    }

    .nav-links {
      display: flex;
      gap: 18px;
      font-size: 14px;
    }

    .nav-links a {
      padding: 4px 0;
      color: var(--muted);
      text-decoration: none;
      border-bottom: 2px solid transparent;
    }

    .nav-links a.active {
      color: var(--text);
      border-color: var(--green);
    }

    .account {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--muted);
      font-size: 13px;
      text-decoration: none;
    }

    .account:hover,
    .account.active {
      color: var(--text);
    }

    .logout {
      padding: 6px 12px;
      color: var(--muted);
      font: inherit;
      font-size: 13px;
      background: transparent;
      border: 1px solid var(--line);
      border-radius: 8px;
      cursor: pointer;
    }

    .logout:hover {
      color: #b4452f;
      background: #fdf3f1;
      border-color: #e6c4bb;
    }

    .avatar {
      width: 28px;
      height: 28px;
      border: 1px solid var(--line);
      border-radius: 50%;
      object-fit: cover;
    }

    .container {
      max-width: 1040px;
      margin: 0 auto;
      padding: 32px 20px 64px;
    }

    @media (max-width: 560px) {
      .topbar {
        padding: 14px 16px;
      }

      .brand {
        font-size: 15px;
      }

      .topbar-right {
        gap: 14px;
      }

      .account span {
        display: none;
      }

      .container {
        padding: 24px 14px 48px;
      }
    }
  `,
})
export class App {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly user = this.auth.user;

  async logout(): Promise<void> {
    await this.auth.logout();
    await this.router.navigate(['/auth/login']);
  }
}
