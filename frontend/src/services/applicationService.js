import api from "./api";

export const createApplicationApi = () => api.post("/application/create");
export const getApplicationApi = (id) => api.get(`/application/${id}`);
export const listApplicationsApi = () => api.get("/application/mine");
export const saveStepApi = (payload) => api.post("/application/save-step", payload);
export const submitApplicationApi = (payload) => api.post("/application/submit", payload);
