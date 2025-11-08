import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import bodyParser from "body-parser";
import authRoutes from "./routes/auth";
import { authenticateToken } from "./middleware/auth";

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(bodyParser.json());

// Rutas de autenticación
app.use("/api/auth", authRoutes);

// Ruta de verificación de servidor
app.get("/", (req, res) => {
  res.send("Servidor funcionando con TypeScript y autenticación JWT 🚀");
});

// Ruta protegida de ejemplo
app.get("/api/protected", authenticateToken, (req: any, res) => {
  res.json({
    success: true,
    message: "Acceso a ruta protegida exitoso",
    user: req.user
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
  console.log(`🔐 Sistema de autenticación activo`);
});