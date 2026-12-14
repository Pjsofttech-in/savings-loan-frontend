import apiClient from "./apiClient";

export async function login({ userId, password, role }) {
  try {
    const { data } = await apiClient.post("/api/auth/login", { userId, password, role });
    if (!data?.success || !data.token || !Number.isInteger(Number(data.id))) {
      throw new Error(data?.message || "The API returned an invalid sign-in response.");
    }
    if (data.role !== role) {
      throw new Error("The account does not have the selected access role.");
    }

    sessionStorage.setItem("token", data.token);
    return {
      id: Number(data.id),
      userId: data.loginId,
      fullName: data.fullName,
      role: data.role,
    };
  } catch (error) {
    if (error.response) {
      const loginError = new Error(error.response.data?.message || "Sign-in failed.");
      loginError.status = error.response.status;
      loginError.retryAfterSeconds = Number(error.response.headers["retry-after"] || error.response.data?.retryAfterSeconds || 0);
      throw loginError;
    }
    throw error;
  }
}
