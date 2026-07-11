import { UserRepository } from "../repositories/user.repository.js";
import { verifyPassword } from "../utils/hash.js";
import { signAccessToken } from "../utils/jwt.js";
import { UnauthorizedError } from "../utils/errors.js";

export interface LoginInput {
  email: string;
  password: string;
}

export const AuthService = {
  async login({ email, password }: LoginInput) {
    const user = await UserRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const passwordMatches = await verifyPassword(password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedError("Invalid email or password");
    }

    const token = await signAccessToken({ sub: user.id, email: user.email });

    return {
      token,
      user: { id: user.id, email: user.email, name: user.name },
    };
  },
};
