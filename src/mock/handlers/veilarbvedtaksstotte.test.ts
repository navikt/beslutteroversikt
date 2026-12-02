import { afterAll, afterEach, assert, beforeAll, describe, expect, it, vi } from 'vitest';
import { getResponse } from 'msw';
import { VEILARBVEDTAKSSTOTTE_API } from '../../rest/api';
import { UtkastStatus } from '../../rest/data/bruker';
import { innloggetVeileder } from '../data/innlogget-veileder';
import { enheter } from '../data/enheter';
import { alleBrukere, veilarbvedtaksstotteHandlers } from './veilarbvedtaksstotte';

const origin = 'http://localhost';
const bruker = alleBrukere[0];
const originalBruker = { ...bruker };
const endpoint = `${origin}${VEILARBVEDTAKSSTOTTE_API}/beslutter/bliBeslutter`;
const enheterEndpoint = `${origin}${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/enheter`;
const opprinneligeEnhetsvalg = enheter.slice(1, 3).map(enhet => enhet.enhetId);

const putEnheter = (body: unknown) =>
	getResponse(
		veilarbvedtaksstotteHandlers,
		new Request(enheterEndpoint, {
			method: 'PUT',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		})
	);

const hentValgteEnheter = async () => {
	const response = await getResponse(veilarbvedtaksstotteHandlers, new Request(enheterEndpoint));
	assert(response, 'Expected the enheter handler to return a response');
	return (await response.json()).valgteEnheter;
};

beforeAll(() => {
	vi.stubGlobal('location', new URL(origin));
});

afterEach(async () => {
	Object.assign(bruker, originalBruker);
	const response = await putEnheter({ enheter: opprinneligeEnhetsvalg });
	expect(response?.status).toBe(200);
});

afterAll(() => {
	vi.unstubAllGlobals();
});

describe('enheter endpoint', () => {
	it('returns disjoint unit lists whose union is the full dataset', async () => {
		const response = await getResponse(
			veilarbvedtaksstotteHandlers,
			new Request(`${origin}${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/enheter`)
		);

		assert(response, 'Expected the enheter handler to return a response');
		expect(response.status).toBe(200);

		const data = await response.json();
		expect(data).toEqual(
			expect.objectContaining({
				alleEnheter: expect.any(Array),
				enheterMedUtkast: expect.any(Array),
				valgteEnheter: expect.any(Array)
			})
		);
		expect(data.enheterMedUtkast.length).toBeGreaterThan(0);
		expect(data.valgteEnheter.length).toBeGreaterThan(0);
		expect(data.valgteEnheter).toEqual(enheter.slice(1, 3));

		const alleEnhetIder = data.alleEnheter.map((enhet: (typeof enheter)[number]) => enhet.enhetId);
		const utkastEnhetIder = data.enheterMedUtkast.map((enhet: (typeof enheter)[number]) => enhet.enhetId);
		const valgteEnhetIder = data.valgteEnheter.map((enhet: (typeof enheter)[number]) => enhet.enhetId);
		const alleListedeEnhetIder = [...alleEnhetIder, ...utkastEnhetIder, ...valgteEnhetIder];

		expect(new Set(alleListedeEnhetIder).size).toBe(alleListedeEnhetIder.length);
		expect(alleListedeEnhetIder.sort((a, b) => a.localeCompare(b))).toEqual(
			enheter.map(enhet => enhet.enhetId).sort((a, b) => a.localeCompare(b))
		);
	});

	it('stores selected units and returns their full objects on the next GET', async () => {
		const valgteEnheter = [enheter[0], enheter[3]];
		const putResponse = await putEnheter({ enheter: valgteEnheter.map(enhet => enhet.enhetId) });

		expect(putResponse?.status).toBe(200);
		expect(await putResponse?.text()).toBe('');
		expect(await hentValgteEnheter()).toEqual(valgteEnheter);
	});

	it('clears selected units when an empty list is sent', async () => {
		const response = await putEnheter({ enheter: [] });

		expect(response?.status).toBe(200);
		expect(await response?.text()).toBe('');
		expect(await hentValgteEnheter()).toEqual([]);
	});

	it.each([{}, { enheter: null }])('defaults to no selected units for %o', async body => {
		const response = await putEnheter(body);

		expect(response?.status).toBe(200);
		expect(await response?.text()).toBe('');
		expect(await hentValgteEnheter()).toEqual([]);
	});

	it('rejects null list elements without changing the saved selection', async () => {
		const eksisterendeValg = [enheter[0].enhetId];
		await putEnheter({ enheter: eksisterendeValg });

		const response = await putEnheter({ enheter: [enheter[1].enhetId, null] });

		expect(response?.status).toBe(400);
		expect(await hentValgteEnheter()).toEqual([enheter[0]]);
	});

	it('rejects non-string list elements without changing the saved selection', async () => {
		const eksisterendeValg = [enheter[0].enhetId];
		await putEnheter({ enheter: eksisterendeValg });

		const response = await putEnheter({ enheter: [enheter[1].enhetId, 42] });

		expect(response?.status).toBe(400);
		expect(await hentValgteEnheter()).toEqual([enheter[0]]);
	});

	it('preserves leading zeroes in selected unit IDs', async () => {
		const enhetMedLedendeNull = enheter.find(enhet => enhet.enhetId.startsWith('0'));
		assert(enhetMedLedendeNull, 'Expected a unit ID with a leading zero');

		const response = await putEnheter({ enheter: [enhetMedLedendeNull.enhetId] });

		expect(response?.status).toBe(200);
		expect(await hentValgteEnheter()).toEqual([enhetMedLedendeNull]);
	});
});

describe('bliBeslutter tests', () => {
	it('assigns the logged-in veileder and exposes the updated status in searches', async () => {
		bruker.beslutterNavn = null;
		bruker.beslutterIdent = null;
		bruker.status = UtkastStatus.TRENGER_BESLUTTER;
		bruker.statusEndret = '2020-01-01T00:00:00.000Z';
		const startedAt = Date.now();

		const response = await getResponse(
			veilarbvedtaksstotteHandlers,
			new Request(`${endpoint}?vedtakId=${bruker.vedtakId}`, { method: 'POST' })
		);

		expect(response?.status).toBe(200);
		expect(await response?.text()).toBe('');
		expect(Date.parse(bruker.statusEndret)).toBeGreaterThanOrEqual(startedAt);

		const searchResponse = await getResponse(
			veilarbvedtaksstotteHandlers,
			new Request(`${origin}${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/sok`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					fra: 0,
					antall: alleBrukere.length,
					filter: { visMineBrukere: true, status: UtkastStatus.KLAR_TIL_BESLUTTER }
				})
			})
		);

		assert(searchResponse, 'Expected the search handler to return a response');
		expect(searchResponse.status).toBe(200);
		expect((await searchResponse.json()).brukere).toContainEqual(
			expect.objectContaining({
				vedtakId: bruker.vedtakId,
				beslutterNavn: innloggetVeileder.navn,
				beslutterIdent: innloggetVeileder.ident,
				status: UtkastStatus.KLAR_TIL_BESLUTTER
			})
		);
	});

	it('rejects a missing vedtakId without changing data', async () => {
		const originalBrukere = structuredClone(alleBrukere);
		const response = await getResponse(veilarbvedtaksstotteHandlers, new Request(endpoint, { method: 'POST' }));

		expect(response?.status).toBe(400);
		expect(alleBrukere).toEqual(originalBrukere);
	});

	it('returns 404 for an unknown vedtakId', async () => {
		const originalBrukere = structuredClone(alleBrukere);
		const unknownId = Math.max(...alleBrukere.map(bruker => bruker.vedtakId)) + 1;
		const response = await getResponse(
			veilarbvedtaksstotteHandlers,
			new Request(`${endpoint}?vedtakId=${unknownId}`, { method: 'POST' })
		);

		expect(response?.status).toBe(404);
		expect(alleBrukere).toEqual(originalBrukere);
	});
});
