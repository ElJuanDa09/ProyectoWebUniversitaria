import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthRequest extends Request {
  user?: any;
}

// ✅ FUNCIÓN PARA MANEJAR ERRORES
const handleError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Error desconocido';
};

const JWT_SECRET = process.env.JWT_SECRET || 'eduplan_secret_2024_dev';

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  console.log('\n🔍 ========== VERIFICANDO TOKEN ==========');
  console.log('   Header Authorization:', authHeader);
  console.log('   Token extraído:', token ? token.substring(0, 30) + '...' : 'NO TOKEN');

  if (!token) {
    console.log('❌ Token no proporcionado');
    return res.status(401).json({
      success: false,
      message: 'Token de acceso requerido'
    });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log('❌ Error verificando token:', handleError(err));
      return res.status(403).json({
        success: false,
        message: 'Token inválido o expirado: ' + handleError(err)
      });
    }
    
    console.log('✅ Token VÁLIDO para usuario:', user);
    req.user = user;
    next();
  });
};

export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.rol !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Se requieren permisos de administrador'
    });
  }
  next();
};