// Mantiene activo el proyecto de Supabase sin dejar datos basura:
// inserta un item temporal en `employe`, espera 1 minuto y borra ese mismo item por id.
// Lo ejecuta .github/workflows/keepalive.yml cada 6 dias, con la web cerrada.

const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || ''

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Faltan SUPABASE_URL o SUPABASE_ANON_KEY en el entorno')
  process.exit(1)
}

// Mismos campos que envia src/Form.jsx (alli ayudaSolicitada se guarda como `ayuda`)
const ITEM = {
  nombre: 'x',
  apellidos: 'x',
  telefono: '666666666',
  base: 'San Epi',
  turno: 'x',
  delegado: 'x',
  ayuda: 'ljhjsfhjkhfjkhfjkhjfkshkjfh',
  solucionado: false
}

const headers = {
  apikey: SUPABASE_KEY,
  Authorization: `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json'
}

async function deleteById(id) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/employe?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers
  })

  if (!res.ok) {
    throw new Error(`Error al borrar el item ${id} (${res.status}): ${await res.text()}`)
  }
}

async function main() {
  // 1) Crear el item en la misma tabla que usa el formulario y recuperar su id
  const insertRes = await fetch(`${SUPABASE_URL}/rest/v1/employe?select=id`, {
    method: 'POST',
    headers: { ...headers, Prefer: 'return=representation' },
    body: JSON.stringify(ITEM)
  })

  if (!insertRes.ok) {
    throw new Error(`Error al insertar el item (${insertRes.status}): ${await insertRes.text()}`)
  }

  const [created] = await insertRes.json()
  if (!created?.id) {
    throw new Error('Supabase no devolvio el id del item creado')
  }
  console.log(`Item temporal creado: id=${created.id}`)

  try {
    // 2) Esperar 1 minuto
    console.log('Esperando 60 segundos...')
    await new Promise((resolve) => setTimeout(resolve, 60_000))

    // 3) Borrar exactamente el item que acabamos de crear
    await deleteById(created.id)
    console.log(`Item temporal borrado: id=${created.id}`)
  } catch (err) {
    // Limpieza de seguridad si falla la espera o el borrado
    console.error('Fallo despues de la insercion:', err)
    await deleteById(created.id).catch(() => {})
    throw err
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
