import { describe, expect, it } from 'vitest';
import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';
import { enhetsfilterReducer, initialEnhetsfilterState } from './enhetsfilter';

const enhetA: Enhet = { enhetId: 'ORG-10001', enhetNavn: 'Fiktiv enhet A' };
const enhetB: Enhet = { enhetId: 'ORG-10002', enhetNavn: 'Fiktiv enhet B' };

const response = (alleEnheter: Enhet[], valgteEnheter: Enhet[]): BeslutteroversiktEnhetsvalgResponse => ({
	alleEnheter,
	enheterMedUtkast: [],
	valgteEnheter
});

describe('enhetsfilterReducer', () => {
	it('bruker objektet fra alleEnheter for en forhåndsvalgt ID', () => {
		const forhåndsvalgtMedSammeId: Enhet = { enhetId: enhetB.enhetId, enhetNavn: 'Annet navn' };
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [forhåndsvalgtMedSammeId])
		});

		expect(state.enheter).toEqual([enhetB]);
		expect(state.enheter[0]).toBe(enhetB);
		expect(state.initialisert).toBe(true);
	});

	it('fjerner forhåndsvalgte ID-er som ikke finnes i alleEnheter', () => {
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA], [enhetA, enhetB])
		});

		expect(state.enheter).toEqual([enhetA]);
	});

	it('markerer initialisering selv med tomt forhåndsvalg', () => {
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA], [])
		});
		const senereInitialisering = enhetsfilterReducer(state, {
			type: 'initialiser',
			response: response([enhetA], [enhetA])
		});

		expect(state.enheter).toEqual([]);
		expect(state.initialisert).toBe(true);
		expect(senereInitialisering.enheter).toEqual([]);
	});

	it('bevarer forhåndsvalget ved en andre initialisering', () => {
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});
		const senereInitialisering = enhetsfilterReducer(state, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetB])
		});

		expect(senereInitialisering.enheter).toEqual([enhetA]);
	});

	it('bevarer brukerens endring og tømming når senere initialisering kommer', () => {
		const valgt = enhetsfilterReducer(initialEnhetsfilterState, { type: 'endre', enheter: [enhetB] });
		const beholdt = enhetsfilterReducer(valgt, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});
		const tømt = enhetsfilterReducer(initialEnhetsfilterState, { type: 'endre', enheter: [] });
		const fortsattTomt = enhetsfilterReducer(tømt, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});

		expect(beholdt.enheter).toEqual([enhetB]);
		expect(beholdt.enheter[0]).toBe(enhetB);
		expect(beholdt.initialisert).toBe(true);
		expect(fortsattTomt.enheter).toEqual([]);
		expect(fortsattTomt.initialisert).toBe(true);
	});

	it('håndterer manglende felt og gammelt arrayformat uten å bruke dem som forhåndsvalg', () => {
		const manglendeFelt = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: {} as BeslutteroversiktEnhetsvalgResponse
		});
		const gammeltFormat = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: [enhetA] as unknown as BeslutteroversiktEnhetsvalgResponse
		});

		expect(manglendeFelt.enheter).toEqual([]);
		expect(manglendeFelt.initialisert).toBe(true);
		expect(gammeltFormat.enheter).toEqual([]);
		expect(gammeltFormat.initialisert).toBe(true);
	});
});
