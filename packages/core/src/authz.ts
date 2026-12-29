export type Role = "owner" | "editor" | "analyst";

export type Action =
  | "read_aggregates"
  | "approve_content"
  | "revise_creative"
  | "change_connectors"
  | "change_budgets"
  | "change_links"
  | "global_controls"
  | "growth_write";

const MATRIX: Record<Role, Action[]> = {
  analyst: ["read_aggregates"],
  editor: ["read_aggregates", "approve_content", "revise_creative"],
  owner: ["read_aggregates", "approve_content", "revise_creative", "change_connectors", "change_budgets", "change_links", "global_controls", "growth_write"],
};

export function can(role: Role, action: Action): boolean {
  return MATRIX[role].includes(action);
}
