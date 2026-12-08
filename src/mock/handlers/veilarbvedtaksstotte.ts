import { BeslutteroversiktSok, VEILARBVEDTAKSSTOTTE_API } from '../../rest/api';
import { http, HttpResponse, RequestHandler } from 'msw';
import { Bruker, UtkastStatus } from '../../rest/data/bruker';
import { innloggetVeileder } from '../data/innlogget-veileder';
import { lagBrukere } from '../data/brukere';
import { enheter } from '../data/enheter';

let valgteEnheterIds = enheter.slice(1, 3).map(enhet => enhet.enhetId);

export const veilarbvedtaksstotteHandlers: RequestHandler[] = [
	http.post(`${VEILARBVEDTAKSSTOTTE_API}/v1/tilgang/enkelttilgang`, async ({ request }) => {
		const body: unknown = await request.json();
		if (
			!body ||
			typeof body !== 'object' ||
			!('brukerId' in body) ||
			typeof body.brukerId !== 'string' ||
			!body.brukerId
		) {
			return HttpResponse.json({ message: 'Invalid brukerId' }, { status: 400 });
		}

		return new HttpResponse(null, { status: 200 });
	}),
	http.get(`${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/enheter`, () => {
		const valgteEnheter = valgteEnheterIds
			.map(enhetId => enheter.find(enhet => enhet.enhetId === enhetId))
			.filter(enhet => enhet !== undefined);
		const valgteEnhetIder = new Set(valgteEnheter.map(enhet => enhet.enhetId));
		const enheterMedUtkast = enheter.slice(0, 3).filter(enhet => !valgteEnhetIder.has(enhet.enhetId));
		const enhetIderMedUtkast = new Set(enheterMedUtkast.map(enhet => enhet.enhetId));
		const alleEnheter = enheter.filter(
			enhet => !valgteEnhetIder.has(enhet.enhetId) && !enhetIderMedUtkast.has(enhet.enhetId)
		);

		return HttpResponse.json({ alleEnheter, enheterMedUtkast, valgteEnheter });
	}),
	http.put(`${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/enheter`, async ({ request }) => {
		let body: unknown;
		try {
			body = await request.json();
		} catch {
			return HttpResponse.json({ message: 'Invalid request body' }, { status: 400 });
		}

		if (body === null || typeof body !== 'object' || Array.isArray(body)) {
			return HttpResponse.json({ message: 'Invalid request body' }, { status: 400 });
		}

		const requestedEnheter = (body as { enheter?: unknown }).enheter;
		if (
			!Array.isArray(requestedEnheter) ||
			!requestedEnheter.every(
				enhetId => typeof enhetId === 'string' && enheter.some(enhet => enhet.enhetId === enhetId)
			)
		) {
			return HttpResponse.json({ message: 'Invalid enheter' }, { status: 400 });
		}

		valgteEnheterIds = requestedEnheter;
		return new HttpResponse(null, { status: 200 });
	}),
	http.post(`${VEILARBVEDTAKSSTOTTE_API}/beslutter/bliBeslutter`, ({ request }) => {
		const vedtakId = Number(new URL(request.url).searchParams.get('vedtakId'));

		if (!Number.isSafeInteger(vedtakId) || vedtakId <= 0) {
			return HttpResponse.json({ message: 'Invalid vedtakId' }, { status: 400 });
		}

		const bruker = alleBrukere.find(bruker => bruker.vedtakId === vedtakId);

		if (!bruker) {
			return HttpResponse.json({ message: 'Vedtak not found' }, { status: 404 });
		}

		bruker.beslutterNavn = innloggetVeileder.navn;
		bruker.beslutterIdent = innloggetVeileder.ident;
		bruker.status = UtkastStatus.KLAR_TIL_BESLUTTER;
		bruker.statusEndret = new Date().toISOString();

		return new HttpResponse(null, { status: 200 });
	}),
	http.post(`${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/sok`, async ({ request }) => {
		const sokRequest = (await request.json()) as BeslutteroversiktSok;
		const filtrerteBrukere = filtrerBrukere(sokRequest, alleBrukere);
		const paginerteBrukere = filtrerteBrukere.slice(sokRequest.fra, sokRequest.fra + sokRequest.antall);

		return HttpResponse.json({ brukere: paginerteBrukere, totaltAntall: filtrerteBrukere.length });
	})
];

export const alleBrukere = lagBrukere(85);
export const filtrerBrukere = (sok: BeslutteroversiktSok, brukere: Bruker[]): Bruker[] => {
	return brukere.filter(bruker => {
		if (!sok.filter) {
			return true;
		}

		if (sok.filter.visMineBrukere) {
			if (bruker.beslutterNavn !== innloggetVeileder.fornavn + ' ' + innloggetVeileder.etternavn) {
				return false;
			}
		}

		if (sok.filter.status) {
			if (bruker.status !== sok.filter.status) {
				return false;
			}
		}

		if (sok.filter.enheter && sok.filter.enheter.length > 0) {
			if (!sok.filter.enheter.includes(bruker.brukerOppfolgingsenhetId)) {
				return false;
			}
		}

		return true;
	});
};
