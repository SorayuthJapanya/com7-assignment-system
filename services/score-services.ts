import { axiosInstance } from "@/lib/axios";

export const resetUserScore = async (userId: string): Promise<{ message: string }> => {
  const response = await axiosInstance.delete(`/api/score/reset/${userId}`);
  return response.data;
};

export interface ScoreCycleInfo {
  cycleStart: string | null;
  resetBy: string | null;
}

export const getScoreCycleInfo = async (): Promise<ScoreCycleInfo> => {
  const response = await axiosInstance.get("/api/score/reset-all");
  return response.data;
};

export const resetAllScores = async (confirm: string): Promise<{ message: string }> => {
  const response = await axiosInstance.post("/api/score/reset-all", { confirm });
  return response.data;
};
