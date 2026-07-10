import "dotenv/config";
import { db } from "./client.js";
import { users } from "./schema.js";
import { hashPassword } from "../utils/hash.js";
import { UserRepository } from "../repositories/user.repository.js";

async function seed() {
  const email = process.env.SEED_USER_EMAIL ?? "admin@example.com";
  const password = process.env.SEED_USER_PASSWORD ?? "change-me";
  const name = process.env.SEED_USER_NAME ?? "Admin";

  const existing = UserRepository.findByEmail(email);
  if (existing) {
    console.log(`Seed user already exists: ${email}`);
    return;
  }

  const passwordHash = await hashPassword(password);
  db.insert(users).values({ email, passwordHash, name }).run();

  console.log(`Seed user created: ${email}`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
