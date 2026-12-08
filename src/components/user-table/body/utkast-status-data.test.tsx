import { Children, isValidElement, type ReactNode } from 'react';
import { Button } from '@navikt/ds-react';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';
import { UtkastStatus } from '../../../rest/data/bruker';
import { FetchStatus, type FetchState } from '../../../rest/utils';

const mocks = vi.hoisted(() => ({
	assignment: vi.fn<(id: number, onFinished: (state: FetchState<void>) => void) => void>(),
	access: vi.fn<(fnr: string, onFinished: (state: FetchState<void>) => void) => void>(),
	accessState: vi.fn<() => FetchState<void>>(),
	naviger: vi.fn(),
	onBeslutterRegistrert: vi.fn()
}));

vi.mock('../../../rest/use-fetch', () => ({
	default: (createFetchInfo: { name: string }) =>
		createFetchInfo.name === 'lagBliBeslutterFetchInfo'
			? { status: FetchStatus.NOT_STARTED, error: null, httpCode: -1, fetch: mocks.assignment }
			: { ...mocks.accessState(), fetch: mocks.access }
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

const finished = (httpCode: number): FetchState<void> => ({
	status: FetchStatus.FINISHED,
	data: undefined,
	error: null,
	httpCode
});

const props = {
	status: UtkastStatus.TRENGER_BESLUTTER,
	vedtakId: 123,
	fnr: 'test-bruker',
	veilederIdent: 'B123456',
	onBeslutterRegistrert: mocks.onBeslutterRegistrert,
	erMaskert: false
};

function buttonFor(status: UtkastStatus) {
	const children = Children.toArray(UtkastStatusData({ ...props, status }).props.children);
	const button = children.find(child => isValidElement(child) && child.type === Button);
	assert(isValidElement<{ onClick: () => void; children: ReactNode }>(button));
	return button;
}

beforeEach(() => {
	vi.clearAllMocks();
	mocks.accessState.mockReturnValue({
		status: FetchStatus.NOT_STARTED,
		data: undefined,
		error: null,
		httpCode: -1
	});
});

describe('Bli kvalitetssikrer', () => {
	it('retries failed access without assigning again, then navigates', () => {
		buttonFor(UtkastStatus.TRENGER_BESLUTTER).props.onClick();
		expect(mocks.assignment).toHaveBeenCalledWith(123, expect.any(Function));
		expect(mocks.access).not.toHaveBeenCalled();

		mocks.assignment.mock.calls[0][1](finished(200));
		expect(mocks.onBeslutterRegistrert).toHaveBeenCalledWith(123);
		expect(mocks.access).toHaveBeenCalledWith('test-bruker', expect.any(Function));
		expect(mocks.naviger).not.toHaveBeenCalled();

		mocks.access.mock.calls[0][1](finished(403));
		expect(mocks.naviger).not.toHaveBeenCalled();
		mocks.accessState.mockReturnValue(finished(403));

		const retryButton = buttonFor(UtkastStatus.KLAR_TIL_BESLUTTER);
		expect(retryButton.props.children).toBe('Prøv igjen');
		retryButton.props.onClick();
		expect(mocks.assignment).toHaveBeenCalledTimes(1);
		expect(mocks.access).toHaveBeenCalledTimes(2);

		mocks.access.mock.calls[1][1](finished(200));
		expect(mocks.naviger).toHaveBeenCalledWith('test-bruker');
	});

	it('does not request access when assignment fails', () => {
		buttonFor(UtkastStatus.TRENGER_BESLUTTER).props.onClick();
		mocks.assignment.mock.calls[0][1](finished(500));

		expect(mocks.onBeslutterRegistrert).not.toHaveBeenCalled();
		expect(mocks.access).not.toHaveBeenCalled();
		expect(mocks.naviger).not.toHaveBeenCalled();
	});
});
