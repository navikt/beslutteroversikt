import { PersonPlusIcon } from '@navikt/aksel-icons';
import { BodyShort, Button, ErrorMessage } from '@navikt/ds-react';
import { lagBliBeslutterFetchInfo, lagOpprettEnkelttilgangFetchInfo } from '../../../rest/api';
import { UtkastStatus } from '../../../rest/data/bruker';
import useFetch from '../../../rest/use-fetch';
import { FetchStatus, hasFailed, hasFinished, type FetchState } from '../../../rest/utils';
import { utkaststatusTekstOgIkon } from './utkast-status-tekst-og-ikon';
import { useNavigerTilVedtaksutkast } from '../../../hooks/use-naviger-til-vedtaksutkast';
import { useDataFetcherStore } from '../../../stores/data-fetcher-store';
import { KVALITETSSIKRERROLLE_TOGGLE } from '../../../rest/obo-unleash';

interface Props {
	status: UtkastStatus;
	vedtakId: number;
	fnr: string;
	veilederIdent: string;
	onBeslutterRegistrert: (vedtakId: number) => void;
	erMaskert: boolean;
}

const erBliBeslutterVellykket = (resultat: FetchState<void>) => resultat.httpCode === 200 && !hasFailed(resultat);

export const UtkastStatusData = ({ status, vedtakId, fnr, veilederIdent, onBeslutterRegistrert, erMaskert }: Props) => {
	const { unleashFeaturetoggleFetcher, innloggetVeilederFetcher } = useDataFetcherStore();
	const visBliKvalitetssikrerKnapp = Boolean(unleashFeaturetoggleFetcher.data?.[KVALITETSSIKRERROLLE_TOGGLE]);
	const innloggetVeilederIdent = innloggetVeilederFetcher.data?.ident;
	const kanBliKvalitetssikrer = Boolean(
		status === UtkastStatus.TRENGER_BESLUTTER &&
		innloggetVeilederIdent &&
		veilederIdent &&
		innloggetVeilederIdent !== veilederIdent
	);

	const bliBeslutter = useFetch<void, number>(lagBliBeslutterFetchInfo);
	const enkelttilgang = useFetch<void, string>(lagOpprettEnkelttilgangFetchInfo);
	const navigasjon = useNavigerTilVedtaksutkast();
	const laster =
		bliBeslutter.status === FetchStatus.PENDING ||
		enkelttilgang.status === FetchStatus.PENDING ||
		navigasjon.status === FetchStatus.PENDING;
	const bleKvalitetssikrerRegistrert = hasFinished(bliBeslutter) && erBliBeslutterVellykket(bliBeslutter);
	const bliBeslutterHarFeilet = hasFinished(bliBeslutter) && !bleKvalitetssikrerRegistrert;
	const enkelttilgangHarFeilet = hasFailed(enkelttilgang);

	const knappetekst = enkelttilgangHarFeilet ? 'Prøv igjen' : 'Bli kvalitetssikrer';

	function handleOnBliBeslutterClicked() {
		if (enkelttilgangHarFeilet) {
			opprettEnkelttilgangOgNaviger();
			return;
		}

		bliBeslutter.fetch(vedtakId, resultat => {
			if (!erBliBeslutterVellykket(resultat)) {
				return;
			}
			onBeslutterRegistrert(vedtakId); // Oppdaterer lokal state
			opprettEnkelttilgangOgNaviger();
		});
	}

	function opprettEnkelttilgangOgNaviger() {
		enkelttilgang.fetch(fnr, resultat => {
			if (hasFailed(resultat)) {
				return;
			}
			navigasjon.naviger(fnr);
		});
	}

	return (
		<span className="status">
			{(visBliKvalitetssikrerKnapp && !erMaskert && (kanBliKvalitetssikrer || enkelttilgangHarFeilet)) ||
			laster ? (
				<Button
					size="small"
					icon={<PersonPlusIcon />}
					loading={laster}
					disabled={laster}
					onClick={handleOnBliBeslutterClicked}
				>
					{knappetekst}
				</Button>
			) : (
				<>
					{utkaststatusTekstOgIkon[status].ikon}
					<BodyShort size="small">{utkaststatusTekstOgIkon[status].tekst}</BodyShort>
				</>
			)}
			{bliBeslutterHarFeilet && (
				<ErrorMessage as="span" size="small" role="alert">
					Klarte ikke registrere deg som kvalitetssikrer. Prøv igjen.
				</ErrorMessage>
			)}
			{enkelttilgangHarFeilet && (
				<ErrorMessage as="span" size="small" role="alert">
					Du er registrert som kvalitetssikrer, men vi klarte ikke gi deg tilgang til å se innholdet. Prøv
					igjen.
				</ErrorMessage>
			)}
			{navigasjon.harFeilet && (
				<ErrorMessage as="span" size="small" role="alert">
					Du er registrert som kvalitetssikrer, men vi klarte ikke navigere til vedtaksutkastet. Trykk på
					navnet til brukeren for å prøve igjen.
				</ErrorMessage>
			)}
		</span>
	);
};
