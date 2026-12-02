import { describe, expect, it } from 'vitest';
import { lagLagreEnhetsvalgFetchInfo, VEILARBVEDTAKSSTOTTE_API } from './api';

describe('lagLagreEnhetsvalgFetchInfo', () => {
	it('lager en PUT-request med JSON og bevarer ledende nuller', () => {
		const request = lagLagreEnhetsvalgFetchInfo({ enheter: ['001234', '000045'] });

		expect(request).toEqual({
			url: `${VEILARBVEDTAKSSTOTTE_API}/beslutteroversikt/enheter`,
			method: 'PUT',
			credentials: 'same-origin',
			headers: { 'Content-Type': 'application/json' },
			body: '{"enheter":["001234","000045"]}'
		});
	});

	it('lager JSON-body for tom liste', () => {
		expect(lagLagreEnhetsvalgFetchInfo({ enheter: [] }).body).toBe('{"enheter":[]}');
	});
});
