import React from 'react';
import { Alert, Button, Card, Segmented, Tooltip, Typography } from 'antd';
import {
  CheckCircleFilled,
  ExclamationCircleFilled,
  InfoCircleFilled,
  WarningFilled,
} from '@ant-design/icons';
import {
  DAY_OPTIONS,
  SOURCES,
  SOURCE_COLORS,
  formatValue,
} from '../../helpers/nightBatteryHelpers';

const { Title, Text } = Typography;

const SEVERITIES = {
  high: { label: 'High', icon: <WarningFilled /> },
  medium: { label: 'Medium', icon: <ExclamationCircleFilled /> },
  low: { label: 'Low', icon: <InfoCircleFilled /> },
  none: { label: 'OK', icon: <CheckCircleFilled /> },
};

export const SeverityTag = ({ severity, children }) => {
  const key = SEVERITIES[severity] ? severity : 'low';
  return (
    <span className={`nb-severity nb-severity--${key}`}>
      {SEVERITIES[key].icon}
      <span>{children || SEVERITIES[key].label}</span>
    </span>
  );
};

export const DaysPicker = ({ value, onChange }) => (
  <Segmented
    aria-label="Number of nights to analyse"
    value={value}
    onChange={onChange}
    options={DAY_OPTIONS.map((days) => ({ value: days, label: `${days} days` }))}
  />
);

/** Share of night energy by source. `large` adds a legend with the figures. */
export const SourceBar = ({ pct, kwh, large = false }) => {
  if (!pct) return null;
  const segments = SOURCES.filter(({ key }) => Number(pct[key]) > 0);
  const summary = SOURCES.map(
    ({ key, label }) => `${label} ${formatValue(pct[key], '%')}`
  ).join(', ');

  return (
    <div className={large ? 'nb-source nb-source--large' : 'nb-source'}>
      <Tooltip title={summary}>
        <div className="nb-source-bar" role="img" aria-label={summary}>
          {segments.map(({ key }) => (
            <span
              key={key}
              style={{ flexGrow: Number(pct[key]), background: SOURCE_COLORS[key] }}
            />
          ))}
        </div>
      </Tooltip>
      {large && (
        <ul className="nb-legend">
          {SOURCES.map(({ key, label }) => (
            <li key={key}>
              <span className="nb-legend-swatch" style={{ background: SOURCE_COLORS[key] }} />
              {label} <b>{formatValue(pct[key], '%')}</b>
              <span className="nb-muted">{formatValue(kwh?.[key], 'kWh')}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/** Label and value pairs: `items` is a list of `[label, value]`. */
export const Facts = ({ items }) => (
  <dl className="nb-facts">
    {items.map(([label, value]) => (
      <div key={label}>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

export const LoadError = ({ message, onRetry }) => (
  <Alert
    type="error"
    showIcon
    message={message}
    action={<Button size="small" onClick={onRetry}>Try again</Button>}
  />
);

export const SuperAdminOnly = () => (
  <div className="solar-mgt-page">
    <Card bordered={false}>
      <Title level={4} style={{ margin: 0 }}>Night battery</Title>
      <Text type="secondary">This page is only available to SUPERADMIN users.</Text>
    </Card>
  </div>
);
