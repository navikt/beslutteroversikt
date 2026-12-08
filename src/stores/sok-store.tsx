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
	erInitialisert,
	hentTilgjengeligeEnheter,
	harUlagredeEnhetsvalg,
	initialEnhetsfilterState,
	kanNullstilleEnhetsvalg,
	tilEnhetIder
} from './enhetsfilter';
import { FetchStatus, hasFailed, hasFinishedWithData } from '../rest/utils';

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
	const [statusFilter, setStatusFilter] = useState<UtkastStatus | undefined>(storedSearch.status || undefined);
	const [visMineBrukere, setVisMineBrukere] = useState<boolean>(storedSearch.visMineBrukere || false);
	const enheterFetcher = useFetch<BeslutteroversiktEnhetsvalgResponse>(lagHentEnheterMedUtkastFetchInfo);
	const lagreEnhetsvalgFetcher = useFetch<void, LagreEnhetsvalgRequest>(lagLagreEnhetsvalgFetchInfo);
	const { unleashFeaturetoggleFetcher } = useDataFetcherStore();
	const visEnhetsvelger = Boolean(unleashFeaturetoggleFetcher.data?.[KVALITETSSIKRERROLLE_TOGGLE]);
	const hentEnheter = enheterFetcher.fetch;
	const lagringPaagar = lagreEnhetsvalgFetcher.status === FetchStatus.PENDING;
	const kanLagreEnhetsvalg = harUlagredeEnhetsvalg(enhetsfilter);
	const kanNullstille = kanNullstilleEnhetsvalg(enhetsfilter);

	const setEnheterFilter = (enheter: Enhet[]) => {
		if (lagringPaagar) return;

		lagreEnhetsvalgFetcher.reset();
		dispatchEnhetsfilter({ type: 'endre', enheter });
	};
	const lagreEnhetsvalg = (vedSuksess?: () => void) => {
		if (!kanLagreEnhetsvalg || lagringPaagar) return;

		const enhetIder = tilEnhetIder(enhetsfilter.enheter);
		lagreEnhetsvalgFetcher.fetch({ enheter: enhetIder }, resultat => {
			if (!hasFailed(resultat)) {
				dispatchEnhetsfilter({ type: 'lagret', enhetIder });
				vedSuksess?.();
			}
		});
	};
	const nullstillEnhetsvalg = () => {
		if (!kanNullstille || lagringPaagar) return;

		lagreEnhetsvalgFetcher.reset();
		dispatchEnhetsfilter({ type: 'nullstilt' });
	};

	useEffect(() => {
		if (visEnhetsvelger) {
			hentEnheter(null);
		}
	}, [hentEnheter, visEnhetsvelger]);

	useEffect(() => {
		if (hasFinishedWithData(enheterFetcher)) {
			dispatchEnhetsfilter({ type: 'initialiser', response: enheterFetcher.data });
		}
	}, [enheterFetcher]);

	const sokErKlar =
		hasFinishedWithData(unleashFeaturetoggleFetcher) &&
		(!visEnhetsvelger || erInitialisert(enhetsfilter) || hasFailed(enheterFetcher));

	const filters: Filters = useMemo(() => {
		return {
			fnrOrName: fnrOrNameFilter,
			enheter: enhetsfilter.enheter,
			status: statusFilter,
			visMineBrukere
		};
	}, [fnrOrNameFilter, enhetsfilter.enheter, statusFilter, visMineBrukere]);

	useEffect(() => {
		// Lagrar berre feltene i StoredSearch, slik at fritekstsøk (som kan innehalde fnr) ikkje havnar i sessionStorage
		const updatedSearch: StoredSearch = {
			status: statusFilter,
			visMineBrukere,
			orderByDirection,
			orderByField,
			currentPage
		};

		window.sessionStorage.setItem(SOK_STORAGE_NAME, JSON.stringify(updatedSearch));
	}, [statusFilter, visMineBrukere, orderByDirection, orderByField, currentPage]);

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
		enheter: hentTilgjengeligeEnheter(enheterFetcher.data),
		enheterFetcher,
		lagreEnhetsvalgFetcher,
		kanLagreEnhetsvalg,
		kanNullstilleEnhetsvalg: kanNullstille,
		visEnhetsvelger,
		sokErKlar,
		setFnrOrNameFilter,
		setEnheterFilter,
		lagreEnhetsvalg,
		nullstillEnhetsvalg,
		setStatusFilter,
		setVisMineBrukere
	};
});
