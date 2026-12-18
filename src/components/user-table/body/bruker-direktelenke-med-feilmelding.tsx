import { MouseEvent, useRef } from 'react';

import { BodyShort, Button } from '@navikt/ds-react';
import { useNavigerTilVedtaksutkast } from '../../../hooks/use-naviger-til-vedtaksutkast';
import { FeilmeldingDialog } from '../../felles/feilmelding-dialog';

interface Props {
	fnr: string;
	knappTekst: string;
}

export const BrukerDirektelenkeMedFeilmelding = ({ fnr, knappTekst }: Props) => {
	const knappRef = useRef<HTMLButtonElement>(null);
	const { naviger, status, harFeilet, reset } = useNavigerTilVedtaksutkast();

	const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
		const apneINyFane = e.ctrlKey || e.metaKey;
		naviger(fnr, apneINyFane ? url => window.open(url, '_blank', 'noopener,noreferrer') : undefined);
	};

	return (
		<>
			<Button size="small" variant="tertiary" ref={knappRef} loading={status === 'PENDING'} onClick={handleClick}>
				{knappTekst}
			</Button>
			<FeilmeldingDialog
				open={harFeilet}
				onClose={reset}
				returnFocusTo={knappRef}
				tittel={`Kunne ikke åpne utkastet til ${knappTekst}`}
			>
				<BodyShort>
					Fikk ikke kontakt med baksystemet. Prøv å laste siden på nytt eller åpne aktivitetsplanen og søk opp
					personen.
				</BodyShort>
			</FeilmeldingDialog>
		</>
	);
};
