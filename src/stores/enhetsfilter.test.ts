import { describe, expect, it } from 'vitest';
import type { BeslutteroversiktEnhetsvalgResponse, Enhet } from '../rest/data/innlogget-veileder';
import {
	enhetsfilterReducer,
	hentTilgjengeligeEnheter,
	harUlagredeEnhetsvalg,
	initialEnhetsfilterState,
	kanNullstilleEnhetsvalg
} from './enhetsfilter';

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
		expect(state.lagredeEnhetIder).toEqual([enhetB.enhetId]);
	});

	it('beholder forhåndsvalgte enheter som ikke finnes i alleEnheter', () => {
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA], [enhetA, enhetB])
		});

		expect(state.enheter).toEqual([enhetA, enhetB]);
		expect(state.lagredeEnhetIder).toEqual([enhetA.enhetId, enhetB.enhetId]);
	});

	it('samler separate lister i valgte, utkast- og alle-rekkefølge og bruker metadata fra siste forekomst', () => {
		const valgt: Enhet = { enhetId: 'ORG-20001', enhetNavn: 'Valgt navn' };
		const kunUtkast: Enhet = { enhetId: 'ORG-20002', enhetNavn: 'Utkast' };
		const overlappendeUtkast: Enhet = { enhetId: 'ORG-20003', enhetNavn: 'Utkast metadata' };
		const overlappendeAlle: Enhet = { enhetId: 'ORG-20003', enhetNavn: 'Alle metadata' };
		const kunAlle: Enhet = { enhetId: 'ORG-20004', enhetNavn: 'Alle' };
		const respons = {
			valgteEnheter: [valgt, overlappendeUtkast],
			enheterMedUtkast: [kunUtkast, overlappendeUtkast],
			alleEnheter: [kunAlle, overlappendeAlle]
		} as BeslutteroversiktEnhetsvalgResponse;

		expect(hentTilgjengeligeEnheter(respons)).toEqual([valgt, overlappendeAlle, kunUtkast, kunAlle]);
		expect(hentTilgjengeligeEnheter(respons).map(enhet => enhet.enhetId)).toEqual([
			'ORG-20001',
			'ORG-20003',
			'ORG-20002',
			'ORG-20004'
		]);
	});

	it('samler tre ikke-tomme, adskilte lister og forhåndsvelger begge valgte enhetene', () => {
		const valgtA: Enhet = { enhetId: 'ORG-35001', enhetNavn: 'Valgt A' };
		const valgtB: Enhet = { enhetId: 'ORG-35002', enhetNavn: 'Valgt B' };
		const utkast: Enhet = { enhetId: 'ORG-35003', enhetNavn: 'Kun utkast' };
		const kunAlle: Enhet = { enhetId: 'ORG-35004', enhetNavn: 'Kun alle' };
		const respons: BeslutteroversiktEnhetsvalgResponse = {
			valgteEnheter: [valgtA, valgtB],
			enheterMedUtkast: [utkast],
			alleEnheter: [kunAlle]
		};

		expect(hentTilgjengeligeEnheter(respons)).toEqual([valgtA, valgtB, utkast, kunAlle]);

		const state = enhetsfilterReducer(initialEnhetsfilterState, { type: 'initialiser', response: respons });

		expect(state.enheter).toEqual([valgtA, valgtB]);
		expect(state.lagredeEnhetIder).toEqual([valgtA.enhetId, valgtB.enhetId]);
	});

	it('forhåndsvelger gyldige enheter som bare finnes i valgteEnheter og enheterMedUtkast', () => {
		const kunValgt: Enhet = { enhetId: 'ORG-30001', enhetNavn: 'Bare valgt' };
		const kunUtkast: Enhet = { enhetId: 'ORG-30002', enhetNavn: 'Bare utkast' };
		const state = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: {
				valgteEnheter: [kunValgt],
				enheterMedUtkast: [kunUtkast],
				alleEnheter: []
			}
		});

		expect(state.enheter).toEqual([kunValgt]);
		expect(state.lagredeEnhetIder).toEqual([kunValgt.enhetId]);
		expect(
			hentTilgjengeligeEnheter({ valgteEnheter: [kunValgt], enheterMedUtkast: [kunUtkast], alleEnheter: [] })
		).toEqual([kunValgt, kunUtkast]);
	});

	it('håndterer tomme og manglende lister uten å krasje', () => {
		expect(hentTilgjengeligeEnheter(null)).toEqual([]);
		expect(hentTilgjengeligeEnheter(undefined)).toEqual([]);
		expect(hentTilgjengeligeEnheter({} as BeslutteroversiktEnhetsvalgResponse)).toEqual([]);
		expect(
			hentTilgjengeligeEnheter({
				valgteEnheter: [null, { enhetId: 'ORG-40001' }, enhetA],
				enheterMedUtkast: null,
				alleEnheter: 'invalid'
			} as unknown as BeslutteroversiktEnhetsvalgResponse)
		).toEqual([enhetA]);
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
		const lastet = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});
		const lokaltNullstilt = enhetsfilterReducer(lastet, { type: 'nullstilt' });
		const nullstiltEtterNyGet = enhetsfilterReducer(lokaltNullstilt, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetB])
		});

		expect(beholdt.enheter).toEqual([enhetB]);
		expect(beholdt.enheter[0]).toBe(enhetB);
		expect(beholdt.initialisert).toBe(true);
		expect(fortsattTomt.enheter).toEqual([]);
		expect(fortsattTomt.initialisert).toBe(true);
		expect(nullstiltEtterNyGet.enheter).toEqual([]);
		expect(nullstiltEtterNyGet.lagredeEnhetIder).toEqual([enhetA.enhetId]);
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

	it('lar tilstanden være uendret når responsen mangler', () => {
		expect(enhetsfilterReducer(initialEnhetsfilterState, { type: 'initialiser', response: null })).toBe(
			initialEnhetsfilterState
		);
	});

	it('starter med lagret baseline og rapporterer ulagrede valg', () => {
		const lagret = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});
		const endret = enhetsfilterReducer(lagret, { type: 'endre', enheter: [enhetB] });

		expect(harUlagredeEnhetsvalg(lagret)).toBe(false);
		expect(kanNullstilleEnhetsvalg(lagret)).toBe(true);
		expect(harUlagredeEnhetsvalg(endret)).toBe(true);
	});

	it('sammenligner enhetsvalg uten hensyn til rekkefølge eller duplikater', () => {
		const lagret = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA, enhetB])
		});
		const annenRekkefølge = enhetsfilterReducer(lagret, {
			type: 'endre',
			enheter: [enhetB, enhetA, enhetA]
		});

		expect(harUlagredeEnhetsvalg(annenRekkefølge)).toBe(false);
	});

	it('lar aktive valg nullstilles mens lagret baseline mangler', () => {
		const endret = enhetsfilterReducer(initialEnhetsfilterState, { type: 'endre', enheter: [enhetA] });

		expect(harUlagredeEnhetsvalg(endret)).toBe(false);
		expect(kanNullstilleEnhetsvalg(endret)).toBe(true);

		const nullstilt = enhetsfilterReducer(endret, { type: 'nullstilt' });
		expect(nullstilt.lagredeEnhetIder).toBeNull();
		expect(nullstilt.enheter).toEqual([]);
		expect(kanNullstilleEnhetsvalg(nullstilt)).toBe(false);
	});

	it('lagrer en kopi av baseline uten å endre aktive valg', () => {
		const aktive = enhetsfilterReducer(initialEnhetsfilterState, { type: 'endre', enheter: [enhetA] });
		const snapshot = [enhetB.enhetId];
		const lagret = enhetsfilterReducer(aktive, { type: 'lagret', enhetIder: snapshot });
		snapshot.push(enhetA.enhetId);

		expect(lagret.enheter).toEqual([enhetA]);
		expect(lagret.lagredeEnhetIder).toEqual([enhetB.enhetId]);
		expect(harUlagredeEnhetsvalg(lagret)).toBe(true);
	});

	it('nullstiller bare aktive valg og beholder lagret baseline', () => {
		const lagret = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA], [enhetA])
		});
		const nullstilt = enhetsfilterReducer(lagret, { type: 'nullstilt' });

		expect(nullstilt.enheter).toEqual([]);
		expect(nullstilt.lagredeEnhetIder).toEqual([enhetA.enhetId]);
		expect(nullstilt.initialisert).toBe(true);
		expect(harUlagredeEnhetsvalg(nullstilt)).toBe(true);
		expect(kanNullstilleEnhetsvalg(nullstilt)).toBe(false);
	});

	it('beholder endringer før første GET og setter første lagrede baseline', () => {
		const endret = enhetsfilterReducer(initialEnhetsfilterState, { type: 'endre', enheter: [enhetB] });
		const initialisert = enhetsfilterReducer(endret, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});

		expect(initialisert.enheter).toEqual([enhetB]);
		expect(initialisert.lagredeEnhetIder).toEqual([enhetA.enhetId]);
		expect(harUlagredeEnhetsvalg(initialisert)).toBe(true);
	});

	it('overskriver ikke valg ved ny initialisering etter lagring', () => {
		const initial = enhetsfilterReducer(initialEnhetsfilterState, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});
		const endret = enhetsfilterReducer(initial, { type: 'endre', enheter: [enhetB] });
		const lagret = enhetsfilterReducer(endret, { type: 'lagret', enhetIder: [enhetB.enhetId] });
		const senereInitialisering = enhetsfilterReducer(lagret, {
			type: 'initialiser',
			response: response([enhetA, enhetB], [enhetA])
		});

		expect(senereInitialisering).toEqual(lagret);
		expect(harUlagredeEnhetsvalg(senereInitialisering)).toBe(false);
	});
});
