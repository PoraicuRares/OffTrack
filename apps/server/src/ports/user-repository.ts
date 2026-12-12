export interface User {
  user_id: string;
  display_name: string;
}

export interface UserRepository {
  create(user: User): void;
  get(id: string): User | undefined;
}
