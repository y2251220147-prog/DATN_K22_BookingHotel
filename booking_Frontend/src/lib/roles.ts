export type Role =
  | "ADMIN"
  | "MANAGER"
  | "FRONT_DESK"
  | "MAINTENANCE"
  | "MARKETING";

export const DEFAULT_REDIRECT: Record<Role, string> = {
  ADMIN: "/admin",
  MANAGER: "/admin",
  FRONT_DESK: "/admin/bookings/listbooking",
  MAINTENANCE: "/admin/rooms/maintenance",
  MARKETING: "/admin/blog",
};

export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "ADMIN (Quản trị viên)",
  MANAGER: "MANAGER (Quản lý)",
  FRONT_DESK: "FRONT_DESK (NV lễ tân)",
  MAINTENANCE: "MAINTENANCE (NV bảo trì)",
  MARKETING: "MARKETING (NV tiếp thị)",
};
