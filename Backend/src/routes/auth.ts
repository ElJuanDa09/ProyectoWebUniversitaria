import { Router } from 'express';
import { 
  register, 
  login, 
  getProfile, 
  updateProfile, 
  diagnostic
} from '../controllers/authController';
import { authenticateToken } from '../middleware/auth'; // ✅ Se importa desde auth.ts

const router = Router();

// Rutas públicas
router.post('/register', register);
router.post('/login', login);
router.get('/diagnostic', diagnostic);

// Rutas protegidas
router.get('/profile', authenticateToken, getProfile);
router.put('/profile', authenticateToken, updateProfile);

export default router;