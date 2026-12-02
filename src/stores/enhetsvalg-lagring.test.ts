import { describe, expect, it } from 'vitest';
import { createEnhetsvalgLagring } from './enhetsvalg-lagring';

type Resultat = { httpCode: number; error: unknown };
type Ferdig = (resultat: Resultat) => void;
const feilresponser: Array<[number, unknown]> = [
	[202, null],
	[204, null],
	[302, null],
	[401, null],
	[403, null],
	[500, null],
	[-1, new Error('nettverksfeil')],
	[200, new SyntaxError('parsefeil')]
];

const opprettLagring = (send: (request: { enheter: string[] }, ferdig: Ferdig) => void) => {
	const starter: string[][] = [];
	const avslutter: Array<{ snapshot: string[]; suksess: boolean }> = [];
	const lagring = createEnhetsvalgLagring(
		send,
		snapshot => starter.push(snapshot),
		(snapshot, suksess) => avslutter.push({ snapshot, suksess })
	);

	return { lagring, starter, avslutter };
};

describe('createEnhetsvalgLagring', () => {
	it('behandler 200-respons uten feil som suksess med snapshot ved klikk', () => {
		let ferdig: Ferdig | undefined;
		const { lagring, starter, avslutter } = opprettLagring((_request, callback) => (ferdig = callback));
		const valgteIder = ['enhet-a'];

		lagring.start(valgteIder);
		valgteIder.push('enhet-b');
		ferdig?.({ httpCode: 200, error: null });

		expect(starter).toEqual([['enhet-a']]);
		expect(avslutter).toEqual([{ snapshot: ['enhet-a'], suksess: true }]);
	});

	it('sender aktivt lagringssnapshot, også når det er tomt', () => {
		let ferdig: Ferdig | undefined;
		const foresporsler: Array<{ enheter: string[] }> = [];
		const { lagring } = opprettLagring((request, callback) => {
			foresporsler.push(request);
			ferdig = callback;
		});

		lagring.start(['enhet-a', 'enhet-b']);
		expect(foresporsler[0]).toEqual({ enheter: ['enhet-a', 'enhet-b'] });
		ferdig?.({ httpCode: 200, error: null });

		lagring.start([]);
		expect(foresporsler[1]).toEqual({ enheter: [] });
	});

	it.each(feilresponser)('behandler HTTP %s og feil som mislykket', (httpCode, error) => {
		const { lagring, avslutter } = opprettLagring((_request, ferdig) => ferdig({ httpCode, error }));

		lagring.start(['enhet-a']);

		expect(avslutter).toEqual([{ snapshot: ['enhet-a'], suksess: false }]);
		expect(lagring.erPaagar()).toBe(false);
	});

	it('slipper bare ett kall gjennom parallelle handlinger og åpner for nytt kall etter avslutning', () => {
		const ferdigkall: Ferdig[] = [];
		const foresporsler: Array<{ enheter: string[] }> = [];
		const { lagring } = opprettLagring((request, ferdig) => {
			foresporsler.push(request);
			ferdigkall.push(ferdig);
		});

		expect(lagring.start(['enhet-a'])).toBe(true);
		expect(lagring.start(['enhet-b'])).toBe(false);
		expect(foresporsler).toEqual([{ enheter: ['enhet-a'] }]);

		ferdigkall[0]({ httpCode: 200, error: null });
		expect(lagring.start([])).toBe(true);
		expect(foresporsler[1]).toEqual({ enheter: [] });
	});

	it('frigjør låsen når sending kaster synkront', () => {
		const { lagring, avslutter } = opprettLagring(() => {
			throw new Error('sendefeil');
		});

		expect(lagring.start(['enhet-a'])).toBe(true);

		expect(avslutter).toEqual([{ snapshot: ['enhet-a'], suksess: false }]);
		expect(lagring.erPaagar()).toBe(false);
	});

	it('behandler gjentatt ferdigkall idempotent', () => {
		let ferdig: Ferdig | undefined;
		const { lagring, avslutter } = opprettLagring((_request, callback) => (ferdig = callback));

		lagring.start(['enhet-a']);
		ferdig?.({ httpCode: 200, error: null });
		ferdig?.({ httpCode: 500, error: new Error('sen feil') });

		expect(avslutter).toEqual([{ snapshot: ['enhet-a'], suksess: true }]);
		expect(lagring.erPaagar()).toBe(false);
	});
});
