// scripts/sembrar-datos-ejemplo.mjs
//
// Agrega especialidades, médicos y un paciente de prueba directo en
// MongoDB, SIN pasar por el endpoint público /api/estado (que no tiene
// autenticación) y SIN borrar los datos que ya existan (admin, citas
// reales, etc.). Es seguro correrlo más de una vez: si un usuario ya
// existe (mismo campo "usuario"), lo salta en vez de duplicarlo.
//
// Cómo correrlo:
//   1. Asegúrate de tener un archivo .env en la raíz de citas-app/ con
//      MONGODB_URI=mongodb+srv://... (la misma que usa Netlify).
//   2. Desde citas-app/, ejecuta:
//        node --env-file=.env scripts/sembrar-datos-ejemplo.mjs
//      (Si tu versión de Node es menor a 20 y no soporta --env-file,
//      instala dotenv: npm i -D dotenv, y agrega al inicio de este
//      archivo: import 'dotenv/config';)

import { MongoClient } from 'mongodb';
import { Especialidad, ajustarSecuenciaEspecialidad } from '../src/model/Especialidad.js';
import { Medico, Paciente, ajustarSecuenciaUsuario } from '../src/model/Usuario.js';
import { AgendaMedica, ajustarSecuenciaAgenda } from '../src/model/Agenda.js';
import { HistorialClinico, ajustarSecuenciaHistorial } from '../src/model/Clinico.js';
import { AccionSistema, ajustarSecuenciaAccion } from '../src/model/AccionSistema.js';

const DB_NAME = 'clinica_santa_rita';
const COLLECTION = 'estado';
const DOC_ID = 'estado-clinica';

// ---------- Datos de ejemplo (edítalos cuando tengas los reales) ----------
const ESPECIALIDADES_NUEVAS = [
  ['Medicina General', 'Atención primaria, chequeos generales y derivaciones.'],
  ['Pediatría', 'Salud y desarrollo de niñas, niños y adolescentes.'],
  ['Dermatología', 'Diagnóstico y tratamiento de piel, cabello y uñas.'],
  ['Ginecología', 'Salud reproductiva y ginecológica de la mujer.'],
  ['Cardiología', 'Prevención y tratamiento de enfermedades del corazón.'],
  ['Traumatología', 'Lesiones y afecciones del sistema musculoesquelético.'],
];

const MEDICOS_NUEVOS = [
  { usuario: 'dr.rios', clave: 'medico123', cmp: 'CMP-10234', nombres: 'Andrés', apellidos: 'Ríos Palacios', especialidad: 'Medicina General' },
  { usuario: 'dra.flores', clave: 'medico123', cmp: 'CMP-11987', nombres: 'Mariela', apellidos: 'Flores Quispe', especialidad: 'Pediatría' },
  { usuario: 'dr.salinas', clave: 'medico123', cmp: 'CMP-12455', nombres: 'Jorge', apellidos: 'Salinas Vidal', especialidad: 'Dermatología' },
  { usuario: 'dra.cano', clave: 'medico123', cmp: 'CMP-13720', nombres: 'Patricia', apellidos: 'Cano Ibáñez', especialidad: 'Ginecología' },
  { usuario: 'dr.torres', clave: 'medico123', cmp: 'CMP-55210', nombres: 'Ricardo', apellidos: 'Torres Vega', especialidad: 'Cardiología' },
  { usuario: 'dra.medina', clave: 'medico123', cmp: 'CMP-14980', nombres: 'Lucía', apellidos: 'Medina Soto', especialidad: 'Traumatología' },
];

const PACIENTE_PRUEBA = {
  usuario: 'jgarcia',
  clave: 'paciente123',
  dni: '47102233',
  nombres: 'Julia',
  apellidos: 'García Rojas',
  fechaNacimiento: '1994-03-12',
  telefono: '987654321',
  correo: 'julia.garcia@mail.com',
  direccion: 'Av. Los Ficus 320, Lima',
};
// ---------------------------------------------------------------------

function maxId(arr, campo) {
  return (arr || []).reduce((max, item) => Math.max(max, item?.[campo] || 0), 0);
}

async function main() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ Falta MONGODB_URI. Corre este script con: node --env-file=.env scripts/sembrar-datos-ejemplo.mjs');
    process.exit(1);
  }

  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const coleccion = client.db(DB_NAME).collection(COLLECTION);

  const doc = await coleccion.findOne({ _id: DOC_ID });
  const datos = doc?.datos ?? {
    especialidades: [], medicos: [], pacientes: [], personalAdministrativo: [],
    citas: [], historiales: [], atenciones: [], recetas: [], accionesSistema: [],
  };

  if (!doc) {
    console.warn('⚠️  No había ningún documento previo en MongoDB; se creará uno nuevo.');
  }

  // Adelantamos los contadores de id para no chocar con lo que ya existe.
  ajustarSecuenciaUsuario(Math.max(
    maxId(datos.pacientes, 'idUsuario'),
    maxId(datos.medicos, 'idUsuario'),
    maxId(datos.personalAdministrativo, 'idUsuario')
  ));
  ajustarSecuenciaEspecialidad(maxId(datos.especialidades, 'idEspecialidad'));
  ajustarSecuenciaAgenda(maxId((datos.medicos || []).map((m) => m.agenda), 'idAgenda'));
  ajustarSecuenciaHistorial(maxId(datos.historiales, 'idHistorial'));
  ajustarSecuenciaAccion(maxId(datos.accionesSistema, 'idAccion'));

  // ---------- Especialidades (evita duplicar por nombre) ----------
  const especialidadesExistentes = new Set((datos.especialidades || []).map((e) => e.nombre));
  const especialidadesAgregadas = [];
  for (const [nombre, descripcion] of ESPECIALIDADES_NUEVAS) {
    if (especialidadesExistentes.has(nombre)) continue;
    const especialidad = new Especialidad(nombre, descripcion);
    datos.especialidades.push(especialidad);
    especialidadesAgregadas.push(especialidad);
  }
  console.log(`✅ Especialidades agregadas: ${especialidadesAgregadas.length} (de ${ESPECIALIDADES_NUEVAS.length} solicitadas)`);

  // ---------- Médicos (evita duplicar por "usuario") ----------
  const usuariosExistentes = new Set([
    ...(datos.pacientes || []).map((u) => u.usuario),
    ...(datos.medicos || []).map((u) => u.usuario),
    ...(datos.personalAdministrativo || []).map((u) => u.usuario),
  ]);

  let medicosAgregados = 0;
  for (const datosMedico of MEDICOS_NUEVOS) {
    if (usuariosExistentes.has(datosMedico.usuario)) {
      console.warn(`⏭️  Usuario "${datosMedico.usuario}" ya existe, se salta.`);
      continue;
    }
    const especialidad = datos.especialidades.find((e) => e.nombre === datosMedico.especialidad);
    if (!especialidad) {
      console.warn(`⚠️  Especialidad "${datosMedico.especialidad}" no encontrada, se salta a ${datosMedico.usuario}.`);
      continue;
    }
    const medico = new Medico({ ...datosMedico, idEspecialidad: especialidad.idEspecialidad });
    medico.agenda = new AgendaMedica();
    medico.idAgenda = medico.agenda.idAgenda;
    datos.medicos.push(medico);
    usuariosExistentes.add(medico.usuario);
    medicosAgregados++;
  }
  console.log(`✅ Médicos agregados: ${medicosAgregados} (de ${MEDICOS_NUEVOS.length} solicitados)`);

  // ---------- Paciente de prueba (evita duplicar) ----------
  let pacienteAgregado = false;
  if (!usuariosExistentes.has(PACIENTE_PRUEBA.usuario)) {
    const paciente = new Paciente(PACIENTE_PRUEBA);
    const historial = new HistorialClinico(paciente.idUsuario);
    paciente.idHistorialClinico = historial.idHistorial;
    datos.pacientes.push(paciente);
    datos.historiales.push(historial);
    pacienteAgregado = true;
  } else {
    console.warn(`⏭️  Paciente de prueba "${PACIENTE_PRUEBA.usuario}" ya existe, se salta.`);
  }
  console.log(`✅ Paciente de prueba agregado: ${pacienteAgregado ? 'sí' : 'no (ya existía)'}`);

  // ---------- Bitácora ----------
  datos.accionesSistema = datos.accionesSistema || [];
  datos.accionesSistema.unshift(
    new AccionSistema({
      idUsuario: null,
      usuario: 'sistema',
      rol: 'Sistema',
      descripcion: `Siembra de datos de ejemplo vía script (${especialidadesAgregadas.length} especialidades, ${medicosAgregados} médicos, paciente de prueba: ${pacienteAgregado ? 'sí' : 'no'})`,
    })
  );

  await coleccion.updateOne(
    { _id: DOC_ID },
    { $set: { datos, actualizadoEn: new Date().toISOString() } },
    { upsert: true }
  );

  console.log('\n🎉 Listo. Recarga tu sitio y verifica en MongoDB Atlas → Data Explorer.');
  await client.close();
}

main().catch((err) => {
  console.error('❌ Error al sembrar datos:', err);
  process.exit(1);
});
