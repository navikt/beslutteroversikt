import { MouseEvent, useRef, useState } from 'react';

import { BodyShort, Button, Popover } from '@navikt/ds-react';
import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';
import { useEventListener } from '../../../hooks/use-event-listener';
import { vedKlikkUtenfor } from '../../../utils';
import { useNavigerTilVedtaksutkast } from '../../../hooks/use-naviger-til-vedtaksutkast';

interface Props {
	fnr: string;
	knappTekst: string;
}

export const BrukerDirektelenkeMedFeilmelding = ({ fnr, knappTekst }: Props) => {
	const [popoverErApen, setPopoverErApen] = useState(false);
	const [knappeEl, setKnappeEl] = useState<HTMLButtonElement | null>(null);
	const popoverRef = useRef<HTMLDivElement>(null);

	const { naviger, status, harFeilet, reset } = useNavigerTilVedtaksutkast();

	const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
		if (harFeilet) {
			setPopoverErApen(!popoverErApen);
		} else {
			const apneINyFane = e.ctrlKey || e.metaKey;
			naviger(fnr, apneINyFane ? url => window.open(url, '_blank', 'noopener,noreferrer') : undefined);
		}
	};

	useEventListener('mousedown', e =>
		vedKlikkUtenfor([{ current: knappeEl }, popoverRef], e.target as Node | null, () => {
			if (harFeilet) {
				reset();
			}
		})
	);

	return (
		<>
			<Button
				size="small"
				variant="tertiary"
				data-color={harFeilet ? 'neutral' : 'accent'}
				icon={harFeilet ? <ExclamationmarkTriangleIcon /> : undefined}
				loading={status === 'PENDING'}
				ref={setKnappeEl}
				onClick={handleClick}
				aria-expanded={popoverErApen}
				aria-label={
					harFeilet
						? `Kunne ikke åpne bruker ${knappTekst}. Fikk ikke kontakt med baksystemet. Prøv å laste siden på nytt eller åpne aktivitetsplanen og søk opp personen.`
						: undefined
				}
				aria-live="assertive"
			>
				{knappTekst}
			</Button>
			<Popover anchorEl={knappeEl} open={popoverErApen} onClose={() => setPopoverErApen(false)} ref={popoverRef}>
				<Popover.Content>
					<BodyShort size="small" role="alert">
						Fikk ikke kontakt med baksystemet. <br /> Prøv å laste siden på nytt eller åpne aktivitetsplanen
						og søk opp personen.
					</BodyShort>
				</Popover.Content>
			</Popover>
		</>
	);
};
