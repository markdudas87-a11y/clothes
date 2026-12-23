/** An error whose message is written for the user and can be shown as is. */
export class UserError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UserError';
  }
}

export function messageFor(error: unknown): string {
  return error instanceof UserError
    ? error.message
    : 'Etwas ist schiefgelaufen. Versuch es nochmal.';
}
