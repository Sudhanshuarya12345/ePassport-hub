import api from "./api";

export const getSlotsApi = () => api.get("/appointment/slots");
export const bookAppointmentApi = (payload) => api.post("/appointment/book", payload);
