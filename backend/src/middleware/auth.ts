
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

interface TokenPayload {
  id: string;
  username: string;
  role: string;
  linkedEntityId?: string | null;
}

export function authenticateToken(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.substring(7)
    : null;

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Vui long dang nhap de tiep tuc.',
    });
    return;
  }

  const secret = process.env.JWT_SECRET;

  if (!secret) {
    res.status(500).json({
      success: false,
      message: 'May chu chua cau hinh JWT.',
    });
    return;
  }

  try {
    const user = jwt.verify(token, secret) as TokenPayload;
    res.locals.user = user;
    next();
  } catch {
    res.status(401).json({
      success: false,
      message: 'Phien dang nhap khong hop le hoac da het han.',
    });
  }
}

export function authorizeRoles(...roles: string[]) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.user as TokenPayload | undefined;

    if (!user || !roles.includes(user.role)) {
      res.status(403).json({
        success: false,
        message: 'Ban khong co quyen thuc hien chuc nang nay.',
      });
      return;
    }

    next();
  };
}
