import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { DatabaseService } from '../recipes/database.service';
import { PublicUserDTO, UserModelDTO } from './dto/models';

const JWT_SECRET = process.env.JWT_SECRET ?? 'recipe-app-dev-secret';
const COOKIE_NAME = 'token';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class UsersService {
  constructor(private readonly database: DatabaseService) {}

  async register(
    email: string,
    password: string,
    name: string,
    res: Response,
  ): Promise<PublicUserDTO> {
    const normalizedEmail = email?.trim().toLowerCase();
    const normalizedName = name?.trim();

    if (!normalizedEmail || !normalizedName || !password) {
      throw new BadRequestException('Заполните все поля');
    }

    if (password.length < 6) {
      throw new BadRequestException(
        'Пароль должен быть не короче 6 символов',
      );
    }

    if (await this.database.getUserByEmail(normalizedEmail)) {
      throw new ConflictException(
        'Пользователь с таким email уже существует',
      );
    }

    const hash = await bcrypt.hash(password, 10);
    const user = await this.database.createUser({
      email: normalizedEmail,
      password: hash,
      name: normalizedName,
      role: 'user',
    });

    this.startSession(user.id, res);
    return this.toPublicUser(user);
  }

  async login(
    email: string,
    password: string,
    res: Response,
  ): Promise<PublicUserDTO> {
    const normalizedEmail = email?.trim().toLowerCase();
    const user = normalizedEmail
      ? await this.database.getUserByEmail(normalizedEmail)
      : undefined;

    if (
      !user ||
      !password ||
      !(await bcrypt.compare(password, user.password))
    ) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    this.startSession(user.id, res);
    return this.toPublicUser(user);
  }

  async getMe(req: Request): Promise<PublicUserDTO> {
    const userId = this.userIdFromRequest(req);
    const user = await this.database.getUserById(userId);

    if (!user) {
      throw new UnauthorizedException('Пользователь не найден');
    }

    return this.toPublicUser(user);
  }

  endSession(res: Response): void {
    res.clearCookie(COOKIE_NAME, { path: '/' });
  }

  userIdFromRequest(req: Request): string {
    const token = this.readCookie(req, COOKIE_NAME);

    if (!token) {
      throw new UnauthorizedException('Требуется авторизация');
    }

    try {
      const payload = jwt.verify(token, JWT_SECRET);

      if (typeof payload === 'string' || typeof payload.sub !== 'string') {
        throw new Error('Некорректный payload');
      }

      return payload.sub;
    } catch {
      throw new UnauthorizedException('Сессия недействительна');
    }
  }

  private toPublicUser(user: UserModelDTO): PublicUserDTO {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  }

  private startSession(userId: string, res: Response): void {
    const token = jwt.sign({ sub: userId }, JWT_SECRET, {
      expiresIn: SESSION_TTL_MS / 1000,
    });

    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false,
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
  }

  private readCookie(req: Request, name: string): string | undefined {
    const cookie = req.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`));

    return cookie?.slice(name.length + 1);
  }
}
