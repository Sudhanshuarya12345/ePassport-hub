import api from "./api";

export const sendOtpApi = (payload) => api.post("/auth/send-otp", payload);
export const registerUserApi = (payload) => api.post("/auth/register/user", payload);
export const registerOfficerApi = (payload) => api.post("/auth/register/officer", payload);
export const loginUserApi = (payload) => api.post("/auth/login/user", payload);
export const loginOfficerApi = (payload) => api.post("/auth/login/officer", payload);
export const getMeApi = () => api.get("/auth/me");
