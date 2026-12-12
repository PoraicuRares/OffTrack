/** Base class of every error thrown by the domain, so adapters can map them in one place. */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
