import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FetchState, FetchStatus } from '../rest/utils';

const mocks = vi.hoisted(() => ({
	fetch: vi.fn<(fnr: string, onFinished: (state: FetchState<void>) => void) => void>(),
	reset: vi.fn()
}));

vi.mock('../rest/use-fetch', () => ({
	default: () => ({
		fetch: mocks.fetch,
		reset: mocks.reset,
		status: FetchStatus.NOT_STARTED,
		error: null,
		httpCode: -1
	})
}));

vi.mock('../utils/environment', () => ({
	default: { isLocal: true, isDevelopment: false }
}));

import { useNavigerTilVedtaksutkast } from './use-naviger-til-vedtaksutkast';

beforeEach(() => {
	vi.stubGlobal('window', { location: { hostname: 'localhost', href: '' } });
	mocks.fetch.mockReset();
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('useNavigerTilVedtaksutkast', () => {
	it('sets the requested user in context before navigating', () => {
		const { naviger } = useNavigerTilVedtaksutkast();
		naviger('test-fnr');

		expect(mocks.fetch).toHaveBeenCalledWith('test-fnr', expect.any(Function));
		expect(window.location.href).toBe('');

		mocks.fetch.mock.calls[0][1]({ status: FetchStatus.FINISHED, data: undefined, error: null, httpCode: 204 });

		expect(window.location.href).toBe('https://veilarbpersonflate.intern.dev.nav.no/vedtaksstotte/utkast');
	});

	it('does not navigate when the context request fails', () => {
		const apne = vi.fn();
		useNavigerTilVedtaksutkast().naviger('test-fnr', apne);

		mocks.fetch.mock.calls[0][1]({ status: FetchStatus.FINISHED, data: undefined, error: null, httpCode: 500 });

		expect(apne).not.toHaveBeenCalled();
		expect(window.location.href).toBe('');
	});

	it('uses the supplied opener after a successful context request', () => {
		const apne = vi.fn();
		useNavigerTilVedtaksutkast().naviger('test-fnr', apne);

		mocks.fetch.mock.calls[0][1]({ status: FetchStatus.FINISHED, data: undefined, error: null, httpCode: 200 });

		expect(apne).toHaveBeenCalledWith('https://veilarbpersonflate.intern.dev.nav.no/vedtaksstotte/utkast');
		expect(window.location.href).toBe('');
	});
});
