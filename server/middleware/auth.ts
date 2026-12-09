import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/User';

export interface AuthenticatedRequest extends Request {
  user?: any;
}

const JWT_SECRET = process.env.JWT_SECRET || 'diet_manager_clay_jwt_secret_key_2026_dev';

export async function protect(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
  let token: string | undefined;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (!token) {
        res.status(401).json({
          success: false,
          message: 'Not authorized, no token provided',
        });
        return;
      }

      // Verify token
      const decoded = jwt.verify(token, JWT_SECRET) as { id: string; email: string };

      // Find user by id
      const user = await UserModel.findById(decoded.id);

      if (!user) {
        res.status(401).json({
          success: false,
          message: 'Not authorized, user no longer exists',
        });
        return;
      }

      req.user = user;
      next();
    } catch (error) {
      console.error('JWT verification failed:', (error as Error).message);
      res.status(401).json({
        success: false,
        message: 'Not authorized, token invalid or expired',
      });
      return;
    }
  } else {
    res.status(401).json({
      success: false,
      message: 'Not authorized, no Bearer token in headers',
    });
    return;
  }
}
