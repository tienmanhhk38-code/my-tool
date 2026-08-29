import type { Store } from "@fc-event/shared";

const accountA = "57d00fc7-2cf0-4d93-90e5-941f90d4bc81";
const accountB = "0d162efb-16ce-4ba4-ac67-67ad70e41303";
const accountC = "8d2b006c-b1d5-4efd-9c85-3c0429bd9c34";
const eventA = "ccce89df-c26c-4516-8f99-6d12dbf083af";
const eventB = "b2137078-aaaf-4580-aea5-e090d20b73c6";

export const seedStore: Store = {
  accounts: [
    {
      id: accountA,
      label: "Đội hình chính",
      username: "manhphan***",
      status: "needs_manual_action",
      lastLoginAt: null,
      sessionExpiresAt: null,
      hasStoredPassword: false,
      lastLoginMessage: "Dữ liệu minh họa; chưa lưu mật khẩu",
    },
    {
      id: accountB,
      label: "Đội hình phụ",
      username: "fconline***",
      status: "needs_manual_action",
      lastLoginAt: null,
      sessionExpiresAt: null,
      hasStoredPassword: false,
      lastLoginMessage: "Dữ liệu minh họa; chưa lưu mật khẩu",
    },
    {
      id: accountC,
      label: "Tài khoản thử nghiệm",
      username: "sandbox***",
      status: "needs_manual_action",
      lastLoginAt: null,
      sessionExpiresAt: null,
      hasStoredPassword: false,
      lastLoginMessage: "Chưa cung cấp mật khẩu",
    },
  ],
  events: [
    {
      id: eventA,
      name: "Hành trình mùa hè",
      url: "https://fvpl.fconline.garena.vn/event/summer",
      status: "active",
      configVersion: 1,
      endsAt: "2026-09-05T16:59:59.000Z",
      config: {
        event_id: "summer_journey_2026",
        config_version: 1,
        flow: "claim_rewards",
        steps: [
          {
            action: "goto",
            url: "https://fvpl.fconline.garena.vn/event/summer",
          },
          {
            action: "wait_for",
            selector_candidates: ["[data-testid='progress']", ".mission-progress"],
            timeout: 10_000,
          },
          {
            action: "read_text",
            selector_candidates: ["[data-testid='turns']", ".turns-count"],
            save_as: "turns_available",
          },
          {
            action: "if",
            condition: "turns_available > 0",
            then: [
              {
                action: "click",
                selector_candidates: [
                  "[data-action='claim']",
                  "text=Nhận thưởng",
                ],
              },
              { action: "wait", ms: 1200 },
            ],
          },
        ],
      },
    },
    {
      id: eventB,
      name: "Săn huy hiệu chiến thuật",
      url: "https://fvpl.fconline.garena.vn/event/badge",
      status: "active",
      configVersion: 1,
      endsAt: "2026-09-12T16:59:59.000Z",
      config: {
        event_id: "tactical_badge_2026",
        config_version: 1,
        flow: "claim_rewards",
        steps: [
          {
            action: "goto",
            url: "https://fvpl.fconline.garena.vn/event/badge",
          },
          {
            action: "wait_for",
            selector_candidates: ["[data-event='badge-board']"],
            timeout: 10_000,
          },
          {
            action: "read_text",
            selector_candidates: ["[data-value='turns']"],
            save_as: "turns_available",
          },
        ],
      },
    },
  ],
  mappings: [
    { accountId: accountA, eventId: eventA, autoClaimEnabled: true },
    { accountId: accountB, eventId: eventA, autoClaimEnabled: false },
    { accountId: accountC, eventId: eventA, autoClaimEnabled: false },
    { accountId: accountA, eventId: eventB, autoClaimEnabled: false },
    { accountId: accountB, eventId: eventB, autoClaimEnabled: true },
  ],
  statuses: [
    {
      id: "8f802689-010a-424a-a8c8-4620aaf64e44",
      accountId: accountA,
      eventId: eventA,
      turnsAvailable: 3,
      missionsCompleted: 5,
      missionsTotal: 7,
      lastChecked: "2026-08-28T03:21:00.000Z",
      lastClaimed: "2026-08-27T14:08:00.000Z",
      lastError: null,
    },
    {
      id: "b7e73dc7-bd53-454a-b154-f986eaebfe98",
      accountId: accountB,
      eventId: eventA,
      turnsAvailable: 0,
      missionsCompleted: 4,
      missionsTotal: 7,
      lastChecked: "2026-08-28T03:19:00.000Z",
      lastClaimed: "2026-08-27T12:42:00.000Z",
      lastError: null,
    },
    {
      id: "78b35a74-da40-4f88-a28b-43bb4e39c52c",
      accountId: accountC,
      eventId: eventA,
      turnsAvailable: 0,
      missionsCompleted: 0,
      missionsTotal: 7,
      lastChecked: null,
      lastClaimed: null,
      lastError: "Cần đăng nhập thủ công",
    },
    {
      id: "6a886398-73ca-453f-b569-a310235cb91f",
      accountId: accountA,
      eventId: eventB,
      turnsAvailable: 1,
      missionsCompleted: 2,
      missionsTotal: 5,
      lastChecked: "2026-08-28T03:17:00.000Z",
      lastClaimed: null,
      lastError: null,
    },
    {
      id: "14a187ec-a4e2-410e-867b-cf33d2183222",
      accountId: accountB,
      eventId: eventB,
      turnsAvailable: 2,
      missionsCompleted: 3,
      missionsTotal: 5,
      lastChecked: "2026-08-28T03:14:00.000Z",
      lastClaimed: "2026-08-28T02:11:00.000Z",
      lastError: null,
    },
  ],
  activities: [
    {
      id: "707856a1-9563-4d9f-8854-5228301442ab",
      type: "claim",
      title: "Đã ghi nhận lượt nhận thưởng",
      detail: "Đội hình chính · Hành trình mùa hè",
      createdAt: "2026-08-28T03:08:00.000Z",
    },
    {
      id: "ca70ea61-9bc0-4af1-8aba-fe983137f154",
      type: "check",
      title: "Đồng bộ tiến độ hoàn tất",
      detail: "5 liên kết tài khoản / sự kiện",
      createdAt: "2026-08-28T03:01:00.000Z",
    },
    {
      id: "e9a4cb50-64c1-4ac5-83bd-b264706d5fb5",
      type: "warning",
      title: "Cần thao tác thủ công",
      detail: "Tài khoản thử nghiệm chưa có phiên đăng nhập",
      createdAt: "2026-08-28T02:47:00.000Z",
    },
  ],
};
