export interface Nutrients {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem extends Nutrients {
  id: string;
  name: string;
  grams: number;
}

export type EntrySource = 'manual' | 'photo' | 'text' | 'barcode' | 'saved';

export interface Entry {
  id: string;
  /** Local day key, YYYY-MM-DD */
  date: string;
  /** ISO timestamp of when the food was logged */
  createdAt: string;
  name: string;
  items: FoodItem[];
  source: EntrySource;
  /** Small JPEG data URL, only for photo entries */
  photo?: string;
}

export interface Favorite {
  id: string;
  name: string;
  items: FoodItem[];
  createdAt: string;
}

export type Sex = 'male' | 'female';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'high' | 'athlete';
export type GoalKind = 'lose' | 'lose-slow' | 'maintain' | 'gain';

export interface Profile {
  sex: Sex;
  age: number;
  weight: number;
  height: number;
  activity: Activity;
  goal: GoalKind;
}

export type Theme = 'auto' | 'light' | 'dark';

export interface Settings {
  kcalGoal: number;
  proteinGoal: number;
  carbsGoal: number;
  fatGoal: number;
  profile?: Profile;
  apiKey: string;
  model: string;
  theme: Theme;
}
