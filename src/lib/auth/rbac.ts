import type { AppRole, Permission } from "@/types/platform";

const permissionsByRole: Record<AppRole, Set<Permission>> = {
  admin: new Set(["view", "comment", "edit", "export"]),
  engineer: new Set(["view", "comment", "edit", "export"]),
  viewer: new Set(["view", "comment"]),
};

export function canRole(role: AppRole, permission: Permission) {
  return permissionsByRole[role].has(permission);
}

export function highestRole(roles: AppRole[]): AppRole {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("engineer")) return "engineer";
  return "viewer";
}
