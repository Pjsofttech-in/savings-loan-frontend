// src/services/memberService.js
import apiClient from "./apiClient";

function getMemberError(error, fallbackMessage = "Could not load member data.") {
  return new Error(
    error.response?.data?.detail ||
      error.response?.data?.message ||
      fallbackMessage,
    { cause: error },
  );
}

export async function fetchMembers() {
  try {
    const { data } = await apiClient.get("/api/members");
    if (!Array.isArray(data)) throw new Error("The member list service returned an invalid response.");
    return data;
  } catch (error) {
    if (!error.response) {
      throw new Error("Could not connect to the member list. Check that the backend is running and CORS allows this origin.", { cause: error });
    }
    throw getMemberError(error);
  }
}

export async function fetchMemberById(memberId) {
  try {
    const { data } = await apiClient.get(`/api/members/${encodeURIComponent(memberId)}`);
    return data;
  } catch (error) {
    if (error.response?.status === 404) {
      return null;
    }
    if (!error.response) {
      throw new Error("Could not connect to the member lookup. Check that the backend is running.", { cause: error });
    }
    throw getMemberError(error, "Could not load this member.");
  }
}

export async function deleteMember(memberId) {
  await apiClient.delete(`/api/members/${encodeURIComponent(memberId)}`);
}

export async function updateMember(memberId, memberData) {
  try {
    const { data } = await apiClient.put(`/api/members/${encodeURIComponent(memberId)}`, memberData);
    return data;
  } catch (error) {
    if (!error.response) {
      throw new Error("Could not connect to the server to update member. Check backend status.", { cause: error });
    }
    throw getMemberError(error, "Could not update this member.");
  }
}

export async function submitMemberRegistration(memberData) {
  const { data } = await apiClient.post("/api/members", memberData);
  return data;
}