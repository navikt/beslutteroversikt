import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';

export interface EnhetsfilterState {
	enheter: Enhet[];
	initialisert: boolean;
}

export type EnhetsfilterAction =
	{ type: 'initialiser'; response: BeslutteroversiktEnhetsvalgResponse | null } | { type: 'endre'; enheter: Enhet[] };

export const initialEnhetsfilterState: EnhetsfilterState = {
	enheter: [],
	initialisert: false
};

export const enhetsfilterReducer = (state: EnhetsfilterState, action: EnhetsfilterAction): EnhetsfilterState => {
	if (action.type === 'endre') {
		return { enheter: action.enheter, initialisert: true };
	}

	if (state.initialisert) {
		return state;
	}

	const alleEnheter = Array.isArray(action.response?.alleEnheter) ? action.response.alleEnheter : [];
	const valgteEnheter = Array.isArray(action.response?.valgteEnheter) ? action.response.valgteEnheter : [];
	const valgteEnhetIder = new Set(valgteEnheter.map(enhet => enhet?.enhetId));

	return {
		enheter: alleEnheter.filter(enhet => valgteEnhetIder.has(enhet.enhetId)),
		initialisert: true
	};
};
