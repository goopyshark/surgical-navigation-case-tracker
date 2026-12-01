export const MAX_CASE_DURATION = 2_147_483_647;

export function validateDuration(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) {
    return "Duration is required.";
  }

  const duration = Number(value.trim());

  if (!Number.isFinite(duration)) {
    return "Duration must be a valid number.";
  }

  if (duration <= 0) {
    return "Duration must be greater than 0 minutes.";
  }

  if (!Number.isInteger(duration)) {
    return "Duration must be a whole number of minutes.";
  }

  if (duration > MAX_CASE_DURATION) {
    return "Duration exceeds the maximum supported value of 2,147,483,647 minutes.";
  }

  if (!/^\d+$/.test(value.trim())) {
    return "Enter duration using whole-number digits only.";
  }

  return null;
}