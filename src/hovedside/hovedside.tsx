import { useState } from 'react';
import { Theme } from '@navikt/ds-react';
import { Header } from '../components/header/header';
import { BrukerFilter } from '../components/filters/bruker-filter/bruker-filter';
import { StatusDropdown } from '../components/filters/status-dropdown/status-dropdown';
import { Enhetsvelger } from '../components/filters/enhetsvelger';
import { PaginationBar } from '../components/pagination-bar/pagination-bar';
import { DARKMODE_TOGGLE, KVALITETSSIKRERROLLE_TOGGLE } from '../rest/obo-unleash';
import { UserTable } from '../components/user-table/user-table';
import { useDataFetcherStore } from '../stores/data-fetcher-store';
import './hovedside.css';

export const Hovedside = () => {
	const [isDarkMode, setIsDarkMode] = useState(false);
	const { unleashFeaturetoggleFetcher } = useDataFetcherStore();
	const showDarkModeToggle = Boolean(unleashFeaturetoggleFetcher.data?.[DARKMODE_TOGGLE]);
	const showEnhetsvelger = Boolean(unleashFeaturetoggleFetcher.data?.[KVALITETSSIKRERROLLE_TOGGLE]);
	const activeTheme = showDarkModeToggle && isDarkMode ? 'dark' : 'light';

	return (
		<Theme theme={activeTheme} asChild>
			<main id="hovedside">
				<Header
					isDarkMode={isDarkMode}
					onDarkModeChange={setIsDarkMode}
					showDarkModeToggle={showDarkModeToggle}
					medFilterlinje={showEnhetsvelger}
				/>
				{showEnhetsvelger && (
					<section aria-label="Filter og innstillinger" className="hovedside__filterlinje">
						<div className="hovedside__filtergruppe">
							<BrukerFilter />
							<StatusDropdown />
						</div>
						<Enhetsvelger />
					</section>
				)}
				<PaginationBar medFilterlinje={showEnhetsvelger} />
				<UserTable />
			</main>
		</Theme>
	);
};
