import type {
  AccountLoginResponse,
  DashboardData,
  DryRunResult,
  EventDefinition,
} from "@fc-event/shared";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(error?.message ?? "Không thể kết nối máy chủ.");
  }

  return response.json() as Promise<T>;
}

export const dashboardApi = {
  get: () => request<DashboardData>("/api/dashboard"),
  createAccount: (input: {
    label: string;
    username: string;
    password: string;
  }) =>
    request<AccountLoginResponse>("/api/accounts", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  login: (accountId: string, interactive = false) =>
    request<AccountLoginResponse>(`/api/accounts/${accountId}/login`, {
      method: "POST",
      body: JSON.stringify({ interactive }),
    }),
  createEvent: (input: { name: string; url: string; endsAt: string | null }) =>
    request<EventDefinition>("/api/events", {
      method: "POST",
      body: JSON.stringify(input),
    }),
  updateMapping: (input: {
    accountId: string;
    eventId: string;
    autoClaimEnabled: boolean;
  }) =>
    request("/api/mappings", {
      method: "PUT",
      body: JSON.stringify(input),
    }),
  dryRun: (eventId: string, accountId: string) =>
    request<DryRunResult>(`/api/events/${eventId}/dry-run`, {
      method: "POST",
      body: JSON.stringify({ accountId }),
    }),
};
