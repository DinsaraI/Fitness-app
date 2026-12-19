export const labels = {
  display: 'Display name',
  email: 'Email',
  password: 'Password',
  confirm: 'Confirm password',
}

export type Field = keyof typeof labels
export type Errors = Partial<Record<Field, string>>

// Read each example only during validation. The caller keeps only error messages.
export function validatePreview(read: (field: Field) => string, register: boolean): Errors {
  const errors: Errors = {}
  if (register && !read('display').trim()) errors.display = 'Add an example name.'

  const email = read('email').trim()
  if (!email) errors.email = 'Add an example email address.'
  else if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email)) {
    errors.email = 'Use a format like alex@example.com.'
  }

  if (!read('password').trim()) errors.password = 'Enter a sample password.'
  if (register) {
    if (!read('confirm')) errors.confirm = 'Repeat the sample password.'
    else if (read('password') !== read('confirm')) errors.confirm = 'The examples do not match.'
  }
  return errors
}
