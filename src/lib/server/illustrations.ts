import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

/**
 * Le dossier des Illustrations, sur le disque, hors du dossier public : on n'y lit et
 * n'écrit que par la porte, après le contrôle de Visibilité. Rien n'y est jamais effacé
 * ici : un fichier reste tant qu'une Version le cite.
 */
export interface IllustrationFiles {
	write(file: string, bytes: Uint8Array): void;
	/** Le contenu du fichier ; `null` s'il n'existe pas. */
	read(file: string): Uint8Array<ArrayBuffer> | null;
}

/** Les Illustrations rangées dans ce dossier, créé au besoin. */
export function illustrationFolder(folder: string): IllustrationFiles {
	mkdirSync(folder, { recursive: true });
	// Les noms de fichiers viennent de la porte (aléatoires, base64url) : jamais de `/` ni de `..`.
	const path = (file: string) => join(folder, `${file}.webp`);
	return {
		write(file, bytes) {
			writeFileSync(path(file), bytes, { flag: 'wx' });
		},
		read(file) {
			try {
				return readFileSync(path(file));
			} catch (e) {
				if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null;
				throw e;
			}
		}
	};
}

/** Le plus grand côté d'une Illustration réduite, en pixels. */
export const illustrationMaxSide = 1600;

/** La plus grosse image acceptée à l'envoi, avant réduction. */
export const illustrationMaxUpload = 20 * 1024 * 1024;

/**
 * Réduit une image envoyée pour qu'elle se charge vite, même sur téléphone : redressée
 * selon son orientation, au plus `illustrationMaxSide` pixels de côté, en WebP, sans ses
 * métadonnées (lieu de prise de vue…). `null` si ce n'est pas une image lisible.
 */
export async function reduceIllustration(upload: Uint8Array): Promise<Buffer | null> {
	if (upload.byteLength === 0 || upload.byteLength > illustrationMaxUpload) return null;
	try {
		return await sharp(upload)
			.rotate()
			.resize({ width: illustrationMaxSide, height: illustrationMaxSide, fit: 'inside', withoutEnlargement: true })
			.webp({ quality: 80 })
			.toBuffer();
	} catch {
		return null;
	}
}
