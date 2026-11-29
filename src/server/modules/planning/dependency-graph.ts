import { AppError } from "@/server/http/response";
import type { OwnedTask } from "@/server/db/types";

/**
 * Validates that setting `candidateTaskId.dependsOnIds = candidateDependsOnIds`
 * does not introduce a self-dependency or cycle across the user's task graph.
 */
export function detectTaskDependencyCycle(
  existingTasks: Pick<OwnedTask, "id" | "dependsOnIds">[],
  candidateTaskId: string,
  candidateDependsOnIds: string[]
): boolean {
  if (candidateDependsOnIds.includes(candidateTaskId)) {
    return true;
  }

  const adj = new Map<string, string[]>();
  for (const t of existingTasks) {
    adj.set(t.id, [...(t.dependsOnIds ?? [])]);
  }
  adj.set(candidateTaskId, [...candidateDependsOnIds]);

  const visiting = new Set<string>();
  const visited = new Set<string>();

  const dfs = (node: string): boolean => {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;
    visiting.add(node);
    const deps = adj.get(node) ?? [];
    for (const dep of deps) {
      if (dfs(dep)) return true;
    }
    visiting.delete(node);
    visited.add(node);
    return false;
  };

  return dfs(candidateTaskId);
}

export function assertNoTaskDependencyCycle(
  existingTasks: Pick<OwnedTask, "id" | "dependsOnIds">[],
  candidateTaskId: string,
  candidateDependsOnIds?: string[]
): void {
  if (!candidateDependsOnIds || candidateDependsOnIds.length === 0) return;
  if (detectTaskDependencyCycle(existingTasks, candidateTaskId, candidateDependsOnIds)) {
    throw new AppError(
      400,
      "DEPENDENCY_CYCLE_DETECTED",
      "Task dependency update rejected because it would create a circular dependency."
    );
  }
}
