import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import fs from 'fs';
import path from 'path';

const usersFilePath = path.join(__dirname, '../database/users.json');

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

// Leer usuarios del archivo JSON
const readUsers = (): UsersData => {
  try {
    const data = fs.readFileSync(usersFilePath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return { users: [] };
  }
};

// Guardar usuarios en el archivo JSON
const saveUsers = (data: UsersData): void => {
  fs.writeFileSync(usersFilePath, JSON.stringify(data, null, 2));
};

// Generar ID único
const generateId = (users: User[]): number => {
  return users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1;
};

export const register = async (req: Request, res: Response) => {
  try {
    const { nombre, email, password } = req.body;

    // Validaciones
    if (!nombre || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    const usersData = readUsers();

    // Verificar si el usuario ya existe
    const userExists = usersData.users.find(user => user.email === email);
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'El correo ya está registrado'
      });
    }

    // Hash de la contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    // Crear nuevo usuario
    const newUser: User = {
      id: generateId(usersData.users),
      nombre,
      email,
      password: hashedPassword,
      rol: 'user', // Rol por defecto
      createdAt: new Date().toISOString()
    };

    // Guardar usuario
    usersData.users.push(newUser);
    saveUsers(usersData);

    // Generar token JWT
    const token = jwt.sign(
      {
        id: newUser.id,
        email: newUser.email,
        rol: newUser.rol
      },
      process.env.JWT_SECRET || 'eduplan_secret_2024',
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
    console.error('Error en registro:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Validaciones
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos'
      });
    }

    const usersData = readUsers();

    // Buscar usuario
    const user = usersData.users.find(user => user.email === email);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Verificar contraseña
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(400).json({
        success: false,
        message: 'Credenciales inválidas'
      });
    }

    // Generar token JWT
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        rol: user.rol
      },
      process.env.JWT_SECRET || 'eduplan_secret_2024',
      { expiresIn: '24h' }
    );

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
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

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
    console.error('Error obteniendo perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};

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

    // Actualizar nombre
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
    console.error('Error actualizando perfil:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor'
    });
  }
};