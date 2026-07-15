// netlify/functions/estado.js
//
// Reemplaza a localStorage como capa de persistencia de ClinicaSistema.
// Expone GET /api/estado (leer el snapshot) y PUT /api/estado (guardarlo).
// El snapshot es el mismo objeto JSON que antes viajaba a localStorage:
// { especialidades, medicos, pacientes, personalAdministrativo, citas,
//   historiales, atenciones, recetas, accionesSistema }
//
// Requiere la variable de entorno MONGODB_URI configurada en Netlify
// (Site settings → Environment variables) y, para desarrollo local,
// en un archivo .env (ver .env.example).

import { MongoClient } from 'mongodb';

const DB_NAME = 'clinica_santa_rita';
const COLLECTION = 'estado';
const DOC_ID = 'estado-clinica';

let clientPromise = null;

function getClient() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Falta la variable de entorno MONGODB_URI.');
  }
  if (!clientPromise) {
    const client = new MongoClient(process.env.MONGODB_URI);
    clientPromise = client.connect();
  }
  return clientPromise;
}

async function getColeccion() {
  const client = await getClient();
  return client.db(DB_NAME).collection(COLLECTION);
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export default async (req) => {
  try {
    const coleccion = await getColeccion();

    if (req.method === 'GET') {
      const doc = await coleccion.findOne({ _id: DOC_ID });
      return json(doc?.datos ?? null);
    }

    if (req.method === 'PUT') {
      const datos = await req.json();
      await coleccion.updateOne(
        { _id: DOC_ID },
        { $set: { datos, actualizadoEn: new Date().toISOString() } },
        { upsert: true }
      );
      return json({ ok: true });
    }

    return json({ error: 'Método no permitido' }, 405);
  } catch (error) {
    console.error('Error en /api/estado:', error);
    return json({ error: error.message || 'Error interno' }, 500);
  }
};

// Con Netlify Functions v2, esto expone la función directamente en
// /api/estado sin necesidad de reglas de redirect adicionales.
export const config = {
  path: '/api/estado',
};
