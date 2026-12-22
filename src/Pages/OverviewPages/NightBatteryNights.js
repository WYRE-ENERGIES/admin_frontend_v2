import React from 'react';
import { Table } from 'antd';
import { EMPTY, formatNight, formatText, formatValue } from '../../helpers/nightBatteryHelpers';
import { Facts } from './NightBatteryParts';

const describeNightCharge = (night) => {
  if (night.full_at) return `Full at ${night.full_at}`;
  if (night.plateau_at) return `${formatValue(night.plateau_soc, '%', 0)} at ${night.plateau_at}`;
  return EMPTY;
};

const at = (value, unit, time) => {
  const text = formatValue(value, unit, 2);
  return text !== EMPTY && time ? `${text} at ${time}` : text;
};

const yesNo = (value) => {
  if (value === null || value === undefined) return EMPTY;
  return value ? 'Yes' : 'No';
};

const sunTime = (time, fromPv) => {
  if (!time) return EMPTY;
  return fromPv ? time : `${time} (standard time, no PV data)`;
};

const PRESENCE_LABELS = { voltage: 'Grid voltage', grid_import: 'Grid import' };
export const presenceLabel = (value) => PRESENCE_LABELS[value] ?? formatText(value);

const COLUMNS = [
  {
    title: 'Night of',
    dataIndex: 'date',
    width: 150,
    render: (date, night) => (
      <>
        <div className="nb-strong">{formatNight(date)}</div>
        {!night.has_data && <div className="nb-sub">No data</div>}
        {night.has_data && !night.included_in_summary && <div className="nb-sub">Not in averages</div>}
      </>
    ),
  },
  { title: 'Sunset SOC', dataIndex: 'soc_at_sunset', align: 'right', render: (v) => formatValue(v, '%', 0) },
  { title: 'Lowest SOC', dataIndex: 'lowest_soc', align: 'right', render: (v) => formatValue(v, '%', 0) },
  { title: 'Full or level-off', key: 'charge', width: 140, align: 'right', render: (_, night) => describeNightCharge(night) },
  { title: 'Usage', dataIndex: 'usage_kwh', align: 'right', render: (v) => formatValue(v, 'kWh') },
  { title: 'From grid', dataIndex: 'grid_to_load_kwh', align: 'right', render: (v) => formatValue(v, 'kWh') },
  { title: 'From battery', dataIndex: 'battery_kwh', align: 'right', render: (v) => formatValue(v, 'kWh') },
  { title: 'Grid hours', dataIndex: 'grid_hours', align: 'right', render: (v) => formatValue(v) },
  { title: 'Outages', dataIndex: 'grid_outages', align: 'right', render: (v) => formatValue(v) },
  { title: 'Data', dataIndex: 'data_coverage_pct', align: 'right', render: (v) => formatValue(v, '%', 0) },
];

const NightExtra = ({ night }) => {
  const outages = night.grid_outage_events ?? [];
  return (
    <div className="nb-night-extra">
      <div>
        <h5>Night and battery</h5>
        <Facts
          items={[
            ['Sunset', sunTime(night.sunset, night.sunset_from_pv)],
            ['Sunrise', sunTime(night.sunrise, night.sunrise_from_pv)],
            ['Length', formatValue(night.hours, 'hours')],
            ['Readings', formatValue(night.samples)],
            ['SOC at sunrise', formatValue(night.soc_at_sunrise, '%')],
            ['Lowest SOC', at(night.lowest_soc, '%', night.lowest_soc_at)],
            ['Depth of discharge', formatValue(night.night_depth_of_discharge_pct, '%')],
            ['Lowest SOC to level-off', formatValue(night.hours_lowest_to_plateau, 'hours')],
            ['Estimated battery size', formatValue(night.estimated_battery_kwh, 'kWh')],
            ['Highest charging temperature', formatValue(night.max_charge_temperature_c, '°C')],
            ['Average temperature', formatValue(night.avg_battery_temperature_c, '°C')],
          ]}
        />
      </div>
      <div>
        <h5>Grid charging</h5>
        <Facts
          items={[
            ['Charged from grid', yesNo(night.grid_charging)],
            ['Started', formatText(night.grid_charge_start)],
            ['Ended', formatText(night.grid_charge_end)],
            ['Speed', formatValue(night.grid_charge_kw, 'kW', 2)],
            ['SOC gained per hour', formatValue(night.grid_charge_soc_pct_per_hour, '%')],
            ['Grid energy into battery', formatValue(night.grid_charge_kwh, 'kWh')],
            ['All energy into battery', formatValue(night.battery_charged_kwh, 'kWh')],
            ['Grid dropped before full', yesNo(night.grid_dropped_before_full)],
          ]}
        />
      </div>
      <div>
        <h5>Energy, load and outages</h5>
        <Facts
          items={[
            ['Total grid import', formatValue(night.grid_import_kwh, 'kWh')],
            ['Generator energy', formatValue(night.generator_kwh, 'kWh')],
            ['Generator hours', formatValue(night.generator_hours)],
            ['Peak load', at(night.peak_load_kw, 'kW', night.peak_load_at)],
            ['Peak load off grid', at(night.peak_off_grid_load_kw, 'kW', night.peak_off_grid_load_at)],
            ['Grid detected from', presenceLabel(night.grid_presence_from)],
          ]}
        />
        {outages.length > 0 && (
          <ul className="nb-outages">
            {outages.map((outage) => (
              <li key={`${outage.start}-${outage.end}`}>
                Grid off {formatText(outage.start)} to {outage.until_sunrise ? 'sunrise' : formatText(outage.end)},{' '}
                {formatValue(outage.minutes, 'minutes', 0)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

const NightBatteryNights = ({ nights }) => (
  <Table
    className="nb-table"
    size="middle"
    rowKey="date"
    columns={COLUMNS}
    dataSource={nights}
    scroll={{ x: 1080 }}
    pagination={{ defaultPageSize: 10, hideOnSinglePage: true, pageSizeOptions: [10, 30, 90] }}
    rowClassName={(night) => (night.has_data ? '' : 'nb-row-empty')}
    expandable={{
      expandRowByClick: true,
      rowExpandable: (night) => night.has_data,
      expandedRowRender: (night) => <NightExtra night={night} />,
    }}
    locale={{ emptyText: 'No nights in this period.' }}
  />
);

export default NightBatteryNights;
