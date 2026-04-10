import api from "./api";

export const uploadDocumentApi = (formData) =>
  api.post("/documents/upload", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

export const getDocumentsApi = (applicationId) => api.get(`/documents/${applicationId}`);
