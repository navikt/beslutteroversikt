import { describe, expect, it } from 'vitest';
import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';
import {
	enhetsfilterReducer,
	erInitialisert,
	hentTilgjengeligeEnheter,
	harUlagredeEnhetsvalg,
	initialEnhetsfilterState,
	kanNullstilleEnhetsvalg
} from './enhetsfilter';

const enhetA: Enhet = { enhetId: '0101', enhetNavn: 'Nav Halden' };
const enhetB: Enhet = { enhetId: '0219', enhetNavn: 'Nav Asker' };

const lagRespons = (alleEnheter: Enhet[], valgteEnheter: Enhet[]): BeslutteroversiktEnhetsvalgResponse => ({
	alleEnheter,
	enheterMedUtkast: [],
	valgteEnheter
});

describe('enhetsfilter', () => {
	it('initialiserer valgte enheter og baseline fra respons', () => {
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: lagRespons([enhetB], [enhetA])
		});

		expect(state.enheter).toEqual([enhetA]);
		expect(state.lagredeEnhetIder).toEqual([enhetA.enhetId]);
		expect(erInitialisert(state)).toBe(true);
		expect(harUlagredeEnhetsvalg(state)).toBe(false);
	});

	it('sporer ulagrede endringer og lokal nullstilling mot baseline', () => {
		const initial = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: lagRespons([enhetB], [enhetA])
		});
		const endret = enhetsfilterReducer(initial, { type: 'endre', enheter: [enhetB] });
		const nullstilt = enhetsfilterReducer(endret, { type: 'nullstilt' });

		expect(harUlagredeEnhetsvalg(endret)).toBe(true);
		expect(nullstilt.enheter).toEqual([]);
		expect(kanNullstilleEnhetsvalg(nullstilt)).toBe(false);
		expect(harUlagredeEnhetsvalg(nullstilt)).toBe(true);
	});

	it('samler unike enheter fra alle listene', () => {
		expect(hentTilgjengeligeEnheter(null)).toEqual([]);
		expect(
			hentTilgjengeligeEnheter({
				valgteEnheter: [enhetA],
				enheterMedUtkast: [enhetA, enhetB],
				alleEnheter: []
			})
		).toEqual([enhetA, enhetB]);
	});
});
