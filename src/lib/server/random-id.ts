import { randomBytes } from 'node:crypto';

/** Un identifiant aléatoire (128 bits, base64url), qui ne laisse rien deviner. */
export function randomId() {
	return randomBytes(16).toString('base64url');
}
