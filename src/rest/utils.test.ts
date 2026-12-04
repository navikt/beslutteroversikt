import { describe, expect, it } from 'vitest';
import { FetchState, FetchStatus, hasFailed } from './utils';

const state = (status: FetchStatus, httpCode: number, error: unknown = null): FetchState => ({
	status,
	httpCode,
	error,
	data: null
});

describe('hasFailed', () => {
	it('does not treat a request that has not finished as a failure', () => {
		expect(hasFailed(state(FetchStatus.NOT_STARTED, -1))).toBe(false);
		expect(hasFailed(state(FetchStatus.PENDING, -1))).toBe(false);
	});

	it('accepts finished 2xx responses without errors', () => {
		expect(hasFailed(state(FetchStatus.FINISHED, 200))).toBe(false);
		expect(hasFailed(state(FetchStatus.FINISHED, 299))).toBe(false);
	});

	it('rejects finished non-2xx responses and errors', () => {
		expect(hasFailed(state(FetchStatus.FINISHED, 199))).toBe(true);
		expect(hasFailed(state(FetchStatus.FINISHED, 300))).toBe(true);
		expect(hasFailed(state(FetchStatus.FINISHED, 200, new Error('Invalid response')))).toBe(true);
	});
});
