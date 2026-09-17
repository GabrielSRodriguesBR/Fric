import axios from "axios";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { AuthResponse } from "../models";
export const session = () => {
  try {
    return JSON.parse(
      sessionStorage.getItem("fric.session") || "null",
    ) as AuthResponse | null;
  } catch {
    return null;
  }
};
export const api = axios.create({ baseURL: "/api", timeout: 15000 });
api.interceptors.request.use((config) => {
  const auth = session();
  if (auth) config.headers.Authorization = "Bearer " + auth.token;
  return config;
});
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.startsWith("/auth/")
    )
      window.dispatchEvent(new Event("fric:logout"));
    return Promise.reject(error);
  },
);
export function errorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 429)
      return "Muitas tentativas. Aguarde um minuto e tente novamente.";
    if (error.response?.status === 404)
      return "Este registro não foi encontrado.";
    return (
      error.response?.data?.title ||
      "Não foi possível conectar. Tente novamente."
    );
  }
  return "Não foi possível concluir. Tente novamente.";
}
export function formError<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
) {
  if (axios.isAxiosError(error) && error.response?.data?.errors) {
    for (const [key, messages] of Object.entries(error.response.data.errors))
      setError(key as Path<T>, { message: (messages as string[])[0] });
  }
  return errorMessage(error);
}
