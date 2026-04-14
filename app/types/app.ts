import type { Post } from "../components/PostCard";

export interface UserData {
  user: {
    name: string;
    bio: string;
    slogan?: string;
    username?: string;
    profilePicture?: string;
    email?: string;
    birthday?: string;
    onBoardingCompleted?: boolean;
  };
  specialty?: string;
  followingCategories?: string[];
  isPremium?: boolean;
}

export interface AuthState {
  isAuthenticated: boolean;
  userId: string | null;
  userName: string | null;
  role?: string | null;
}

export type AuthFlow =
  | "landing"
  | "verify-otp"
  | "password"
  | "onboarding-1"
  | "onboarding-2"
  | "onboarding-3"
  | "onboarding-4"
  | "dashboard";

export interface OnboardingData {
  specialty?: string;
  name?: string;
  username?: string;
  email?: string;
  slogan?: string;
  bio?: string;
  city?: string;
  state?: string;
  country?: string;
  birthday?: string;
  categories?: string[];
  isPremium?: boolean;
  profilePicture?: string;
}

export const defaultData: UserData = {
  user: {
    name: "",
    bio: "",
    slogan: "",
    username: "",
    email: "",
    profilePicture: "",
    onBoardingCompleted: false,
  },
};
