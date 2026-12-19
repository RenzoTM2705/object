import { useLocaleStore } from '@/i18n/locale'

// Textos de «Cuenta»: viajan con el diálogo (fragmento aparte), no con la interfaz principal.

const es = {
  button: 'Cuenta',
  title: 'Cuenta',
  tabs: 'Entrar o crear una cuenta',
  signInTab: 'Entrar',
  signUpTab: 'Crear cuenta',
  email: 'Correo electrónico',
  password: 'Contraseña',
  newPassword: 'Contraseña nueva',
  passwordHint: 'Al menos 8 caracteres, con letras y números.',
  signIn: 'Entrar',
  signUp: 'Crear cuenta',
  working: 'Un momento…',
  forgot: '¿Olvidaste la contraseña?',
  sendReset: 'Enviar enlace',
  back: 'Volver',
  resetSent: 'Si hay una cuenta con ese correo, te llegará un enlace para elegir una contraseña nueva.',
  checkEmail: (email: string) => `Te enviamos un enlace a ${email} para confirmar la cuenta. Ábrelo en este dispositivo para entrar.`,
  privacy: 'Guardamos tu correo y los diseños que subas solo para que puedas usarlos desde cualquier dispositivo.',
  signedInAs: (email: string) => `Has iniciado sesión como ${email}.`,
  benefits: 'Tus diseños se guardan en tu cuenta y puedes compartir tus modelos propios por enlace.',
  upload: 'Subir diseños de este navegador',
  signOut: 'Cerrar sesión',
  recoveryTitle: 'Nueva contraseña',
  recoveryHint: 'Elige una contraseña nueva para tu cuenta.',
  savePassword: 'Guardar contraseña',
  close: 'Cerrar',
  errors: {
    credenciales: 'El correo o la contraseña no son correctos.',
    'sin-confirmar': 'Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.',
    'contrasena-debil': 'La contraseña necesita al menos 8 caracteres, con letras y números.',
    'contrasena-vacia': 'Escribe tu contraseña.',
    'misma-contrasena': 'La contraseña nueva tiene que ser distinta de la anterior.',
    'correo-invalido': 'Escribe un correo válido, como nombre@ejemplo.com.',
    'demasiados-intentos': 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
    red: 'No hay conexión con el servidor. Comprueba tu conexión e inténtalo de nuevo.',
    desconocido: 'Algo falló al hablar con el servidor. Inténtalo de nuevo.',
  },
}

export type AccountMessages = typeof es

const en: AccountMessages = {
  button: 'Account',
  title: 'Account',
  tabs: 'Sign in or create an account',
  signInTab: 'Sign in',
  signUpTab: 'Create account',
  email: 'Email',
  password: 'Password',
  newPassword: 'New password',
  passwordHint: 'At least 8 characters, with letters and numbers.',
  signIn: 'Sign in',
  signUp: 'Create account',
  working: 'One moment…',
  forgot: 'Forgot your password?',
  sendReset: 'Send link',
  back: 'Back',
  resetSent: 'If there’s an account with that email, you’ll get a link to choose a new password.',
  checkEmail: (email: string) => `We sent a link to ${email} to confirm your account. Open it on this device to sign in.`,
  privacy: 'We keep your email and the designs you upload only so you can use them on any device.',
  signedInAs: (email: string) => `You’re signed in as ${email}.`,
  benefits: 'Your designs are saved to your account and you can share your own models by link.',
  upload: 'Upload designs from this browser',
  signOut: 'Sign out',
  recoveryTitle: 'New password',
  recoveryHint: 'Choose a new password for your account.',
  savePassword: 'Save password',
  close: 'Close',
  errors: {
    credenciales: 'The email or password is incorrect.',
    'sin-confirmar': 'Confirm your email before signing in. Check your inbox.',
    'contrasena-debil': 'The password needs at least 8 characters, with letters and numbers.',
    'contrasena-vacia': 'Enter your password.',
    'misma-contrasena': 'The new password must be different from the old one.',
    'correo-invalido': 'Enter a valid email, like name@example.com.',
    'demasiados-intentos': 'Too many attempts. Wait a few minutes and try again.',
    red: 'Can’t reach the server. Check your connection and try again.',
    desconocido: 'Something went wrong talking to the server. Try again.',
  },
}

export function useAccountMessages(): AccountMessages {
  return useLocaleStore((s) => s.locale) === 'es' ? es : en
}
