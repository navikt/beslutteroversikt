import { BodyShort, CopyButton, Link, List, LocalAlert, VStack } from '@navikt/ds-react';

const PORTEN_LENKE = 'https://jira.adeo.no/plugins/servlet/desk/portal/541/create/1401';

interface ErrorAlertMedFeilkodeProps {
	tittel: string;
	feilkoder?: string[];
}

const MeldeFeilUtenFeilkode = () => (
	<BodyShort size="small">
		Du kan prøve igjen senere. Dersom feilen vedvarer kan du melde inn i <Link href={PORTEN_LENKE}>Porten</Link>.
	</BodyShort>
);

const MeldeFeilMedFeilkode = ({ feilkoder }: { feilkoder: string[] }) => (
	<>
		<BodyShort size="small">
			Du kan prøve igjen senere. Dersom feilen vedvarer kan du melde inn i <Link href={PORTEN_LENKE}>Porten</Link>
			. Legg gjerne ved følgende feilkode(r) i beskrivelsen:
		</BodyShort>
		<List size="small">
			{feilkoder.map(feilkode => (
				<List.Item key={feilkode}>{feilkode}</List.Item>
			))}
		</List>
		<CopyButton
			copyText={feilkoder.join(', ')}
			size="small"
			text={feilkoder.length > 1 ? 'Kopier feilkoder' : 'Kopier feilkode'}
		/>
	</>
);

export const ErrorAlertMedFeilkode = ({ tittel, feilkoder = [] }: ErrorAlertMedFeilkodeProps) => {
	return (
		<LocalAlert status="error" size="small" role="alert">
			<LocalAlert.Header>
				<LocalAlert.Title as="h2">{tittel}</LocalAlert.Title>
			</LocalAlert.Header>
			<LocalAlert.Content>
				<VStack align="start" gap="space-8">
					{feilkoder.length > 0 ? <MeldeFeilMedFeilkode feilkoder={feilkoder} /> : <MeldeFeilUtenFeilkode />}
				</VStack>
			</LocalAlert.Content>
		</LocalAlert>
	);
};
