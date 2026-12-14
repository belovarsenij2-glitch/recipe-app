export type UserRole = 'user' | 'admin';

export interface UserModelDTO {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
}

export type PublicUserDTO = Omit<UserModelDTO, 'password'>;

export interface UserProductModelDTO {
  userId: string;
  productId: string;
}
