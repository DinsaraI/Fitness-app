export const labels = {
  email: 'Email',
  password: 'Password',
  confirm: 'Confirm password',
}

export type Field = keyof typeof labels
export type Errors = Partial<Record<Field, string>>

export function validateCredentials(read: (field: Field) => string, register: boolean): Errors {
  const errors: Errors = {}

  const email = read('email').trim()
  if (!email) errors.email = 'Add your email address.'
  else if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    errors.email = 'Use a format like alex@example.com.'
  }

  if (!read('password').trim()) errors.password = 'Enter your password.'
  if (register) {
    if (!read('confirm')) errors.confirm = 'Repeat the password.'
    else if (read('password') !== read('confirm')) errors.confirm = 'The passwords do not match.'
  }
  return errors
}
