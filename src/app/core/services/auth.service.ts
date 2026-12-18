import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthProvider, LoginCredentials, PasswordChangeData, ProfileUpdateData, RegisterData, User } from '../models/user.model';
import { GasApiService } from './gas-api.service';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly gasApi = inject(GasApiService);
  private readonly STORAGE_USER_KEY = 'hl_auth_current_user';
  private readonly STORAGE_USERS_LIST = 'hl_auth_users_db';
  private readonly STORAGE_PASSWORDS_KEY = 'hl_auth_passwords_db';

  private readonly defaultDemoUser: User = {
    id: 'usr_heng_loem',
    name: 'លឹម ហេង',
    email: 'heng@loemheng.com',
    phone: '012 888 999',
    avatarUrl: 'assets/images/heng-logo.png',
    tier: 'free',
    maxEvents: 3,
    joinedDate: '2026-01-15',
    createdAt: '2026-01-15T08:00:00.000Z',
    role: 'groom',
    partnerName: 'រី គឹមលី',
    telegramUsername: 'heng_loem',
    location: 'រាជធានីភ្នំពេញ',
    bio: 'រីករាយស្វាគមន៍មកកាន់គេហទំព័រមង្គលការ និងពិធីភ្ជាប់ពាក្យផ្លូវការរបស់យើងខ្ញុំ ❤️',
    preferences: {
      language: 'km',
      currency: 'USD',
      telegramNotif: true,
      smsNotif: false,
      soundEffects: true,
      autoPlayMusic: true
    }
  };

  readonly currentUser = signal<User | null>(this.loadStoredUser());
  readonly isAuthenticated = computed(() => !!this.currentUser());

  constructor() {
    this.ensureDefaultUsers();
    this.syncUsersFromSheet();
  }

  async syncUsersFromSheet(): Promise<void> {
    const remoteUsers = await this.gasApi.getUsers();
    if (remoteUsers && remoteUsers.length > 0) {
      const localUsers = this.getUsersDB();
      const map = new Map(localUsers.map(u => [u.id, u]));
      for (const ru of remoteUsers) {
        const existing = map.get(ru.id);
        map.set(ru.id, { ...existing, ...ru });
      }
      const merged = Array.from(map.values());
      this.saveUsersDB(merged);

      const curr = this.currentUser();
      if (curr && map.has(curr.id)) {
        this.setCurrentUser(map.get(curr.id)!);
      }
    }
  }

  login(credentials: LoginCredentials): { success: boolean; message?: string } {
    const users = this.getUsersDB();
    const passwords = this.getPasswordsDB();

    const user = users.find(u => u.email.toLowerCase() === credentials.email.toLowerCase().trim());
    if (!user) {
      return { success: false, message: 'អ៊ីមែលមិនត្រឹមត្រូវ ឬមិនទាន់បានចុះឈ្មោះទេ' };
    }

    const savedPassword = passwords[user.id] || '123456';
    if (savedPassword !== credentials.password) {
      return { success: false, message: 'ពាក្យសម្ងាត់មិនត្រឹមត្រូវទេ' };
    }

    this.setCurrentUser(user);
    return { success: true };
  }

  register(data: RegisterData): { success: boolean; message?: string } {
    const users = this.getUsersDB();
    const existing = users.find(u => u.email.toLowerCase() === data.email.toLowerCase().trim());
    if (existing) {
      return { success: false, message: 'អ៊ីមែលនេះមានក្នុងប្រព័ន្ធរួចរាល់ហើយ' };
    }

    const newUser: User = {
      id: 'usr_' + Date.now(),
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      phone: data.phone?.trim() || '',
      avatarUrl: '',
      tier: 'free',
      maxEvents: 3,
      joinedDate: new Date().toISOString().slice(0, 10),
      createdAt: new Date().toISOString()
    };

    // Save user
    users.push(newUser);
    this.saveUsersDB(users);

    // Save password
    const passwords = this.getPasswordsDB();
    passwords[newUser.id] = data.password;
    this.savePasswordsDB(passwords);

    this.setCurrentUser(newUser);
    this.gasApi.saveUser(newUser).catch(() => {});
    return { success: true };
  }

  loginWithSocial(provider: AuthProvider, data: {
    email?: string;
    name?: string;
    phone?: string;
    avatarUrl?: string;
    telegramUsername?: string;
  }): { success: boolean; message?: string; user?: User } {
    const users = this.getUsersDB();
    let existingUser: User | undefined;

    if (provider === 'google') {
      const email = (data.email || 'user@gmail.com').toLowerCase().trim();
      existingUser = users.find(u => u.email.toLowerCase() === email);
      if (!existingUser) {
        existingUser = {
          id: 'usr_g_' + Date.now(),
          name: data.name?.trim() || email.split('@')[0],
          email,
          phone: data.phone?.trim() || '',
          avatarUrl: data.avatarUrl || '',
          tier: 'free',
          maxEvents: 3,
          provider: 'google',
          joinedDate: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };
        users.push(existingUser);
        this.saveUsersDB(users);
        this.gasApi.saveUser(existingUser).catch(() => {});
      }
    } else if (provider === 'telegram') {
      const tgUser = (data.telegramUsername || '').replace(/^@/, '').trim();
      const phone = (data.phone || '').trim();
      existingUser = users.find(u =>
        (tgUser && u.telegramUsername?.toLowerCase() === tgUser.toLowerCase()) ||
        (phone && u.phone === phone)
      );

      if (!existingUser) {
        const cleanName = data.name?.trim() || (tgUser ? `@${tgUser}` : (phone || 'Telegram User'));
        const fallbackEmail = data.email?.trim() || `${(tgUser || phone || 'tg_user').replace(/[^a-zA-Z0-9]/g, '') || 'user'}@telegram.org`;
        existingUser = {
          id: 'usr_tg_' + Date.now(),
          name: cleanName,
          email: fallbackEmail,
          phone,
          telegramUsername: tgUser,
          avatarUrl: data.avatarUrl || '',
          tier: 'free',
          maxEvents: 3,
          provider: 'telegram',
          joinedDate: new Date().toISOString().slice(0, 10),
          createdAt: new Date().toISOString()
        };
        users.push(existingUser);
        this.saveUsersDB(users);
        this.gasApi.saveUser(existingUser).catch(() => {});
      }
    }

    if (existingUser) {
      this.setCurrentUser(existingUser);
      return { success: true, user: existingUser };
    }

    return { success: false, message: 'មិនអាចចូលគណនីបានទេ' };
  }

  logout(): void {
    this.currentUser.set(null);
    localStorage.removeItem(this.STORAGE_USER_KEY);
  }

  updateProfile(data: ProfileUpdateData): boolean {
    const current = this.currentUser();
    if (!current) return false;

    const updated: User = {
      ...current,
      name: data.name.trim() || current.name,
      phone: data.phone !== undefined ? data.phone.trim() : current.phone,
      avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : current.avatarUrl,
      telegramUsername: data.telegramUsername !== undefined ? data.telegramUsername.trim().replace(/^@/, '') : current.telegramUsername,
      bio: data.bio !== undefined ? data.bio : current.bio,
      role: data.role !== undefined ? data.role : current.role,
      location: data.location !== undefined ? data.location : current.location,
      partnerName: data.partnerName !== undefined ? data.partnerName : current.partnerName,
      preferences: data.preferences !== undefined ? { ...(current.preferences || {}), ...data.preferences } : current.preferences
    };

    // Update in DB
    const users = this.getUsersDB();
    const idx = users.findIndex(u => u.id === current.id);
    if (idx >= 0) {
      users[idx] = updated;
      this.saveUsersDB(users);
    }

    this.setCurrentUser(updated);
    this.gasApi.saveUser(updated).catch(() => {});
    return true;
  }

  changePassword(data: PasswordChangeData): { success: boolean; message?: string } {
    const current = this.currentUser();
    if (!current) return { success: false, message: 'សូមចូលគណនីជាមុន' };

    const passwords = this.getPasswordsDB();
    const currentSaved = passwords[current.id] || '123456';

    if (currentSaved !== data.currentPassword) {
      return { success: false, message: 'ពាក្យសម្ងាត់បច្ចុប្បន្នមិនត្រឹមត្រូវទេ' };
    }

    if (data.newPassword.length < 6) {
      return { success: false, message: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងហោចណាស់ ៦ តួអក្សរ' };
    }

    if (data.newPassword !== data.confirmPassword) {
      return { success: false, message: 'ការផ្ទៀងផ្ទាត់ពាក្យសម្ងាត់ថ្មីមិនត្រូវគ្នាទេ' };
    }

    passwords[current.id] = data.newPassword;
    this.savePasswordsDB(passwords);
    return { success: true, message: 'បានប្តូរពាក្យសម្ងាត់ដោយជោគជ័យ!' };
  }

  resetPassword(email: string, newPassword?: string): { success: boolean; message?: string } {
    const users = this.getUsersDB();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase().trim());
    if (!user) {
      return { success: false, message: 'រកមិនឃើញគណនីដែលប្រើប្រាស់អ៊ីមែលនេះទេ' };
    }
    if (newPassword) {
      if (newPassword.length < 6) {
        return { success: false, message: 'ពាក្យសម្ងាត់ថ្មីត្រូវមានយ៉ាងហោចណាស់ ៦ តួអក្សរ' };
      }
      const passwords = this.getPasswordsDB();
      passwords[user.id] = newPassword;
      this.savePasswordsDB(passwords);
      return { success: true, message: 'បានកំណត់ពាក្យសម្ងាត់ថ្មីដោយជោគជ័យ! សូមចូលគណនី។' };
    }
    return { success: true, message: 'លេខកូដកំណត់ឡើងវិញត្រូវបានផ្ញើទៅកាន់អ៊ីមែលរបស់អ្នក!' };
  }

  upgradeToPremium(): void {
    const current = this.currentUser();
    if (!current) return;
    const updated: User = {
      ...current,
      tier: 'premium',
      maxEvents: 999
    };
    this.updateProfile(updated);
  }

  downgradeToFree(): void {
    const current = this.currentUser();
    if (!current) return;
    const updated: User = {
      ...current,
      tier: 'free',
      maxEvents: 3
    };
    this.updateProfile(updated);
  }

  resetDemoData(): void {
    this.setCurrentUser(this.defaultDemoUser);
    const users = this.getUsersDB();
    const idx = users.findIndex(u => u.id === this.defaultDemoUser.id);
    if (idx >= 0) {
      users[idx] = this.defaultDemoUser;
    } else {
      users.push(this.defaultDemoUser);
    }
    this.saveUsersDB(users);
    this.gasApi.saveUser(this.defaultDemoUser).catch(() => {});
  }

  private setCurrentUser(user: User): void {
    this.currentUser.set(user);
    localStorage.setItem(this.STORAGE_USER_KEY, JSON.stringify(user));
  }

  private loadStoredUser(): User | null {
    const stored = localStorage.getItem(this.STORAGE_USER_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {}
    }
    // No stored session: the visitor must sign in (no automatic demo login).
    return null;
  }

  private getUsersDB(): User[] {
    const stored = localStorage.getItem(this.STORAGE_USERS_LIST);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {}
    }
    return [this.defaultDemoUser];
  }

  private saveUsersDB(users: User[]): void {
    localStorage.setItem(this.STORAGE_USERS_LIST, JSON.stringify(users));
  }

  private getPasswordsDB(): Record<string, string> {
    const stored = localStorage.getItem(this.STORAGE_PASSWORDS_KEY);
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {}
    }
    return { [this.defaultDemoUser.id]: '123456' };
  }

  private savePasswordsDB(db: Record<string, string>): void {
    localStorage.setItem(this.STORAGE_PASSWORDS_KEY, JSON.stringify(db));
  }

  private ensureDefaultUsers(): void {
    const users = this.getUsersDB();
    if (!users.some(u => u.id === this.defaultDemoUser.id)) {
      users.push(this.defaultDemoUser);
      this.saveUsersDB(users);
    }
  }
}
