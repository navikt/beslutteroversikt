import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';

export interface EnhetsfilterState {
	enheter: Enhet[];
	initialisert: boolean;
	lagredeEnhetIder: string[] | null;
}

export type EnhetsfilterAction =
	| { type: 'initialiser'; response: BeslutteroversiktEnhetsvalgResponse | null }
	| { type: 'endre'; enheter: Enhet[] }
	| { type: 'lagret'; enhetIder: string[] }
	| { type: 'nullstilt' };

export const initialEnhetsfilterState: EnhetsfilterState = {
	enheter: [],
	initialisert: false,
	lagredeEnhetIder: null
};

const erEnhet = (enhet: unknown): enhet is Enhet => {
	if (typeof enhet !== 'object' || enhet === null) {
		return false;
	}

	const muligEnhet = enhet as Partial<Enhet>;
	return typeof muligEnhet.enhetId === 'string' && typeof muligEnhet.enhetNavn === 'string';
};

export const hentTilgjengeligeEnheter = (response: BeslutteroversiktEnhetsvalgResponse | null | undefined): Enhet[] => {
	if (response === null || response === undefined || typeof response !== 'object') return [];

	const enheter = [response.valgteEnheter, response.enheterMedUtkast, response.alleEnheter].flatMap(liste =>
		Array.isArray(liste) ? liste.filter(erEnhet) : []
	);
	const unikeEnheter = new Map<string, Enhet>();
	for (const enhet of enheter) {
		unikeEnheter.set(enhet.enhetId, enhet);
	}
	return [...unikeEnheter.values()];
};

export const enhetsfilterReducer = (state: EnhetsfilterState, action: EnhetsfilterAction): EnhetsfilterState => {
	if (action.type === 'endre') {
		return { ...state, enheter: action.enheter, initialisert: true };
	}

	if (action.type === 'lagret') {
		return { ...state, lagredeEnhetIder: [...action.enhetIder] };
	}

	if (action.type === 'nullstilt') {
		return { ...state, enheter: [], initialisert: true };
	}

	if (action.response === null || state.lagredeEnhetIder !== null) {
		return state;
	}

	const valgteEnheter = Array.isArray(action.response.valgteEnheter) ? action.response.valgteEnheter : [];
	const tilgjengeligeEnheter = hentTilgjengeligeEnheter(action.response);
	const tilgjengeligeEnhetIder = new Set(tilgjengeligeEnheter.map(enhet => enhet.enhetId));
	const valgteEnhetIder = [
		...new Set(
			valgteEnheter
				.filter(erEnhet)
				.map(enhet => enhet.enhetId)
				.filter(enhetId => tilgjengeligeEnhetIder.has(enhetId))
		)
	];
	const valgteEnhetIdSet = new Set(valgteEnhetIder);

	return {
		enheter: state.initialisert
			? state.enheter
			: tilgjengeligeEnheter.filter(enhet => valgteEnhetIdSet.has(enhet.enhetId)),
		initialisert: true,
		lagredeEnhetIder: valgteEnhetIder
	};
};

const enhetsIder = (enheter: Enhet[]): Set<string> => new Set(enheter.map(enhet => enhet.enhetId));

const erSammeEnhetsvalg = (enheter: Enhet[], lagredeEnhetIder: string[]): boolean => {
	const aktiveEnhetIder = enhetsIder(enheter);
	const lagredeEnhetIdSet = new Set(lagredeEnhetIder);

	return (
		aktiveEnhetIder.size === lagredeEnhetIdSet.size &&
		[...aktiveEnhetIder].every(enhetId => lagredeEnhetIdSet.has(enhetId))
	);
};

export const harUlagredeEnhetsvalg = (state: EnhetsfilterState): boolean =>
	state.lagredeEnhetIder !== null && !erSammeEnhetsvalg(state.enheter, state.lagredeEnhetIder);

export const kanNullstilleEnhetsvalg = (state: EnhetsfilterState): boolean => state.enheter.length > 0;
