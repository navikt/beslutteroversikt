import { Button, ErrorMessage, Label, UNSAFE_Combobox } from '@navikt/ds-react';
import { CheckmarkCircleFillIcon } from '@navikt/aksel-icons';
import { useSokStore } from '../../stores/sok-store';

export const Enhetsvelger = () => {
	const {
		enheter,
		filters,
		setEnheterFilter,
		enhetsvalgLagringStatus,
		enhetsvalgLagringPaagar,
		kanLagreEnhetsvalg,
		kanNullstilleEnhetsvalg,
		lagreEnhetsvalg,
		nullstillEnhetsvalg
	} = useSokStore();

	return (
		<div className="enhetsvelger">
			<div className="enhetsvelger__controls">
				<Label size="small">Velg enheter</Label>
				<UNSAFE_Combobox
					label="Velg enheter"
					hideLabel
					size="small"
					className="enhetsvelger__dropdown"
					readOnly={enhetsvalgLagringPaagar}
					options={enheter.map(enhet => ({
						value: enhet.enhetId,
						label: `${enhet.enhetId} ${enhet.enhetNavn}`
					}))}
					selectedOptions={filters.enheter.map(enhet => enhet.enhetId)}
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
				/>
				<div className="enhetsvelger__actions">
					<Button
						type="button"
						variant="tertiary-neutral"
						size="small"
						disabled={!kanNullstilleEnhetsvalg || enhetsvalgLagringPaagar}
						onClick={nullstillEnhetsvalg}
					>
						Nullstill valg
					</Button>
					<Button
						type="button"
						variant="secondary-neutral"
						size="small"
						disabled={!kanLagreEnhetsvalg || enhetsvalgLagringPaagar}
						loading={enhetsvalgLagringStatus === 'lagrer'}
						onClick={lagreEnhetsvalg}
					>
						Lagre valgte enheter
					</Button>
					<output className="enhetsvelger__success" aria-live="polite" aria-atomic="true">
						{enhetsvalgLagringStatus === 'lagret' && (
							<>
								<CheckmarkCircleFillIcon className="enhetsvelger__success-icon" aria-hidden="true" />
								<span>Valgene er lagret.</span>
							</>
						)}
					</output>
				</div>
			</div>
		</div>
	);
};

export const EnhetsvalgTilbakemelding = () => {
	const { enhetsvalgLagringStatus } = useSokStore();

	return (
		<div role="alert" aria-atomic="true">
			{enhetsvalgLagringStatus === 'feil' && (
				<ErrorMessage size="small">Kunne ikke lagre enhetsvalgene. Prøv igjen.</ErrorMessage>
			)}
		</div>
	);
};
