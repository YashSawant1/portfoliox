import {
  getStoredUser,
  isAuthenticated,
} from "../services/auth";


export default function useAuth() {
  return {
    user: getStoredUser(),
    authenticated: isAuthenticated(),
  };
}