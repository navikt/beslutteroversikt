import { useRef, useState } from 'react';
import { Button, Dialog, HStack, UNSAFE_Combobox, VStack } from '@navikt/ds-react';
import { CogIcon } from '@navikt/aksel-icons';
import type { Enhet } from '../../rest/data/innlogget-veileder';
import { FetchStatus, hasFailed } from '../../rest/utils';
import { harSammeEnhetIder, tilEnhetIder } from '../../stores/enhetsfilter';
import { useSokStore } from '../../stores/sok-store';
import { ErrorAlertMedFeilkode } from '../felles/error-alert-med-feilkode';
import './filters.css';

const tilEnhetsalternativ = (enhet: Enhet) => ({
	value: enhet.enhetId,
	label: `${enhet.enhetId} ${enhet.enhetNavn}`
});

export const Enhetsvelger = () => {
	const {
		enheter,
		enheterFetcher,
		lagreEnhetsvalgFetcher,
		filters,
		setEnheterFilter,
		kanLagreEnhetsvalg,
		kanNullstilleEnhetsvalg,
		lagreEnhetsvalg,
		nullstillEnhetsvalg
	} = useSokStore();

	const [erDialogAapen, setErDialogAapen] = useState(false);
	const [enheterVedApning, setEnheterVedApning] = useState<Enhet[]>(filters.enheter);
	const comboboxRef = useRef<HTMLInputElement>(null);

	const enheterHentingFeilet = hasFailed(enheterFetcher);
	const lagringPaagar = lagreEnhetsvalgFetcher.status === FetchStatus.PENDING;
	const lagringFeilet = hasFailed(lagreEnhetsvalgFetcher);
	const antallValgte = filters.enheter.length;

	const handleDialogAapnet = () => {
		if (lagringPaagar) return;
		setEnheterVedApning(filters.enheter);
		lagreEnhetsvalgFetcher.reset();
		setErDialogAapen(true);
	};

	const handleDialogLukket = () => {
		if (lagringPaagar) return;
		if (!harSammeEnhetIder(tilEnhetIder(filters.enheter), tilEnhetIder(enheterVedApning))) {
			setEnheterFilter(enheterVedApning);
		}
		setErDialogAapen(false);
	};

	const handleLagre = () => {
		if (!kanLagreEnhetsvalg || lagringPaagar) return;
		lagreEnhetsvalg(() => setErDialogAapen(false));
	};

	return (
		<Dialog
			open={erDialogAapen}
			onOpenChange={nyAapenTilstand => (nyAapenTilstand ? handleDialogAapnet() : handleDialogLukket())}
			size="medium"
		>
			<Dialog.Trigger>
				<Button type="button" variant="secondary-neutral" size="small" icon={<CogIcon aria-hidden="true" />}>
					Enheter jeg kvalitetssikrer på ({antallValgte})
				</Button>
			</Dialog.Trigger>
			<Dialog.Popup width="medium" closeOnOutsideClick={!lagringPaagar} initialFocusTo={comboboxRef}>
				<Dialog.Header withClosebutton={!lagringPaagar}>
					<Dialog.Title>Enheter jeg kvalitetssikrer på</Dialog.Title>
				</Dialog.Header>
				<Dialog.Body>
					<VStack gap="space-16" className="enhetsvelger__body">
						<UNSAFE_Combobox
							ref={comboboxRef}
							label="Enheter jeg kvalitetssikrer på"
							hideLabel
							size="small"
							readOnly={lagringPaagar}
							options={enheter.map(tilEnhetsalternativ)}
							selectedOptions={filters.enheter.map(tilEnhetsalternativ)}
							onToggleSelected={(enhetId, isSelected) => {
								const valgtEnhet = enheter.find(enhet => enhet.enhetId === enhetId);
								if (!valgtEnhet) return;

								setEnheterFilter(
									isSelected
										? [...filters.enheter, valgtEnhet]
										: filters.enheter.filter(enhet => enhet.enhetId !== enhetId)
								);
							}}
							isMultiSelect
							toggleListButton
						/>
						{enheterHentingFeilet && (
							<ErrorAlertMedFeilkode
								tittel="Kunne ikke hente enheter"
								feilkoder={enheterFetcher.korrelasjonId ? [enheterFetcher.korrelasjonId] : []}
							/>
						)}
						{lagringFeilet && (
							<ErrorAlertMedFeilkode
								tittel="Kunne ikke lagre enhetsvalg"
								feilkoder={
									lagreEnhetsvalgFetcher.korrelasjonId ? [lagreEnhetsvalgFetcher.korrelasjonId] : []
								}
							/>
						)}
					</VStack>
				</Dialog.Body>
				<Dialog.Footer>
					<HStack gap="space-8" wrap align="center" justify="space-between" className="enhetsvelger__footer">
						<Button
							type="button"
							variant="tertiary-neutral"
							size="small"
							disabled={!kanNullstilleEnhetsvalg || lagringPaagar}
							onClick={nullstillEnhetsvalg}
						>
							Nullstill valg
						</Button>
						<HStack gap="space-8" wrap align="center">
							<Dialog.CloseTrigger>
								<Button type="button" variant="secondary-neutral" size="small" disabled={lagringPaagar}>
									Avbryt
								</Button>
							</Dialog.CloseTrigger>
							<Button
								type="button"
								variant="primary"
								size="small"
								disabled={!kanLagreEnhetsvalg || lagringPaagar}
								loading={lagringPaagar}
								onClick={handleLagre}
							>
								Lagre
							</Button>
						</HStack>
					</HStack>
				</Dialog.Footer>
			</Dialog.Popup>
		</Dialog>
	);
};
