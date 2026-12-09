import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';

export interface EnhetsfilterState {
	enheter: Enhet[];
	/** `null` til enhetsvalget er henta frå backend */
	lagredeEnhetIder: string[] | null;
}

export type EnhetsfilterAction =
	| { type: 'initialiser'; response: BeslutteroversiktEnhetsvalgResponse }
	| { type: 'endre'; enheter: Enhet[] }
	| { type: 'lagret'; enhetIder: string[] }
	| { type: 'nullstilt' };

export const initialEnhetsfilterState: EnhetsfilterState = {
	enheter: [],
	lagredeEnhetIder: null
};

export const tilEnhetIder = (enheter: Enhet[]): string[] => enheter.map(enhet => enhet.enhetId);

export const harSammeEnhetIder = (a: string[], b: string[]): boolean => {
	const aSet = new Set(a);
	const bSet = new Set(b);
	return aSet.size === bSet.size && [...aSet].every(enhetId => bSet.has(enhetId));
};

export const hentTilgjengeligeEnheter = (response: BeslutteroversiktEnhetsvalgResponse | null): Enhet[] => {
	if (response === null) return [];

	const unikeEnheter = new Map<string, Enhet>();
	for (const enhet of [...response.valgteEnheter, ...response.enheterMedUtkast, ...response.alleEnheter]) {
		unikeEnheter.set(enhet.enhetId, enhet);
	}
	return [...unikeEnheter.values()];
};

export const enhetsfilterReducer = (state: EnhetsfilterState, action: EnhetsfilterAction): EnhetsfilterState => {
	switch (action.type) {
		case 'initialiser':
			if (erInitialisert(state)) return state;
			return {
				enheter: action.response.valgteEnheter,
				lagredeEnhetIder: tilEnhetIder(action.response.valgteEnheter)
			};
		case 'endre':
			return { ...state, enheter: action.enheter };
		case 'lagret':
			return { ...state, lagredeEnhetIder: [...action.enhetIder] };
		case 'nullstilt':
			return { ...state, enheter: [] };
	}
};

export const erInitialisert = (state: EnhetsfilterState): boolean => state.lagredeEnhetIder !== null;

export const harUlagredeEnhetsvalg = (state: EnhetsfilterState): boolean =>
	state.lagredeEnhetIder !== null && !harSammeEnhetIder(tilEnhetIder(state.enheter), state.lagredeEnhetIder);

export const kanNullstilleEnhetsvalg = (state: EnhetsfilterState): boolean => state.enheter.length > 0;
