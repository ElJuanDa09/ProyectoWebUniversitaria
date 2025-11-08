import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

const usersFilePath = path.join(__dirname, '../database/users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'eduplan_secret_2024_dev';

interface User {
  id: number;
  nombre: string;
  email: string;
  password: string;
  rol: string;
  createdAt: string;
}

interface UsersData {
  users: User[];
}

// ✅ FUNCIÓN AUXILIAR PARA MANEJAR ERRORES
const handleError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return 'Error desconocido';
};

// Inicializar archivo
const initializeUsersFile = (): void => {
  try {
    const dir = path.dirname(usersFilePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    
    if (!fs.existsSync(usersFilePath)) {
      const initialData: UsersData = { users: [] };
      fs.writeFileSync(usersFilePath, JSON.stringify(initialData, null, 2));
    }
  } catch (error) {
    console.error('Error inicializando archivo users:', handleError(error));
  }
};

// Leer usuarios
const readUsers = (): UsersData => {
  try {
    initializeUsersFile();
    const data = fs.readFileSync(usersFilePath, 'utf8');
    const parsed = JSON.parse(data);
    
    if (!parsed.users || !Array.isArray(parsed.users)) {
      const initialData: UsersData = { users: [] };
      fs.writeFileSync(usersFilePath, JSON.stringify(initialData, null, 2));
      return initialData;
    }
    
    return parsed;
  } catch (error) {
    console.error('Error leyendo users.json:', handleError(error));
    const initialData: UsersData = { users: [] };
    fs.writeFileSync(usersFilePath, JSON.stringify(initialData, null, 2));
    return initialData;
  }
};

// Guardar usuarios
const saveUsers = (data: UsersData): void => {
  try {
    fs.writeFileSync(usersFilePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error('Error guardando usuarios:', handleError(error));
    throw error;
  }
};

// Generar ID
const generateId = (users: User[]): number => {
  return users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
};

// Controlador de registro
export const register = async (req: Request, res: Response) => {
  try {
    const { nombre, email, password } = req.body;

    console.log('📝 Intento de registro:', { nombre, email });

    if (!nombre || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos'
      });
    }

    const usersData = readUsers();
    const userExists = usersData.users.find(user => user.email === email);
    
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'El correo ya está registrado'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser: User = {
      id: generateId(usersData.users),
      nombre,
      email,
      password: hashedPassword,
      rol: 'user',
      createdAt: new Date().toISOString()
    };

    usersData.users.push(newUser);
    saveUsers(usersData);

    const token = jwt.sign(
      { id: newUser.id, email: newUser.email, rol: newUser.rol },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente',
      token,
      user: {
        id: newUser.id,
        nombre: newUser.nombre,
        email: newUser.email,
        rol: newUser.rol
      }
    });

  } catch (error) {
    console.error('Error en registro:', handleError(error));
    res.status(500).json({
      success: false,
      message: 'Error del servidor: ' + handleError(error)
    });
  }
};

// Controlador de login
export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    console.log('🔐 Intento de login:', email);

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos'
      });
    }

    const usersData = readUsers();
    const user = usersData.users.find(user => user.email === email);
    
    if (!user) {
      console.log('❌ Usuario no encontrado');
      return res.status(400).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    console.log('🔑 Comparando contraseñas...');
    const validPassword = await bcrypt.compare(password, user.password);
    console.log('✅ Resultado bcrypt.compare:', validPassword);

    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, rol: user.rol },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    console.log('🎉 Login exitoso');

    res.json({
      success: true,
      message: 'Login exitoso',
      token,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol
      }
    });

  } catch (error) {
    console.error('Error en login:', handleError(error));
    res.status(500).json({
      success: false,
      message: 'Error del servidor: ' + handleError(error)
    });
  }
};

// Controlador de perfil
export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const usersData = readUsers();
    const user = usersData.users.find(u => u.id === userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Error obteniendo perfil:', handleError(error));
    res.status(500).json({
      success: false,
      message: 'Error del servidor: ' + handleError(error)
    });
  }
};

// Controlador de actualizar perfil
export const updateProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user.id;
    const { nombre } = req.body;

    const usersData = readUsers();
    const userIndex = usersData.users.findIndex(u => u.id === userId);

    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    if (nombre) {
      usersData.users[userIndex].nombre = nombre;
    }

    saveUsers(usersData);

    res.json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      user: {
        id: usersData.users[userIndex].id,
        nombre: usersData.users[userIndex].nombre,
        email: usersData.users[userIndex].email,
        rol: usersData.users[userIndex].rol
      }
    });

  } catch (error) {
    console.error('Error actualizando perfil:', handleError(error));
    res.status(500).json({
      success: false,
      message: 'Error del servidor: ' + handleError(error)
    });
  }
};

// Controlador de diagnóstico
export const diagnostic = (req: Request, res: Response) => {
  try {
    const usersData = readUsers();
    
    const diagnosticInfo = {
      success: true,
      system: {
        usersFile: {
          exists: fs.existsSync(usersFilePath),
          path: usersFilePath,
          size: fs.existsSync(usersFilePath) ? fs.statSync(usersFilePath).size : 0
        },
        jwtSecret: {
          defined: !!process.env.JWT_SECRET,
          length: process.env.JWT_SECRET?.length || 0
        },
        users: {
          total: usersData.users.length,
          list: usersData.users.map(u => ({
            id: u.id,
            email: u.email,
            nombre: u.nombre,
            rol: u.rol
          }))
        }
      }
    };

    console.log('🔍 Diagnóstico ejecutado');
    res.json(diagnosticInfo);
  } catch (error) {
    console.error('Error en diagnóstico:', handleError(error));
    res.status(500).json({
      success: false,
      error: handleError(error)
    });
  }
};