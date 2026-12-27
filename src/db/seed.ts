import "dotenv/config";
import type { Permission } from "../db/types.js";
import { hashPassword } from "../lib/password.js";
import { PERMISSIONS } from "../modules/permissions/permission.constants.js";
import { PermissionRepository } from "../modules/permissions/permission.repository.js";
import { RoleRepository } from "../modules/roles/role.repository.js";
import { UserRepository } from "../modules/users/user.repository.js";

const DEFAULT_PERMISSIONS = [
  { name: PERMISSIONS.ITEMS_CREATE, description: "Create items" },
  { name: PERMISSIONS.ITEMS_READ, description: "View items" },
  { name: PERMISSIONS.ITEMS_UPDATE, description: "Update items" },
  { name: PERMISSIONS.ITEMS_DELETE, description: "Delete items" },
  { name: PERMISSIONS.ROLES_MANAGE, description: "Manage roles and their assignments" },
  { name: PERMISSIONS.PERMISSIONS_MANAGE, description: "Manage permissions" },
  { name: PERMISSIONS.AUDIT_READ, description: "View audit logs" },
  { name: PERMISSIONS.USERS_READ, description: "View users" },
  { name: PERMISSIONS.USERS_MANAGE, description: "Create and manage users" },
];

const ADMIN_ROLE_NAME = "admin";

async function seed() {
  const email = process.env.SEED_USER_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_USER_PASSWORD ?? "change-me";
  const name = process.env.SEED_USER_NAME ?? "Admin";

  const permissions: Permission[] = [];
  for (const def of DEFAULT_PERMISSIONS) {
    const existing = await PermissionRepository.findByName(def.name);
    permissions.push(existing ?? (await PermissionRepository.create(def)));
  }

  let adminRole = await RoleRepository.findByName(ADMIN_ROLE_NAME);
  if (!adminRole) {
    adminRole = await RoleRepository.create({ name: ADMIN_ROLE_NAME, description: "Full access to all resources" });
    console.log(`Role created: ${ADMIN_ROLE_NAME}`);
  }

  for (const permission of permissions) {
    await RoleRepository.assignPermission(adminRole.id, permission.id);
  }

  let user = await UserRepository.findByEmail(email);
  if (!user) {
    const passwordHash = await hashPassword(password);
    user = await UserRepository.create({ email, passwordHash, name });
    console.log(`Seed user created: ${email}`);
  } else {
    console.log(`Seed user already exists: ${email}`);
  }

  await RoleRepository.assignToUser(user.id, adminRole.id);
  console.log(`Role "${ADMIN_ROLE_NAME}" assigned to ${email}`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
