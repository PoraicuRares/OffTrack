/** Injected time source, so domain code never reads the system time. */
export interface Clock {
  now(): number;
}
