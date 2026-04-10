import api from "./api";

// Admin API
export const getUsersApi = () => api.get("/admin/users");
export const blockUserApi = (id, reason) => api.post(`/admin/users/${id}/block`, { reason });
export const unblockUserApi = (id) => api.post(`/admin/users/${id}/unblock`);
export const changeUserRoleApi = (id, newRole) => api.post(`/admin/users/${id}/role`, { newRole });
export const deleteUserApi = (id) => api.delete(`/admin/users/${id}`);
export const getAuditLogsApi = () => api.get("/admin/audit-logs");

// Officer API
export const getGlobalApplicationsApi = () => api.get("/officer/applications");
export const changeApplicationStatusApi = (id, payload) => api.patch(`/officer/applications/${id}/status`, payload);
export const generateOfficerTokenApi = () => api.post("/officer/tokens/generate");

// Notifications API
export const getNotificationsApi = () => api.get("/notifications");
export const getUnreadNotificationsCountApi = () => api.get("/notifications/unread-count");
export const markNotificationAsReadApi = (id) => api.patch(`/notifications/${id}/read`);
export const markAllNotificationsAsReadApi = () => api.patch("/notifications/read-all");
