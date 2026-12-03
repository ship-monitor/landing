import { ref } from "vue";
import type { LeadRequest } from "@/types/lead";

const isLoading = ref(false);
const error = ref<string | null>(null);

export const useLeads = () => {
  /**
   * Отправляет лид. Возвращает null при успехе или строку с причиной ошибки.
   */
  const createLead = async (leadData: LeadRequest): Promise<string | null> => {
    isLoading.value = true;
    error.value = null;
    try {
      await $fetch("/api/leads", { method: "POST", body: leadData });
      return null;
    } catch (err) {
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? (err as { status: unknown }).status
          : undefined;
      error.value =
        typeof status === "number"
          ? `Не удалось отправить заявку (код ${status}). Попробуйте ещё раз или напишите нам.`
          : "Не удалось отправить заявку: проверьте соединение и попробуйте ещё раз.";
      return error.value;
    } finally {
      isLoading.value = false;
    }
  };

  return {
    isLoading,
    error,
    createLead,
  };
};
