import { BodyShort, CopyButton, Table, Tooltip } from '@navikt/ds-react';
import { Bruker } from '../../../rest/data/bruker';
import { capitalize, lagBrukerNavn } from '../../../utils';
import { formatDateStr, formatDateStrWithMonthName, formatTimeStr } from '../../../utils/date-utils';
import { UtkastStatusData } from './utkast-status-data';
import { BrukerDirektelenkeMedFeilmelding } from './bruker-direktelenke-med-feilmelding';
import { PersonEtiketter } from './person-etiketter';
import { useDataFetcherStore } from '../../../stores/data-fetcher-store';
import './user-table-row.css';

interface Props {
	bruker: Bruker;
}

export const UserTableRow = ({ bruker }: Props) => {
	const { oppdaterBeslutter } = useDataFetcherStore();
	const {
		brukerFnr,
		brukerFornavn,
		brukerEtternavn,
		brukerOppfolgingsenhetNavn,
		etiketter,
		vedtakId,
		status,
		beslutterNavn,
		veilederNavn,
		veilederIdent,
		statusEndret,
		vedtakStartet
	} = bruker;

	const erMaskert = brukerFnr === '';

	return (
		<Table.Row shadeOnHover={false} className="user-table-row">
			<Table.HeaderCell className="celle-med-knapp">
				{!erMaskert && (
					<BrukerDirektelenkeMedFeilmelding
						fnr={brukerFnr}
						knappTekst={`${capitalize(lagBrukerNavn(brukerEtternavn, brukerFornavn))}`}
					/>
				)}
				{erMaskert && <BodyShort size="small">Ikke tilgang til bruker</BodyShort>}
			</Table.HeaderCell>
			<Table.DataCell className="celle-med-knapp">
				{brukerFnr && (
					<Tooltip content="Kopier fødselsnummer" placement="right">
						<CopyButton size="small" iconPosition="right" copyText={brukerFnr} text={brukerFnr} />
					</Tooltip>
				)}
				{!brukerFnr && 'Ikke tilgang'}
			</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">{formatDateStr(vedtakStartet)}</Table.DataCell>
			<Table.DataCell className="utkast-status-celle">
				<UtkastStatusData
					status={status}
					vedtakId={vedtakId}
					fnr={brukerFnr}
					veilederIdent={veilederIdent}
					onBeslutterRegistrert={oppdaterBeslutter}
					erMaskert={erMaskert}
				/>
			</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">
				<span>{formatDateStrWithMonthName(statusEndret)}</span>&nbsp;
				<span>{formatTimeStr(statusEndret)}</span>
			</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">{beslutterNavn ?? '–'}</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">{veilederNavn}</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">{brukerOppfolgingsenhetNavn}</Table.DataCell>
			<Table.DataCell className="celle-med-tekst">
				<PersonEtiketter etiketter={etiketter} />
			</Table.DataCell>
		</Table.Row>
	);
};
