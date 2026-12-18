// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UtkastStatus } from '../../../rest/data/bruker';
import { FetchStatus } from '../../../rest/utils';
import { lagBliBeslutterFetchInfo, lagOpprettEnkelttilgangFetchInfo } from '../../../rest/api';

const mocks = vi.hoisted(() => ({
	fetch: vi.fn<typeof fetch>(),
	naviger: vi.fn(),
	onBeslutterRegistrert: vi.fn()
}));

vi.mock('../../../hooks/use-naviger-til-vedtaksutkast', () => ({
	useNavigerTilVedtaksutkast: () => ({
		status: FetchStatus.NOT_STARTED,
		harFeilet: false,
		naviger: mocks.naviger
	})
}));

vi.mock('../../../stores/data-fetcher-store', () => ({
	useDataFetcherStore: () => ({
		unleashFeaturetoggleFetcher: {
			data: { 'veilarbvedtaksstotte.modia_kvalitetssikring_oppfolgingsvedtak': true }
		},
		innloggetVeilederFetcher: { data: { ident: 'A123456' } }
	})
}));

import { UtkastStatusData } from './utkast-status-data';

const fnr = 'test-bruker';
const vedtakId = 123;
const props = {
	status: UtkastStatus.TRENGER_BESLUTTER,
	vedtakId,
	fnr,
	veilederIdent: 'B123456',
	onBeslutterRegistrert: mocks.onBeslutterRegistrert,
	erMaskert: false
};

const response = (status: number) => new Response(null, { status });
const accessUrl = lagOpprettEnkelttilgangFetchInfo(fnr).url;
const assignmentUrl = lagBliBeslutterFetchInfo(vedtakId).url;

beforeEach(() => {
	mocks.fetch.mockReset();
	mocks.naviger.mockReset();
	mocks.onBeslutterRegistrert.mockReset();
	vi.stubGlobal('fetch', mocks.fetch);
});

afterEach(() => {
	cleanup();
	vi.unstubAllGlobals();
});

describe('Bli kvalitetssikrer', () => {
	it('requests access before assigning and navigating', async () => {
		const access = Promise.withResolvers<Response>();
		mocks.fetch.mockReturnValueOnce(access.promise).mockResolvedValueOnce(response(200));
		render(<UtkastStatusData {...props} />);

		fireEvent.click(screen.getByRole('button', { name: 'Bli kvalitetssikrer' }));
		expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([accessUrl]);
		expect(mocks.onBeslutterRegistrert).not.toHaveBeenCalled();
		expect(mocks.naviger).not.toHaveBeenCalled();

		await act(async () => access.resolve(response(200)));
		await waitFor(() => expect(mocks.naviger).toHaveBeenCalledWith(fnr));
		expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([accessUrl, assignmentUrl]);
		expect(mocks.onBeslutterRegistrert).toHaveBeenCalledOnce();
		expect(mocks.onBeslutterRegistrert).toHaveBeenCalledWith(vedtakId);
	});

	it('shows an error and retries access before assigning', async () => {
		mocks.fetch
			.mockResolvedValueOnce(response(403))
			.mockResolvedValueOnce(response(200))
			.mockResolvedValueOnce(response(200));
		render(<UtkastStatusData {...props} />);

		fireEvent.click(screen.getByRole('button', { name: 'Bli kvalitetssikrer' }));
		const dialog = await screen.findByRole('alertdialog');
		expect(within(dialog).getByText('Klarte ikke gi deg enkelttilgang til brukeren. Prøv igjen.')).toBeTruthy();
		expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([accessUrl]);
		expect(mocks.naviger).not.toHaveBeenCalled();

		fireEvent.click(within(dialog).getByText('Lukk', { selector: 'span' }));
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		fireEvent.click(screen.getByRole('button', { name: 'Bli kvalitetssikrer' }));

		await waitFor(() => expect(mocks.naviger).toHaveBeenCalledWith(fnr));
		expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([accessUrl, accessUrl, assignmentUrl]);
		expect(mocks.onBeslutterRegistrert).toHaveBeenCalledWith(vedtakId);
	});

	it.each([500, 201])('retries failed assignment (%s) without requesting access again', async status => {
		mocks.fetch
			.mockResolvedValueOnce(response(200))
			.mockResolvedValueOnce(response(status))
			.mockResolvedValueOnce(response(200));
		render(<UtkastStatusData {...props} />);

		fireEvent.click(screen.getByRole('button', { name: 'Bli kvalitetssikrer' }));
		const dialog = await screen.findByRole('alertdialog');
		expect(within(dialog).getByText('Klarte ikke registrere deg som kvalitetssikrer. Prøv igjen.')).toBeTruthy();
		expect(mocks.onBeslutterRegistrert).not.toHaveBeenCalled();
		expect(mocks.naviger).not.toHaveBeenCalled();

		fireEvent.click(within(dialog).getByText('Lukk', { selector: 'span' }));
		await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
		fireEvent.click(screen.getByRole('button', { name: 'Bli kvalitetssikrer' }));

		await waitFor(() => expect(mocks.naviger).toHaveBeenCalledWith(fnr));
		expect(mocks.fetch.mock.calls.map(([url]) => url)).toEqual([accessUrl, assignmentUrl, assignmentUrl]);
		expect(mocks.onBeslutterRegistrert).toHaveBeenCalledWith(vedtakId);
	});
});
