import { useEffect, useMemo, useReducer, useState } from 'react';
import constate from 'constate';
import { BeslutteroversiktEnhetsvalgResponse, Enhet, LagreEnhetsvalgRequest } from '../rest/data/innlogget-veileder';
import { UtkastStatus } from '../rest/data/bruker';
import { OrNothing } from '../utils/types/ornothing';
import {
	lagHentEnheterMedUtkastFetchInfo,
	lagLagreEnhetsvalgFetchInfo,
	OrderByDirection,
	OrderByField
} from '../rest/api';
import { KVALITETSSIKRERROLLE_TOGGLE } from '../rest/obo-unleash';
import { DEFAULT_PAGINATION_SIZE } from '../utils/sok-utils';
import useFetch from '../rest/use-fetch';
import { useDataFetcherStore } from './data-fetcher-store';
import {
	enhetsfilterReducer,
	hentTilgjengeligeEnheter,
	harUlagredeEnhetsvalg,
	initialEnhetsfilterState,
	kanNullstilleEnhetsvalg
} from './enhetsfilter';
import { hasFinished, hasFinishedWithData } from '../rest/utils';
import { createEnhetsvalgLagring } from './enhetsvalg-lagring';

export type EnhetsvalgLagringStatus = 'idle' | 'lagrer' | 'lagret' | 'feil';

export interface Filters {
	fnrOrName: string;
	enheter: Enhet[];
	status: OrNothing<UtkastStatus>;
	visMineBrukere: boolean;
}

interface StoredSearch {
	status: OrNothing<UtkastStatus>;
	visMineBrukere: OrNothing<boolean>;
	orderByField: OrNothing<OrderByField>;
	orderByDirection: OrNothing<OrderByDirection>;
	currentPage: OrNothing<number>;
}

const SOK_STORAGE_NAME = 'beslutteroversikt_sok';

const storedSearchJson = window.sessionStorage.getItem(SOK_STORAGE_NAME);
const storedSearch: StoredSearch = storedSearchJson ? JSON.parse(storedSearchJson) : {};

export const [SokStoreProvider, useSokStore] = constate(() => {
	// Paginering
	const [totalPages, setTotalPages] = useState(1);
	const [currentPage, setCurrentPage] = useState(storedSearch.currentPage || 1);
	const [seeAll, setSeeAll] = useState(false);
	const [pageSize, setPageSize] = useState(DEFAULT_PAGINATION_SIZE);

	// Sortering
	const [orderByField, setOrderByField] = useState<OrNothing<OrderByField>>(storedSearch.orderByField);
	const [orderByDirection, setOrderByDirection] = useState<OrNothing<OrderByDirection>>(
		storedSearch.orderByDirection
	);

	// Filtrering
	const [fnrOrNameFilter, setFnrOrNameFilter] = useState<string>('');
	const [enhetsfilter, dispatchEnhetsfilter] = useReducer(enhetsfilterReducer, initialEnhetsfilterState);
	const [enhetsvalgLagringStatus, setEnhetsvalgLagringStatus] = useState<EnhetsvalgLagringStatus>('idle');
	const [statusFilter, setStatusFilter] = useState<UtkastStatus | undefined>(storedSearch.status || undefined);
	const [visMineBrukere, setVisMineBrukere] = useState<boolean>(storedSearch.visMineBrukere || false);
	const enheterFetcher = useFetch<BeslutteroversiktEnhetsvalgResponse>(lagHentEnheterMedUtkastFetchInfo);
	const tilgjengeligeEnheter = useMemo(() => hentTilgjengeligeEnheter(enheterFetcher.data), [enheterFetcher.data]);
	const lagreEnhetsvalgFetcher = useFetch<void, LagreEnhetsvalgRequest>(lagLagreEnhetsvalgFetchInfo);
	const { unleashFeaturetoggleFetcher } = useDataFetcherStore();
	const visEnhetsvelger = Boolean(unleashFeaturetoggleFetcher.data?.[KVALITETSSIKRERROLLE_TOGGLE]);
	const hentEnheter = enheterFetcher.fetch;
	const enhetsvalgLagring = useMemo(
		() =>
			createEnhetsvalgLagring(
				lagreEnhetsvalgFetcher.fetch,
				() => setEnhetsvalgLagringStatus('lagrer'),
				(snapshot, suksess) => {
					if (suksess) {
						dispatchEnhetsfilter({ type: 'lagret', enhetIder: snapshot });
						setEnhetsvalgLagringStatus('lagret');
					} else {
						setEnhetsvalgLagringStatus('feil');
					}
				}
			),
		[lagreEnhetsvalgFetcher.fetch]
	);
	const setEnheterFilter = (enheter: Enhet[]) => {
		if (!visEnhetsvelger || enhetsvalgLagring.erPaagar()) return;

		setEnhetsvalgLagringStatus('idle');
		dispatchEnhetsfilter({ type: 'endre', enheter });
	};
	const kanLagreEnhetsvalg = visEnhetsvelger && harUlagredeEnhetsvalg(enhetsfilter);
	const kanNullstille = visEnhetsvelger && kanNullstilleEnhetsvalg(enhetsfilter);
	const lagreEnhetsvalg = () => {
		if (!visEnhetsvelger || !kanLagreEnhetsvalg || enhetsvalgLagring.erPaagar()) return;

		enhetsvalgLagring.start(enhetsfilter.enheter.map(enhet => enhet.enhetId));
	};
	const nullstillEnhetsvalg = () => {
		if (!visEnhetsvelger || enhetsfilter.enheter.length === 0 || enhetsvalgLagring.erPaagar()) return;

		dispatchEnhetsfilter({ type: 'nullstilt' });
		setEnhetsvalgLagringStatus('idle');
	};

	useEffect(() => {
		if (visEnhetsvelger) {
			hentEnheter(null);
		}
	}, [hentEnheter, visEnhetsvelger]);

	useEffect(() => {
		if (visEnhetsvelger && hasFinishedWithData(enheterFetcher)) {
			dispatchEnhetsfilter({ type: 'initialiser', response: enheterFetcher.data });
		}
	}, [enheterFetcher, visEnhetsvelger]);

	const enhetskallFerdigUtenData = hasFinished(enheterFetcher) && enheterFetcher.data == null;
	const sokErKlar =
		hasFinishedWithData(unleashFeaturetoggleFetcher) &&
		(!visEnhetsvelger || enhetsfilter.initialisert || enhetskallFerdigUtenData);

	const filters: Filters = useMemo(() => {
		return {
			fnrOrName: fnrOrNameFilter,
			enheter: visEnhetsvelger ? enhetsfilter.enheter : [],
			status: statusFilter,
			visMineBrukere
		};
	}, [fnrOrNameFilter, enhetsfilter.enheter, statusFilter, visMineBrukere, visEnhetsvelger]);

	useEffect(() => {
		const updatedSearch: StoredSearch = {
			...filters,
			orderByDirection,
			orderByField,
			currentPage
		};

		window.sessionStorage.setItem(SOK_STORAGE_NAME, JSON.stringify(updatedSearch));
	}, [filters, orderByDirection, orderByField, currentPage]);

	return {
		totalPages,
		setTotalPages,
		currentPage,
		setCurrentPage,
		seeAll,
		setSeeAll,
		pageSize,
		setPageSize,
		orderByField,
		setOrderByField,
		orderByDirection,
		setOrderByDirection,
		filters,
		enheter: visEnhetsvelger ? tilgjengeligeEnheter : [],
		enhetsvalgLagringStatus: visEnhetsvelger ? enhetsvalgLagringStatus : 'idle',
		enhetsvalgLagringPaagar: visEnhetsvelger && enhetsvalgLagring.erPaagar(),
		kanLagreEnhetsvalg,
		kanNullstilleEnhetsvalg: kanNullstille,
		sokErKlar,
		setFnrOrNameFilter,
		setEnheterFilter,
		lagreEnhetsvalg,
		nullstillEnhetsvalg,
		setStatusFilter,
		setVisMineBrukere
	};
});
