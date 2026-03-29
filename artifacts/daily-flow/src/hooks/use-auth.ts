import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { 
  useGetMe, 
  useLogin, 
  useRegister,
  getGetMeQueryKey
} from "@workspace/api-client-react";
import type { LoginBody, RegisterBody } from "@workspace/api-client-react/src/generated/api.schemas";

export const TOKEN_KEY = "dailyflow_token";

export function useAuth() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));

  const { data: user, isLoading: isLoadingUser, error } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
    }
  });

  const loginMutation = useLogin({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        queryClient.setQueryData(getGetMeQueryKey(), data.user);
        setLocation("/");
      }
    }
  });

  const registerMutation = useRegister({
    mutation: {
      onSuccess: (data) => {
        localStorage.setItem(TOKEN_KEY, data.token);
        setToken(data.token);
        queryClient.setQueryData(getGetMeQueryKey(), data.user);
        setLocation("/");
      }
    }
  });

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    queryClient.clear();
    setLocation("/auth");
  };

  // If token is invalid, clear it
  useEffect(() => {
    if (error) {
      logout();
    }
  }, [error]);

  return {
    user,
    isLoadingUser,
    isAuthenticated: !!user,
    token,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error,
    logout
  };
}
