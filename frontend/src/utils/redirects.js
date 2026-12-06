/** Only admin paths are accepted after an admin sign-in. */
export const safeAdminRedirect = (value) =>
  value && value.startsWith('/admin/') && !value.startsWith('/admin/login') && !value.startsWith('//') ? value : '/admin/dashboard'
