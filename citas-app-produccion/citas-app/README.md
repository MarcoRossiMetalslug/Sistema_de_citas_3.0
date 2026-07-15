# Sistema de Gestión de Citas y Atención de Pacientes — Clínica Santa Rita

Prototipo funcional en **React + Vite**, implementado a partir del caso de estudio y del
diagrama de clases (`Diagrama_de_Clases_-_Sistema_Gestion_de_Citas.drawio`). No es una demo
de una sola pantalla: es un sistema navegable con registro real de pacientes, login por
rol, solicitud y gestión de citas, atención médica, historial clínico y recetas.

## Roles del sistema

| Rol | Qué puede hacer |
|---|---|
| **Paciente** | Registrarse, iniciar sesión, solicitar citas (especialidad → médico → fecha → horario disponible), ver sus citas y consultar su historial clínico con recetas. |
| **Médico** | Ver su agenda del día (pacientes citados), registrar la atención médica (síntomas, diagnóstico, tratamiento, observaciones) y emitir una receta con uno o varios medicamentos (nombre, dosis, frecuencia, duración). |
| **Personal administrativo** | Ver todas las citas con filtros por fecha, paciente, médico o especialidad; confirmar, reprogramar o cancelar citas; revisar la bitácora de acciones del sistema. |

Cada acción importante (registrar paciente, confirmar/reprogramar/cancelar cita, registrar
atención, emitir receta) queda registrada en `AccionSistema` junto con el usuario
responsable, tal como pide el caso de estudio.

## Cuenta inicial

`src/data/seed.js` ya no trae médicos, especialidades ni pacientes de ejemplo: están vacíos
para que cargues los datos reales de tu clínica. La única cuenta que se siembra
automáticamente es la de personal administrativo, para poder entrar por primera vez:

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin.recepcion` | `admin123` | Personal administrativo |

**Cambia esa contraseña antes de lanzar el prototipo a producción** (edita `ADMIN_SEED` en
`src/data/seed.js` y vuelve a desplegar; o, mejor aún, agrega más adelante una pantalla para
cambiarla desde la propia interfaz).

Como todavía no existe una pantalla para crear médicos ni especialidades desde la UI, la
forma de cargarlos por ahora es añadiéndolos directamente a `ESPECIALIDADES_SEED` y
`MEDICOS_SEED` en `src/data/seed.js` **antes de la primera vez que arranca el sistema**
(la siembra inicial solo ocurre una vez; si el sistema ya se inicializó, edita los datos
directamente en MongoDB o agrega una pantalla de administración).

Los pacientes se registran normalmente desde el formulario público ("Regístrate aquí" en
la pantalla de login).

## Cómo se implementó el diagrama de clases

Cada clase del diagrama tiene su archivo en `src/model/`, con sus atributos, métodos y
relaciones (generalización, composición, agregación):

```
src/model/
├── Usuario.js      # Usuario (base) + Paciente, Medico, PersonalAdministrativo (generalización)
├── Especialidad.js # Especialidad · listarMedicos()
├── Agenda.js        # AgendaMedica + HorarioAgenda (composición)
├── Cita.js          # CitaMedica + enum EstadoCita
├── Clinico.js        # HistorialClinico + AtencionMedica (composición)
├── Receta.js         # RecetaMedica + DetalleMedicamento (composición)
└── AccionSistema.js  # Bitácora de auditoría
```

`src/store/ClinicaSistema.js` es la raíz de agregación: orquesta todas las clases (verifica
disponibilidad, reserva/libera horarios, genera la cita en estado "pendiente", asocia la
atención al historial clínico del paciente, etc.) y persiste cada cambio en MongoDB a
través de `netlify/functions/estado.js` (ver sección "Persistencia" más abajo).

## Estructura del proyecto

```
citas-app/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── main.jsx
    ├── App.jsx                 # Enrutamiento por rol (login/registro/paciente/médico/admin)
    ├── App.css
    ├── model/                  # Clases del diagrama (ver arriba)
    ├── data/seed.js             # Especialidades, médicos y usuario administrativo iniciales
    ├── store/ClinicaSistema.js  # Lógica de negocio + persistencia en MongoDB (vía /api/estado)
    ├── context/ClinicaContext.jsx
    ├── components/              # Navbar, EstadoBadge, Modal
    └── pages/
        ├── LoginPage.jsx
        ├── RegistroPacientePage.jsx
        ├── PacienteDashboard.jsx
        ├── MedicoDashboard.jsx
        └── AdminDashboard.jsx
```

## Cómo abrirlo en StackBlitz

**Opción A — Import por GitHub (recomendado):**
1. Sube esta carpeta (`citas-app/`) a un repositorio de GitHub.
2. Ve a `https://stackblitz.com/github/<usuario>/<repo>` (reemplaza con tu repo).
3. StackBlitz detecta el `package.json` y ejecuta `npm install` + `npm run dev` automáticamente.

**Opción B — Crear el proyecto manualmente en StackBlitz:**
1. Entra a [stackblitz.com](https://stackblitz.com) → "Create new project" → plantilla **Vite + React**.
2. Borra los archivos de ejemplo que trae la plantilla.
3. Copia y pega el contenido de cada archivo de esta carpeta respetando la misma
   estructura de carpetas (`src/model/`, `src/data/`, `src/store/`, `src/context/`,
   `src/components/`, `src/pages/`).
4. StackBlitz recarga solo; no necesitas instalar nada manualmente.

**Opción C — Local:**
```bash
npm install
npm run dev
```

## Persistencia: MongoDB vía Netlify Functions

`ClinicaSistema` mantiene la lógica de negocio en memoria (igual que antes), pero cada
cambio se guarda de inmediato en MongoDB a través de `netlify/functions/estado.js`, que
expone `GET/PUT /api/estado`. Esto hace que los datos sean compartidos entre navegadores y
dispositivos, no solo locales a cada uno.

**Configuración necesaria:**

1. Crea un clúster en [MongoDB Atlas](https://www.mongodb.com/atlas) (o usa el que ya
   tengas) y copia su cadena de conexión.
2. En Netlify: *Site settings → Environment variables* → agrega `MONGODB_URI` con esa
   cadena.
3. Para desarrollo local, copia `.env.example` como `.env` y pega ahí la misma cadena, luego
   corre `npm run netlify-dev` (necesitas la CLI de Netlify: `npm i -g netlify-cli`) para que
   la función `/api/estado` esté disponible junto con el frontend.
4. Si solo corres `npm run dev` (Vite puro, como en StackBlitz por defecto) la función de
   Netlify **no** está disponible: la app hará *fallback* automático a `localStorage` del
   navegador y avisará por consola. Para probar la conexión real a MongoDB necesitas
   `netlify dev` o desplegar el sitio en Netlify.

**Otras notas sobre el alcance del prototipo:**

- Las contraseñas se guardan en texto plano en la base de datos. Es aceptable para un
  prototipo, pero **antes de manejar datos reales de pacientes deberías agregar hashing de
  contraseñas** (por ejemplo con `bcrypt`) en las funciones de autenticación.
- El horario de atención simulado es de 09:00–13:00 y 15:00–18:00 en bloques de 30 minutos,
  generado dinámicamente por médico y por día en `AgendaMedica`.
