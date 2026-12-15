import {
  BadRequestException,
  ConflictException,
  Injectable,
  OnModuleInit,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'crypto';
import { User } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { UserRole } from '../common/user-role.enum';
import {
  AccessRequestRecord,
  AuthResponse,
  LoginDto,
  NotificationRecord,
  RegisterDto,
  RequestAccessDto,
  SafeUser,
  UpdateUserDto,
} from './auth.types';

const PLAYER_ACCOUNT_NAMES = [
  'Reshma',
  'Vijay',
  'Archit',
  'Rajeev',
  'Anoop',
  'Pankaj',
  'Yuvi',
  'Jagadeesh',
  'Meghana',
  'Imran',
  'Fazil',
  'Ravi',
  'Santosh',
  'Santu',
  'Thasvanth',
  'Sukumar',
  'Anusha',
] as const;

const ADMIN_PLAYER_NAMES = new Set(['Reshma', 'Santosh', 'Santu']);

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly jwtSecret = process.env.JWT_SECRET ?? 'smash-circle-dev-secret';
  private readonly defaultAdmin = {
    username: 'imran',
    email: 'imran@smashcircle.io',
    fullName: 'Imran',
    password: 'imran',
  } as const;
  private readonly accessRequests: AccessRequestRecord[] = [];
  private readonly notifications: NotificationRecord[] = [];

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit(): Promise<void> {
    await this.prisma.user.upsert({
      where: { email: this.defaultAdmin.email },
      update: {
        username: this.defaultAdmin.username,
        fullName: this.defaultAdmin.fullName,
        role: UserRole.ADMIN,
        status: 'active',
        passwordHash: this.hashPassword(this.defaultAdmin.password),
      },
      create: {
        username: this.defaultAdmin.username,
        email: this.defaultAdmin.email,
        fullName: this.defaultAdmin.fullName,
        role: UserRole.ADMIN,
        status: 'active',
        passwordHash: this.hashPassword(this.defaultAdmin.password),
      },
    });

    await Promise.all(
      PLAYER_ACCOUNT_NAMES.filter(
        (name) => name.toLowerCase() !== this.defaultAdmin.username,
      ).map((name) => this.ensurePlayerAccount(name)),
    );
  }

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    const username = (dto.username ?? dto.email).trim().toLowerCase();

    if (!email || !dto.fullName.trim() || !dto.password || dto.password.length < 8 || username.length < 3) {
      throw new BadRequestException('Name, email, username, and a password of at least 8 characters are required');
    }

    if (this.isDefaultAdminIdentity(username, email)) {
      throw new ConflictException('Default admin identity is reserved and cannot be changed');
    }

    const existing = await this.prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      throw new ConflictException('User already exists');
    }

    const user = await this.prisma.user.create({
      data: {
      username,
      email,
      fullName: dto.fullName.trim(),
        role: UserRole.MEMBER,
      status: 'active',
      passwordHash: this.hashPassword(dto.password),
      },
    });
    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const identifier = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: identifier },
          { username: identifier },
          { email: `${identifier}@smashcircle.io` },
        ],
      },
    });

    if (
      !user ||
      user.deletedAt ||
      !this.verifyPassword(dto.password, user.passwordHash) ||
      user.status !== 'active'
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.buildAuthResponse(user);
  }

  async validateToken(token: string): Promise<SafeUser> {
    const [header, payload, signature] = token.split('.');
    if (!header || !payload || !signature) {
      throw new UnauthorizedException('Invalid token');
    }

    const expectedSignature = this.signTokenSegment(`${header}.${payload}`);
    const expectedBuffer = Buffer.from(expectedSignature);
    const signatureBuffer = Buffer.from(signature);
    if (
      expectedBuffer.length !== signatureBuffer.length ||
      !timingSafeEqual(expectedBuffer, signatureBuffer)
    ) {
      throw new UnauthorizedException('Invalid token signature');
    }

    let subject: string;
    try {
      const decodedPayload = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf-8'),
      ) as { sub?: string; exp?: number };
      if (!decodedPayload.sub || !decodedPayload.exp || decodedPayload.exp <= Date.now() / 1000) {
        throw new Error('Expired or incomplete token');
      }
      subject = decodedPayload.sub;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }

    const user = await this.prisma.user.findUnique({ where: { id: subject } });
    if (!user || user.deletedAt || user.status !== 'active') {
      throw new UnauthorizedException('User not found');
    }

    return this.toSafeUser(user);
  }

  async requestAccess(dto: RequestAccessDto): Promise<AccessRequestRecord> {
    const fullName = dto.fullName.trim();
    const email = dto.email.trim().toLowerCase();
    const phone = dto.phone.trim();
    const purpose = (dto.purpose ?? 'General access request').trim();

    if (!fullName || !email || !phone || !purpose) {
      throw new BadRequestException('Full name, email, phone, and purpose are required');
    }

    const existing = this.accessRequests.find(
      (request) => request.email === email && request.status === 'pending',
    );
    if (existing) {
      return existing;
    }

    const request: AccessRequestRecord = {
      id: `access-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      fullName,
      email,
      phone,
      purpose,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    this.accessRequests.unshift(request);

    const adminTarget = '+91 9738948943';
    this.notifications.unshift({
      id: `notification-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: 'Access request received',
      message: `${fullName} requested platform access for ${purpose}. WhatsApp alert queued to ${adminTarget}.`,
      channel: 'WhatsApp',
      target: adminTarget,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return request;
  }

  async approveAccessRequest(id: string): Promise<AccessRequestRecord> {
    const request = this.accessRequests.find((item) => item.id === id);
    if (!request) {
      throw new BadRequestException('Access request not found');
    }

    request.status = 'approved';

    this.notifications.unshift({
      id: `notification-${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: 'Access approved',
      message: `Your access request for Smash Circle was approved. Please sign in with ${request.email}.`,
      channel: 'WhatsApp',
      target: request.phone,
      read: false,
      createdAt: new Date().toISOString(),
    });

    return request;
  }

  async rejectAccessRequest(id: string): Promise<AccessRequestRecord> {
    const request = this.accessRequests.find((item) => item.id === id);
    if (!request) {
      throw new BadRequestException('Access request not found');
    }

    request.status = 'rejected';
    return request;
  }

  listAccessRequests(): AccessRequestRecord[] {
    return this.accessRequests;
  }

  listNotifications(): NotificationRecord[] {
    return this.notifications;
  }

  async listUsers(): Promise<SafeUser[]> {
    const users = await this.prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return users.map((user) => this.toSafeUser(user));
  }

  async updateUser(
    id: string,
    dto: UpdateUserDto,
    currentUserId?: string,
  ): Promise<SafeUser> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.deletedAt) {
      throw new NotFoundException('User not found');
    }
    if (id === currentUserId && (dto.role !== undefined || dto.status !== undefined)) {
      throw new BadRequestException('You cannot change your own role or status');
    }

    if (dto.role !== undefined && !Object.values(UserRole).includes(dto.role)) {
      throw new BadRequestException('User role is invalid');
    }
    if (
      dto.status !== undefined &&
      dto.status !== 'active' &&
      dto.status !== 'inactive'
    ) {
      throw new BadRequestException('User status is invalid');
    }

    if (this.isDefaultAdminIdentity(user.username, user.email)) {
      throw new BadRequestException('The default admin account cannot be changed');
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        role: dto.role ?? user.role,
        status: dto.status ?? user.status,
      },
    });
    return this.toSafeUser(updated);
  }

  async deleteUser(id: string, currentUserId: string): Promise<void> {
    if (id === currentUserId) {
      throw new BadRequestException('You cannot delete your own account');
    }

    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user || user.deletedAt) {
      throw new NotFoundException('User not found');
    }
    if (this.isDefaultAdminIdentity(user.username, user.email)) {
      throw new BadRequestException('The default admin account cannot be deleted');
    }

    await this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'inactive' },
    });
  }

  private isDefaultAdminIdentity(username: string, email: string): boolean {
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    return (
      normalizedUsername === this.defaultAdmin.username ||
      normalizedEmail === this.defaultAdmin.email ||
      normalizedEmail === `${this.defaultAdmin.username}@smashcircle.io`
    );
  }

  private async ensurePlayerAccount(fullName: string): Promise<void> {
    const username = fullName.toLowerCase();
    await this.prisma.user.upsert({
      where: { username },
      update: {
        email: `${username}@smashcircle.io`,
        fullName,
        role: ADMIN_PLAYER_NAMES.has(fullName)
          ? UserRole.ADMIN
          : UserRole.MEMBER,
        status: 'active',
        deletedAt: null,
        passwordHash: this.hashPassword(username),
      },
      create: {
        username,
        email: `${username}@smashcircle.io`,
        fullName,
        role: ADMIN_PLAYER_NAMES.has(fullName)
          ? UserRole.ADMIN
          : UserRole.MEMBER,
        status: 'active',
        passwordHash: this.hashPassword(username),
      },
    });
  }

  private buildAuthResponse(user: User): AuthResponse {
    const safeUser = this.toSafeUser(user);

    return {
      accessToken: this.createAccessToken(safeUser),
      user: safeUser,
    };
  }

  private createAccessToken(user: SafeUser): string {
    const header = this.encodeBase64Url({ alg: 'HS256', typ: 'JWT' });
    const payload = this.encodeBase64Url({
      sub: user.id,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12,
    });
    const signature = this.signTokenSegment(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
  }

  private encodeBase64Url(value: unknown): string {
    return Buffer.from(JSON.stringify(value))
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  private signTokenSegment(value: string): string {
    return createHmac('sha256', this.jwtSecret)
      .update(value)
      .digest('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
  }

  private hashPassword(password: string): string {
    const salt = randomBytes(16).toString('hex');
    return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  }

  private verifyPassword(password: string, storedHash: string): boolean {
    const [salt, digest] = storedHash.split(':');
    if (!salt || !digest) return false;
    const expected = Buffer.from(digest, 'hex');
    const actual = scryptSync(password, salt, 64);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  }

  private toSafeUser(user: User): SafeUser {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role as UserRole,
      status: user.status as 'active' | 'inactive',
      createdAt:
        user.createdAt instanceof Date
          ? user.createdAt.toISOString()
          : user.createdAt,
    };
  }
}
