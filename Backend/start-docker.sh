#!/bin/bash
echo "🚀 Construyendo imagen Docker para EduPlan..."
docker build -t eduplan-backend .

echo "🎯 Ejecutando contenedor en puerto 3000..."
docker run -p 3000:3000 -v $(pwd)/src:/app/src eduplan-backend
