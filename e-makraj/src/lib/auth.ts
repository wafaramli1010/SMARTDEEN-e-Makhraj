export interface User {
  name: string;
  emailOrId: string;
  password?: string;
}

const USERS_KEY = 'emakhraj_registered_users';
const CURRENT_USER_KEY = 'emakhraj_current_user';

export function getRegisteredUsers(): User[] {
  const data = localStorage.getItem(USERS_KEY);
  return data ? JSON.parse(data) : [];
}

export function getCurrentUser(): User | null {
  const data = localStorage.getItem('emakhraj_user') ?? localStorage.getItem(CURRENT_USER_KEY);
  if (!data) return null;

  const user = JSON.parse(data);
  return {
    name: user.name ?? 'Pengguna',
    emailOrId: user.email ?? user.emailOrId ?? '',
  };
}

export function registerUser(user: User): { success: boolean; message?: string } {
  const users = getRegisteredUsers();
  const exists = users.some(u => u.emailOrId.toLowerCase() === user.emailOrId.toLowerCase());
  
  if (exists) {
    return { success: false, message: 'ID atau Emel ini sudah berdaftar!' };
  }

  users.push(user);
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  return { success: true };
}

export function loginUser(emailOrId: string, password: string): { success: boolean; message?: string; user?: User } {
  const users = getRegisteredUsers();
  const found = users.find(
    u => u.emailOrId.toLowerCase() === emailOrId.toLowerCase() && u.password === password
  );

  if (!found) {
    return { success: false, message: 'ID atau kata laluan tidak sah!' };
  }

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(found));
  return { success: true, user: found };
}

export function logoutUser(): void {
  localStorage.removeItem(CURRENT_USER_KEY);
}