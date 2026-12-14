export interface NutritionType {
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
}

export interface ProductType {
  id: string;
  name: string;
  category: string;
  nutrition: NutritionType;
}

export interface IngredientType {
  productId: string;
  amount: string;
}

export interface RecipeType {
  id: string;
  title: string;
  cookingTimeMin: number;
  tags: string[];
  ingredients: IngredientType[];
  steps: string[];
  pickCount?: number;
}

export interface MatchResultType {
  recipe: RecipeType;
  percent: number;
  missing: ProductType[];
  almostReady: boolean;
}

export type UserRole = 'user' | 'admin';

export interface UserType {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}
