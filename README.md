# Proyecto No-Country-CRM

Este es un CRM y una aplicación web en desarrollo para la simulación de No Country (S03-26-Equipo-17).

## Estructura del Proyecto

El proyecto se divide en los siguientes componentes principales:

*   **`frontend/`**: Interfaz de usuario construida con React, Tailwind CSS y Javascript.
*   **`backend/`**: Lógica de negocio y API desarrollada con Java y Spring Framework.
*   **`IA/`**: Componentes de IA y procesamiento de datos.

## Configuración y Setup

### Prerrequisitos

*   Node.js (v18+)
*   Java JDK 25+
*   Maven

### Instalación

1.  Clona el repositorio.
2.  Navega a la carpeta deseada (`frontend` o `backend`).
3.  Sigue las instrucciones específicas en los directorios correspondientes para iniciar los servicios.

---
*Desarrollado como parte de la experiencia de simulación de No Country.*

## Despliegue público

El frontend se publica en Vercel y la API Java en Render; PostgreSQL se aloja en Neon.
El frontend ofrece acceso/registro, resumen de métricas, listado y gestión de contactos,
historial de actividad y exportación CSV. Se conecta a la API mediante Fetch.

### Frontend (Vercel)

1. Importa este repositorio en [Vercel](https://vercel.com/new).
2. Selecciona `frontend` como **Root Directory** y deja que Vercel detecte Vite.
3. Usa `npm run build` como comando de build y `dist` como directorio de salida si Vercel
   no los detecta automáticamente.
4. Configura `VITE_API_URL` con la URL pública del backend (por ejemplo,
   `https://no-country-crm-api.onrender.com`) y vuelve a desplegar si el backend cambia.
   En desarrollo, el frontend usa esta misma URL por defecto.
5. Si cambias el dominio de Vercel, actualiza `APP_CORS_ALLOWED_ORIGIN_PATTERNS` en Render
   para permitir las solicitudes del nuevo frontend.

### Base de datos (Neon)

1. Crea una base PostgreSQL en [Neon](https://console.neon.tech/).
2. Copia la cadena de conexión compatible con JDBC, el usuario y la contraseña. Usa
   `jdbc:postgresql://...` y conserva `?sslmode=require` al final de la URL.

### API (Render)

1. Publica los cambios en GitHub y abre el Blueprint de Render para importar el archivo
   `render.yaml` de este repositorio.
2. Cuando Render solicite variables marcadas como secretas, configúralas en el panel de
   Render; no las añadas a Git. La URL de Neon debe ser JDBC; `SPRING_DATASOURCE_DRIVER_CLASS_NAME`,
   `SPRING_JPA_HIBERNATE_DDL_AUTO` y `SPRING_JPA_PROPERTIES_HIBERNATE_DIALECT` ya vienen
   preconfiguradas.
3. Para `APPLICATION_SECURITY_JWT_SECRET_KEY`, genera una clave Base64 segura y única.
   `BREVO_API_KEY` y las tres variables `TWILIO_*` habilitan correo y WhatsApp; la API
   puede iniciar sin ellas, pero esas integraciones quedarán desactivadas.
4. `APP_CORS_ALLOWED_ORIGIN_PATTERNS` incluye el origen Vercel configurado en `render.yaml`.
   Si cambia el dominio del frontend, actualiza el valor en Render y reinicia la API.

Los servicios gratuitos pueden suspenderse por inactividad o tener límites de uso. La
documentación de la API quedará disponible en `https://<api-de-render>/swagger-ui/index.html`.
