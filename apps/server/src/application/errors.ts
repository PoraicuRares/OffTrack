import { DomainError } from "@busola/engine";

export class UnknownUserError extends DomainError {
  constructor(userId: string) {
    super(`unknown user ${userId}`);
  }
}
