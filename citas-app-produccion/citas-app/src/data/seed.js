// Datos reales de la clínica: agrega aquí las especialidades que
// ofrezcan de verdad. Formato: [nombre, descripción].
export const ESPECIALIDADES_SEED = [];

// Médicos reales de la clínica. Formato:
// { usuario, clave, cmp, nombres, apellidos, especialidad(nombre) }
// El campo "especialidad" debe coincidir exactamente con uno de los
// nombres declarados en ESPECIALIDADES_SEED.
export const MEDICOS_SEED = [];

// IMPORTANTE: esta es la única cuenta con la que se puede entrar al
// sistema mientras no exista una pantalla para crear médicos o más
// administradores desde la interfaz. Cambia la clave antes de lanzar
// el prototipo a producción.
export const ADMIN_SEED = {
  usuario: 'admin.recepcion',
  clave: 'admin123',
  codigoEmpleado: 'EMP-0091',
  nombres: 'Carla Mendoza',
};

// Ya no se siembra ningún paciente de ejemplo: los pacientes reales
// se registran desde el formulario de la propia aplicación.
export const PACIENTE_DEMO_SEED = null;
