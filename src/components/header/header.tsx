import { Heading, Switch } from '@navikt/ds-react';
import './header.css';

type HeaderProps = {
	isDarkMode: boolean;
	onDarkModeChange: (isDarkMode: boolean) => void;
	showDarkModeToggle: boolean;
	medFilterlinje: boolean;
};

export const Header = ({ isDarkMode, onDarkModeChange, showDarkModeToggle, medFilterlinje }: HeaderProps) => {
	return (
		<header
			title={medFilterlinje ? 'Overskrift' : 'Overskrift og filtere'}
			className={medFilterlinje ? 'header header--med-filterlinje' : 'header'}
		>
			<Heading level="1" size="large">
				Kvalitetssikring § 14 a
			</Heading>
			{showDarkModeToggle && (
				<Switch
					size="small"
					checked={isDarkMode}
					onChange={event => onDarkModeChange(event.currentTarget.checked)}
				>
					{isDarkMode ? 'Slå av mørk modus' : 'Slå på mørk modus'}
				</Switch>
			)}
		</header>
	);
};
