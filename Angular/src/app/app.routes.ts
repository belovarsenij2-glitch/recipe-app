import { Routes } from '@angular/router';
import { Login } from './page/auth/login/login';
import { Register } from './page/auth/register/register';
import { Products } from './page/products/products';
import { Profile } from './page/profile/profile';
import { Recipes } from './page/recipes/recipes';
import { authGuard } from './shared/services/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: 'products', component: Products, canActivate: [authGuard] },
  { path: 'recipes', component: Recipes, canActivate: [authGuard] },
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  { path: 'auth/login', component: Login },
  { path: 'auth/register', component: Register },
];
