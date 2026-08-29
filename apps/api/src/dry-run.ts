import type {
  AutomationStep,
  DryRunLog,
  DryRunResult,
  EventConfig,
} from "@fc-event/shared";

function describeStep(step: AutomationStep): string {
  switch (step.action) {
    case "goto":
      return `Sẽ mở ${step.url}`;
    case "wait_for":
      return `Sẽ chờ một trong ${step.selector_candidates.length} selector, tối đa ${step.timeout}ms`;
    case "click":
      return `Sẽ thử ${step.selector_candidates.length} selector; không click trong dry-run`;
    case "read_text":
      return `Sẽ đọc text và lưu vào biến ${step.save_as}`;
    case "wait":
      return `Sẽ chờ ${step.ms}ms`;
    case "if":
      return `Sẽ đánh giá điều kiện "${step.condition}" ở runtime`;
  }
}

function walkSteps(
  steps: AutomationStep[],
  prefix: string,
  logs: DryRunLog[],
): void {
  steps.forEach((step, index) => {
    const stepNumber = `${prefix}${index + 1}`;
    logs.push({
      step: stepNumber,
      action: step.action,
      status: "planned",
      message: describeStep(step),
    });

    if (step.action === "if") {
      walkSteps(step.then, `${stepNumber}.`, logs);
    }
  });
}

export function runDryRun(
  config: EventConfig,
  eventId: string,
  accountId: string,
): DryRunResult {
  const startedAt = new Date().toISOString();
  const logs: DryRunLog[] = [];
  walkSteps(config.steps, "", logs);

  return {
    mode: "dry-run",
    eventId,
    accountId,
    startedAt,
    completedAt: new Date().toISOString(),
    logs,
  };
}
