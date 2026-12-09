import { useSokStore } from '../../stores/sok-store';
import { useDataFetcherStore } from '../../stores/data-fetcher-store';
import { Label, Pagination } from '@navikt/ds-react';
import { StatusDropdown } from '../filters/status-dropdown/status-dropdown';
import { BrukerFilter } from '../filters/bruker-filter/bruker-filter';
import './pagination-bar.css';

interface PaginationBarProps {
	/** Filtera ligg på eiga filterlinje over tabellen (bak feature-toggle) i staden for i pagineringslinja */
	medFilterlinje: boolean;
}

export function PaginationBar({ medFilterlinje }: PaginationBarProps) {
	const { currentPage, totalPages, setCurrentPage, pageSize } = useSokStore();
	const { brukereFetcher } = useDataFetcherStore();

	const fraBruker = (currentPage - 1) * pageSize + 1;
	const tilBruker = (currentPage - 1) * pageSize + (brukereFetcher.data ? brukereFetcher.data.brukere.length : 0);
	const totaltBrukere = brukereFetcher.data ? brukereFetcher.data.totaltAntall : 0;

	function handlePageChanged(newPage: number) {
		setCurrentPage(newPage);
	}

	return (
		<section
			title="Paginering"
			className={medFilterlinje ? 'pagination-bar pagination-bar--med-filterlinje' : 'pagination-bar'}
		>
			<Label size="small" aria-live="polite">
				Viser {totaltBrukere ? `${fraBruker}–${tilBruker}` : 0} av totalt {totaltBrukere} brukere
			</Label>
			{!medFilterlinje && (
				<>
					<BrukerFilter />
					<StatusDropdown />
				</>
			)}
			<Pagination
				size="small"
				data-color="accent"
				count={totalPages}
				page={currentPage}
				onPageChange={handlePageChanged}
				siblingCount={0}
				boundaryCount={1}
			/>
		</section>
	);
}
