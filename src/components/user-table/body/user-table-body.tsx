import { Table, InfoCard } from '@navikt/ds-react';
import { InformationSquareIcon } from '@navikt/aksel-icons';
import { LasterInnholdRad } from './laster-innhold-rad';
import { UserTableRow } from './user-table-row';
import { InfoRad } from './info-rad';
import { ErrorAlertMedFeilkode } from '../../felles/error-alert-med-feilkode';
import { useDataFetcherStore } from '../../../stores/data-fetcher-store';
import { useSokStore } from '../../../stores/sok-store';
import { hasFailed, hasFinished } from '../../../rest/utils';
import './user-table-body.css';

const MANGLER_ENHETER_TEKST = 'Du må velge enheter for å se utkast på de aktuelle enhetene hvor du skal kvalitetssikre';

export const UserTableBody = () => {
	const { brukereFetcher } = useDataFetcherStore();
	const { filters, visEnhetsvelger, sokErKlar, enheterFetcher } = useSokStore();
	const brukere = (brukereFetcher.data && brukereFetcher.data.brukere) || [];
	const enheterHentingFeilet = visEnhetsvelger && hasFailed(enheterFetcher);
	const manglerValgteEnheter = visEnhetsvelger && sokErKlar && filters.enheter.length === 0;
	const laster = !hasFinished(brukereFetcher);

	const innhold = () => {
		if (enheterHentingFeilet) {
			return (
				<InfoRad>
					<ErrorAlertMedFeilkode
						tittel="Kunne ikke hente enheter"
						feilkoder={enheterFetcher.korrelasjonId ? [enheterFetcher.korrelasjonId] : []}
					/>
				</InfoRad>
			);
		}

		if (manglerValgteEnheter) {
			return (
				<InfoRad>
					<InfoCard data-color="info">
						<InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
							{MANGLER_ENHETER_TEKST}
						</InfoCard.Message>
					</InfoCard>
				</InfoRad>
			);
		}

		if (laster) {
			return <LasterInnholdRad />;
		}

		if (brukere.length === 0) {
			return (
				<InfoRad>
					<InfoCard data-color="info">
						<InfoCard.Message icon={<InformationSquareIcon aria-hidden />}>
							Fant ingen brukere
						</InfoCard.Message>
					</InfoCard>
				</InfoRad>
			);
		}

		return brukere.map(bruker => <UserTableRow bruker={bruker} key={bruker.vedtakId} />);
	};

	return <Table.Body className="user-table-body">{innhold()}</Table.Body>;
};
