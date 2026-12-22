import React, { useState } from 'react';
import { Segmented, Table } from 'antd';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip as ChartTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { LOAD_COLOR, SOURCE_COLORS, formatValue } from '../../helpers/nightBatteryHelpers';

const POWER_SERIES = [
  { key: 'avg_load_kw', label: 'Load', color: LOAD_COLOR },
  { key: 'avg_grid_kw', label: 'Grid', color: SOURCE_COLORS.grid },
  { key: 'avg_battery_kw', label: 'Battery', color: SOURCE_COLORS.battery },
];
const SOC_SERIES = [{ key: 'avg_soc', label: 'SOC', color: SOURCE_COLORS.battery }];

const AXIS_TICK = { fontSize: 11, fill: '#6b7280' };
const CHART_MARGIN = { top: 8, right: 16, bottom: 0, left: 0 };

const describeBattery = (kw) => {
  if (kw > 0) return ' discharging';
  if (kw < 0) return ' charging';
  return '';
};

const ProfileTooltip = ({ active, payload, label, series, unit }) => {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="nb-chart-tooltip">
      <div className="nb-strong">{label}</div>
      {series.map(({ key, label: name, color }) => (
        <div key={key}>
          <span className="nb-legend-line" style={{ background: color }} />
          {name} <b>{formatValue(point[key], unit)}</b>
          {key === 'avg_battery_kw' && describeBattery(point[key])}
        </div>
      ))}
    </div>
  );
};

const ProfileChart = ({ data, series, unit, height, domain }) => (
  <ResponsiveContainer width="100%" height={height}>
    <LineChart data={data} margin={CHART_MARGIN} syncId="night-battery-profile">
      <CartesianGrid stroke="#f3f4f6" vertical={false} />
      <XAxis
        dataKey="hour"
        tick={AXIS_TICK}
        axisLine={{ stroke: '#e5e7eb' }}
        tickLine={false}
        minTickGap={16}
      />
      <YAxis width={44} domain={domain} tick={AXIS_TICK} axisLine={false} tickLine={false} />
      <ChartTooltip
        cursor={{ stroke: '#9ca3af', strokeWidth: 1 }}
        content={<ProfileTooltip series={series} unit={unit} />}
      />
      {!domain && <ReferenceLine y={0} stroke="#9ca3af" />}
      {series.map(({ key, color }) => (
        <Line
          key={key}
          type="monotone"
          dataKey={key}
          stroke={color}
          strokeWidth={2}
          dot={data.length === 1}
          activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }}
          isAnimationActive={false}
        />
      ))}
    </LineChart>
  </ResponsiveContainer>
);

const TABLE_COLUMNS = [
  { title: 'Hour', dataIndex: 'hour' },
  ...POWER_SERIES.map(({ key, label }) => ({
    title: label,
    dataIndex: key,
    align: 'right',
    render: (kw) => formatValue(kw, 'kW', 2),
  })),
  { title: 'SOC', dataIndex: 'avg_soc', align: 'right', render: (soc) => formatValue(soc, '%') },
];

/**
 * Average night, hour by hour. Power and SOC are separate charts on a shared
 * time axis, because one plot with two scales implies crossings that mean nothing.
 */
const NightBatteryProfile = ({ data }) => {
  const [view, setView] = useState('Chart');
  if (!data?.length) return null;

  return (
    <div className="nb-profile">
      <div className="nb-profile-head">
        <h4>Average night, hour by hour</h4>
        <Segmented size="small" aria-label="View as" options={['Chart', 'Table']} value={view} onChange={setView} />
      </div>

      {view === 'Table' ? (
        <Table
          size="small"
          rowKey="hour"
          columns={TABLE_COLUMNS}
          dataSource={data}
          pagination={false}
          scroll={{ x: 480 }}
        />
      ) : (
        <>
          <ul className="nb-legend">
            {POWER_SERIES.map(({ key, label, color }) => (
              <li key={key}>
                <span className="nb-legend-line" style={{ background: color }} />
                {label}
              </li>
            ))}
            <li className="nb-muted">kW. Battery is above zero when discharging, below when charging.</li>
          </ul>
          <ProfileChart data={data} series={POWER_SERIES} unit="kW" height={240} />
          <div className="nb-chart-title">Battery SOC, %</div>
          <ProfileChart data={data} series={SOC_SERIES} unit="%" height={130} domain={[0, 100]} />
        </>
      )}
    </div>
  );
};

export default NightBatteryProfile;
