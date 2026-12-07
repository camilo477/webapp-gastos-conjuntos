import { readFileSync } from 'node:fs';
import { pilotOptions } from '../src/repositories/firebase/pilot.ts';

// The Firebase CLI supplies GCLOUD_PROJECT to deploy hooks. Keep deploy targets
// separate from the demo default and validate before either resource is sent.
export function releaseOptions(required: boolean) {
  const { PILOT_PROJECT_ID: id, GCLOUD_PROJECT: target } = process.env;
  if (!required && !id) return null;
  if (!id || (required && id !== target)) throw new Error('Comprueba PILOT_PROJECT_ID y el proyecto explícito de Firebase CLI.');
  const config = JSON.parse(readFileSync('.private-release/firebase-web.json', 'utf8'));
  const options = pilotOptions(config, `https://${id}.web.app`);
  if (!options) throw new Error('La configuración web oficial no coincide con el proyecto del piloto.');
  return options;
}

if (process.argv.includes('--deploy-check')) releaseOptions(true);

if (process.argv.includes('--local-only')) throw new Error('firebase.json está reservado para emuladores. Usa firebase.pilot.json con el proyecto aprobado.');
