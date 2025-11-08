import express from "express";
import { authenticateToken } from "../middleware/auth";
import { connectDB } from "../database/connection";
import sql from "mssql";

const router = express.Router();

// Todas las rutas aquí son protegidas
router.use(authenticateToken);

// Perfil de usuario
router.get("/profile", async (req: any, res) => {
  try {
    const pool = await connectDB();
    const request = pool.request();
    request.input("id", sql.Int, req.user.id);
    
    const result = await request.query(`
      SELECT id, nombre, email, created_at 
      FROM Usuarios 
      WHERE id = @id
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "Usuario no encontrado" 
      });
    }

    res.json({ 
      success: true, 
      user: result.recordset[0] 
    });
  } catch (error) {
    console.error("Error obteniendo perfil:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error del servidor" 
    });
  }
});

// Actualizar perfil
router.put("/profile", async (req: any, res) => {
  try {
    const { nombre } = req.body;
    const pool = await connectDB();
    const request = pool.request();
    
    request.input("id", sql.Int, req.user.id);
    request.input("nombre", sql.VarChar, nombre);
    
    await request.query(`
      UPDATE Usuarios 
      SET nombre = @nombre 
      WHERE id = @id
    `);

    res.json({ 
      success: true, 
      message: "Perfil actualizado correctamente" 
    });
  } catch (error) {
    console.error("Error actualizando perfil:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error del servidor" 
    });
  }
});

export default router;