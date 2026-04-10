import api from "./api";

export const exportPdfApi = (applicationId) =>
  api.get(`/export/pdf?applicationId=${applicationId}`, {
    responseType: "blob",
  });
