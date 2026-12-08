import { Heading, Switch } from '@navikt/ds-react';
import './header.css';

type HeaderProps = {
	isDarkMode: boolean;
	onDarkModeChange: (isDarkMode: boolean) => void;
	showDarkModeToggle: boolean;
};

export const Header = ({ isDarkMode, onDarkModeChange, showDarkModeToggle }: HeaderProps) => {
	return (
		<header title="Overskrift" className="header">
			<div className="header__row">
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
			</div>
		</header>
	);
};
