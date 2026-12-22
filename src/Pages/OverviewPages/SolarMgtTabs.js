import React from 'react';
import { NavLink } from 'react-router-dom';
import { isSuperAdminUser } from '../../helpers/authHelper';

const TABS = [
  { to: '/solar-management', label: 'Live snapshot', end: true },
  { to: '/solar-management/night-battery', label: 'Night battery' },
];

/** Night battery is SUPERADMIN only, so everyone else sees no tabs at all. */
const SolarMgtTabs = () => {
  if (!isSuperAdminUser()) return null;

  return (
    <nav className="solar-mgt-tabs" aria-label="Solar Management sections">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.end}
          className={({ isActive }) => `solar-mgt-tab ${isActive ? 'is-active' : ''}`}
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
};

export default SolarMgtTabs;
