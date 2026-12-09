import { useCallback, useMemo, useRef, useState } from 'react';
import { FetchInfo, FetchState, FetchStatus } from './utils';

export interface Fetch<Data = unknown, FetchParams = unknown> extends FetchState<Data> {
	fetch: (fetchParams: FetchParams, onFinished?: (fetchState: FetchState<Data>) => void) => void;
	updateData: (update: (data: Data) => Data) => void;
	reset: () => void;
}

const createInitialFetchState = <Data>(): FetchState<Data> => ({
	status: FetchStatus.NOT_STARTED,
	error: null,
	data: null as unknown as Data,
	httpCode: -1
});

const createPendingFetchState = <Data>(): FetchState<Data> => ({
	status: FetchStatus.PENDING,
	error: null,
	data: null as unknown as Data,
	httpCode: -1
});

const createFinishedFetchState = <Data = unknown>(
	data: Data | null,
	error: unknown,
	httpCode: number,
	korrelasjonId?: string
): FetchState<Data> => ({
	status: FetchStatus.FINISHED,
	error,
	data: data as Data,
	httpCode,
	korrelasjonId
});

const randomHex = (bytes: number): string =>
	Array.from(crypto.getRandomValues(new Uint8Array(bytes)), byte => byte.toString(16).padStart(2, '0')).join('');

// W3C Trace Context: https://www.w3.org/TR/trace-context/
const lagTraceContext = () => {
	const traceId = randomHex(16);
	const spanId = randomHex(8);
	return { traceId, traceparent: `00-${traceId}-${spanId}-01` };
};

const useFetch = <Data = unknown, FetchParams = unknown>(
	createFetchInfo: (fetchParams: FetchParams) => FetchInfo
): Fetch<Data, FetchParams> => {
	const [fetchState, setFetchState] = useState<FetchState<Data>>(createInitialFetchState<Data>());
	// Teller som gjer at svar på eit kall som er erstatta av eit nyare kall (eller reset), blir ignorert
	const sisteKallRef = useRef(0);

	const apiFetchCallback = useCallback(
		(fetchParams: FetchParams, onFinished?: (fetchState: FetchState<Data>) => void) => {
			const kallId = ++sisteKallRef.current;
			const fetchInfo = createFetchInfo(fetchParams);
			const { url, ...restInfo } = fetchInfo;
			const { traceId, traceparent } = lagTraceContext();
			const headers = new Headers(restInfo.headers);
			headers.set('traceparent', traceparent);

			setFetchState(createPendingFetchState<Data>());

			void fetch(url, { ...restInfo, headers })
				.then(async res => {
					const httpCode = res.status;
					let state: FetchState<Data>;

					if ([200, 201, 203, 206].includes(httpCode)) {
						try {
							const data = await res.text();

							if (data !== '' && data !== null) {
								const deserializedData = JSON.parse(data);

								state = createFinishedFetchState<Data>(deserializedData, null, httpCode);
							} else {
								state = createFinishedFetchState<Data>(null, null, httpCode);
							}
						} catch (error) {
							state = createFinishedFetchState<Data>(null, error, httpCode, traceId);
						}
					} else {
						state = createFinishedFetchState<Data>(null, null, httpCode, traceId);
					}

					return state;
				})
				.catch(error => {
					return createFinishedFetchState<Data>(null, error, -1, traceId);
				})
				.then(state => {
					if (kallId !== sisteKallRef.current) return;

					if (onFinished) {
						onFinished(state);
					}

					setFetchState(state);
				});
		},
		[createFetchInfo]
	);
	const updateData = useCallback((update: (data: Data) => Data) => {
		setFetchState(state => (state.data == null ? state : { ...state, data: update(state.data) }));
	}, []);
	const resetCallback = useCallback(() => {
		sisteKallRef.current++;
		setFetchState(createInitialFetchState<Data>());
	}, []);

	return useMemo(() => {
		return { ...fetchState, fetch: apiFetchCallback, updateData, reset: resetCallback };
	}, [fetchState, apiFetchCallback, updateData, resetCallback]);
};

export default useFetch;
