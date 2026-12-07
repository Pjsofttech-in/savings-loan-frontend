import apiClient from "./apiClient";

export async function saveSharesApplication(application) {
  const { data } = await apiClient.post("/api/share-allocations", application);
  return data;
}

export async function getSharesApplications() {
  const { data } = await apiClient.get("/api/share-allocations");
  if (!Array.isArray(data)) throw new Error("The share application service returned an invalid response.");
  return data;
}