// La Datation d'une Fiche (spec Frise) : sa forme, son affichage et le rang de ses bornes.
// Pur : le serveur, le navigateur (aperçu du formulaire) et la Frise s'en servent.

/** Une borne d'une Datation : une année, un mois (1 à 12) et un jour facultatifs, et « vers ». */
export interface DatingBound {
	/** Un entier, négatif ou nul possible. */
	year: number;
	month: number | null;
	/** Jamais sans mois. */
	day: number | null;
	/** « vers » : la borne est approximative ; ça ne change pas son rang. */
	approximate: boolean;
}

/** La place d'une Fiche sur la Frise : un instant, une période, ou une période en cours. */
export type Dating =
	| { form: 'instant'; start: DatingBound }
	| { form: 'period'; start: DatingBound; end: DatingBound }
	| { form: 'ongoing'; start: DatingBound };

export const datingForms = ['instant', 'period', 'ongoing'] as const satisfies Dating['form'][];

export const monthNames = [
	'janvier',
	'février',
	'mars',
	'avril',
	'mai',
	'juin',
	'juillet',
	'août',
	'septembre',
	'octobre',
	'novembre',
	'décembre'
] as const;

/**
 * Les libellés d'ère du Monde, réglés par le MJ : `positive` pour les années ≥ 0 (« ap. C. »),
 * `negative` pour les années < 0 (« av. C. ») ; `null` : ce côté s'affiche sans libellé.
 */
export interface EraLabels {
	positive: string | null;
	negative: string | null;
}

export const noEraLabels: EraLabels = { positive: null, negative: null };

/** Une année : « 312 ap. C. », « 120 av. C. » avec des libellés d'ère ; « 312 », « -120 » sans. */
function formatYear(year: number, eras: EraLabels): string {
	const label = year < 0 ? eras.negative : eras.positive;
	return label ? `${Math.abs(year)} ${label}` : String(year);
}

/** Une borne sans son « vers » : « 1er janvier 612 », « 3 mai 312 », « mai 312 », « 312 », « -120 ». */
function formatExact({ year, month, day }: DatingBound, eras: EraLabels): string {
	const shownDay = day === 1 ? '1er' : day;
	return [shownDay, month && monthNames[month - 1], formatYear(year, eras)].filter((part) => part !== null).join(' ');
}

/** Une borne telle qu'on la lit : « 3 mai 312 », « vers 250 », « vers 120 av. C. ». */
export function formatBound(bound: DatingBound, eras: EraLabels = noEraLabels): string {
	return `${bound.approximate ? 'vers ' : ''}${formatExact(bound, eras)}`;
}

/**
 * Une Datation telle qu'on la lit : « 3 mai 312 », « vers 250 – 312 », « depuis 312 ».
 * Une période en cours approximative se lit « depuis environ 312 ».
 */
export function formatDating(dating: Dating, eras: EraLabels = noEraLabels): string {
	switch (dating.form) {
		case 'instant':
			return formatBound(dating.start, eras);
		case 'period':
			return `${formatBound(dating.start, eras)} – ${formatBound(dating.end, eras)}`;
		case 'ongoing':
			return `depuis ${dating.start.approximate ? 'environ ' : ''}${formatExact(dating.start, eras)}`;
	}
}

/**
 * Le rang de deux bornes (spec « Ordre ») : négatif si `a` vient avant `b`, nul s'ils sont
 * au même rang. Par année ; dans l'année, l'année seule en tête ; puis par mois, le mois
 * seul en tête de son mois ; puis par jour. Le « vers » ne compte pas.
 */
export function compareBounds(a: DatingBound, b: DatingBound): number {
	return a.year - b.year || (a.month ?? 0) - (b.month ?? 0) || (a.day ?? 0) - (b.day ?? 0);
}

/** Ce que le formulaire refuse d'une Datation. */
export type DatingProblem =
	| 'invalid-dating'
	| 'dating-year-invalid'
	| 'dating-month-invalid'
	| 'dating-day-without-month'
	| 'dating-day-invalid'
	| 'dating-end-before-start';

/** Les jours de chaque mois, sans années bissextiles : le 29 février est toujours permis. */
const daysInMonth = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

function boundProblem({ year, month, day }: DatingBound): DatingProblem | null {
	if (!Number.isInteger(year)) return 'dating-year-invalid';
	if (month !== null && !(Number.isInteger(month) && month >= 1 && month <= 12)) return 'dating-month-invalid';
	if (day === null) return null;
	if (month === null) return 'dating-day-without-month';
	if (!(Number.isInteger(day) && day >= 1 && day <= daysInMonth[month - 1])) return 'dating-day-invalid';
	return null;
}

/** Le premier refus d'une Datation, ou `null` si elle est bien formée. */
export function datingProblem(dating: Dating): DatingProblem | null {
	if (!datingForms.includes(dating.form)) return 'invalid-dating';
	const start = boundProblem(dating.start);
	if (start || dating.form !== 'period') return start;
	return boundProblem(dating.end) ?? (compareBounds(dating.end, dating.start) < 0 ? 'dating-end-before-start' : null);
}

/** Les champs d'une borne dans le formulaire, tels que tapés. */
export interface BoundFields {
	year: string;
	month: string;
	day: string;
	approximate: boolean;
}

/** Les champs de la Datation dans le formulaire ; `form` vide : aucune Datation. */
export interface DatingFields {
	form: string;
	start: BoundFields;
	end: BoundFields;
}

/** Les champs vides d'une borne. */
export const noBoundFields: BoundFields = { year: '', month: '', day: '', approximate: false };

/** Les champs du formulaire pour une borne. */
export function boundFields({ year, month, day, approximate }: DatingBound): BoundFields {
	return {
		year: String(year),
		month: month === null ? '' : String(month),
		day: day === null ? '' : String(day),
		approximate
	};
}

/** Les champs du formulaire pour une Datation, ou pour aucune. */
export function datingFields(dating: Dating | null): DatingFields {
	if (!dating) return { form: '', start: noBoundFields, end: noBoundFields };
	return {
		form: dating.form,
		start: boundFields(dating.start),
		end: dating.form === 'period' ? boundFields(dating.end) : noBoundFields
	};
}

/**
 * Un nombre entier tel que tapé (dans un formulaire ou une adresse) : chiffres, signe moins
 * permis, espaces autour ignorés ; `null` pour tout le reste (vide, « 3.5 », « 1e3 »).
 */
export function typedInteger(typed: string): number | null {
	const trimmed = typed.trim();
	return /^-?\d+$/.test(trimmed) ? Number(trimmed) : null;
}

/** Un mois ou un jour facultatif : `null` s'il est vide, `NaN` s'il n'est pas un entier. */
function typedOptional(typed: string): number | null {
	return typed.trim() === '' ? null : (typedInteger(typed) ?? NaN);
}

/**
 * La borne que disent ses champs, sans la vérifier : une année absente ou non entière y
 * devient `NaN`, que `datingProblem` refuse.
 */
export function boundFromFields(fields: BoundFields): DatingBound {
	return {
		year: typedInteger(fields.year) ?? NaN,
		month: typedOptional(fields.month),
		day: typedOptional(fields.day),
		approximate: fields.approximate
	};
}

/**
 * La Datation que disent les champs, sans la vérifier (`datingProblem` s'en charge) ;
 * `null` si aucune forme n'est choisie. La fin ne compte que pour une période.
 */
export function datingFromFields(fields: DatingFields): Dating | null {
	if (!fields.form) return null;
	const start = boundFromFields(fields.start);
	if (fields.form === 'period') return { form: 'period', start, end: boundFromFields(fields.end) };
	return { form: fields.form as 'instant' | 'ongoing', start };
}
