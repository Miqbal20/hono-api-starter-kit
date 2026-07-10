import "dotenv/config";
import { hashPassword } from "../utils/hash.js";
import { UserRepository } from "../repositories/user.repository.js";
import { RoleRepository } from "../repositories/role.repository.js";
import { PermissionRepository } from "../repositories/permission.repository.js";
import { PERMISSIONS } from "../constants/permissions.js";

const DEFAULT_PERMISSIONS = [
  { name: PERMISSIONS.ITEMS_CREATE, description: "Create items" },
  { name: PERMISSIONS.ITEMS_READ, description: "View items" },
  { name: PERMISSIONS.ITEMS_UPDATE, description: "Update items" },
  { name: PERMISSIONS.ITEMS_DELETE, description: "Delete items" },
  { name: PERMISSIONS.ROLES_MANAGE, description: "Manage roles and their assignments" },
  { name: PERMISSIONS.PERMISSIONS_MANAGE, description: "Manage permissions" },
];

const ADMIN_ROLE_NAME = "admin";

async function seed() {
  const email = process.env.SEED_USER_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_USER_PASSWORD ?? "change-me";
  const name = process.env.SEED_USER_NAME ?? "Admin";

  const permissions = DEFAULT_PERMISSIONS.map(
    (permission) => PermissionRepository.findByName(permission.name) ?? PermissionRepository.create(permission),
  );

  let adminRole = RoleRepository.findByName(ADMIN_ROLE_NAME);
  if (!adminRole) {
    adminRole = RoleRepository.create({ name: ADMIN_ROLE_NAME, description: "Full access to all resources" });
    console.log(`Role created: ${ADMIN_ROLE_NAME}`);
  }

  for (const permission of permissions) {
    RoleRepository.assignPermission(adminRole.id, permission.id);
  }

  let user = UserRepository.findByEmail(email);
  if (!user) {
    const passwordHash = await hashPassword(password);
    user = UserRepository.create({ email, passwordHash, name });
    console.log(`Seed user created: ${email}`);
  } else {
    console.log(`Seed user already exists: ${email}`);
  }

  RoleRepository.assignToUser(user.id, adminRole.id);
  console.log(`Role "${ADMIN_ROLE_NAME}" assigned to ${email}`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
