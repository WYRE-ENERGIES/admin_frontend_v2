import React, { useCallback, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Empty, Spin, Typography } from 'antd';
import { ArrowLeftOutlined, CheckCircleFilled } from '@ant-design/icons';
import { fetchNightBatteryDetail } from '../../redux/actions/nightBattery/nightBattery.action';
import { isSuperAdminUser } from '../../helpers/authHelper';
import {
  EMPTY,
  describeCharge,
  describeEvidence,
  formatCountPct,
  formatNaira,
  formatNight,
  formatPeriod,
  formatText,
  formatValue,
  parseDays,
} from '../../helpers/nightBatteryHelpers';
import NightBatteryNights, { presenceLabel } from './NightBatteryNights';
import NightBatteryProfile from './NightBatteryProfile';
import { DaysPicker, Facts, LoadError, SeverityTag, SourceBar, SuperAdminOnly } from './NightBatteryParts';
import './SolarMgt.css';
import './NightBattery.css';

const { Title, Text } = Typography;

const Section = ({ title, note, wide = false, tall = false, children }) => (
  <section className={`nb-card ${wide ? 'nb-card--wide' : ''} ${tall ? 'nb-card--tall' : ''}`}>
    <h3>{title}</h3>
    {note && <p className="nb-card-note">{note}</p>}
    {children}
  </section>
);

const Stat = ({ label, value, sub }) => (
  <div className="nb-stat">
    <div className="nb-stat-label">{label}</div>
    <div className="nb-stat-value">{value}</div>
    {sub && <div className="nb-sub">{sub}</div>}
  </div>
);

const Recommendations = ({ items }) => {
  if (!items?.length) {
    return (
      <p className="nb-all-clear"><CheckCircleFilled /> No issues found over these nights.</p>
    );
  }
  return (
    <ul className="nb-recommendations">
      {items.map((item) => {
        const evidence = describeEvidence(item.evidence);
        return (
          <li key={item.code}>
            <div className="nb-recommendation-head">
              <SeverityTag severity={item.severity} />
              <h4>{item.title}</h4>
            </div>
            <p>{item.reason}</p>
            {item.suggested_setting && (
              <p><b>What to change:</b> {item.suggested_setting}</p>
            )}
            {evidence.length > 0 && (
              <ul className="nb-evidence">
                {evidence.map(({ key, label, value }) => (
                  <li key={key}>{label} <b>{value}</b></li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

const Header = ({ data }) => {
  const { branch = {}, summary = {}, period } = data;
  const { full_charge: charge, grid_charging: charging, usage, battery } = data;

  return (
    <section className="nb-card nb-card--wide">
      <Facts
        items={[
          ['Client', formatText(branch.client_name)],
          ['Deye station', formatText(branch.deye_station_id)],
          ['Battery', formatValue(branch.installed_battery_kwh, 'kWh')],
          ['Inverter', formatValue(branch.installed_inverter_kva, 'kVA')],
          ['PV', formatValue(branch.installed_pv_kwp, 'kWp')],
          ['Nights', formatPeriod(period)],
          [
            'Based on',
            `${formatValue(summary.nights_analysed)} of ${formatValue(summary.nights_in_period)} nights`,
          ],
          ['Nights with any data', formatValue(summary.nights_with_data)],
          ['Data received', formatValue(summary.data_coverage_pct, '%')],
        ]}
      />
      {summary.status === 'ok' && (
        <div className="nb-stats">
          <Stat
            label="Battery charge"
            value={describeCharge({ ...charge, ranking_basis: summary.ranking_basis })}
            sub={`Full on ${formatValue(charge?.nights_full)} of ${formatValue(summary.nights_analysed)} nights`}
          />
          <Stat
            label="Grid charge speed"
            value={formatValue(charging?.median_kw, 'kW')}
            sub={`${formatValue(charging?.median_soc_pct_per_hour, '%')} SOC per hour`}
          />
          <Stat
            label="Usage per night"
            value={formatValue(usage?.avg_kwh, 'kWh')}
            sub={`${formatValue(usage?.min_kwh, '', 0)} to ${formatValue(usage?.max_kwh, 'kWh', 0)}`}
          />
          <Stat
            label="Usual lowest SOC"
            value={formatValue(battery?.typical_lowest_soc, '%', 0)}
            sub={`Worst ${formatValue(battery?.worst_lowest_soc, '%', 0)}`}
          />
        </div>
      )}
    </section>
  );
};

const GridCharging = ({ data }) => (
  <Section
    title="Grid charging speed"
    note={data.looks_capped
      ? `Charging stays flat at about ${formatValue(data.capped_at_kw, 'kW', 2)}, which suggests a current limit on the inverter.`
      : null}
  >
    <Facts
      items={[
        ['Usual speed', formatValue(data.median_kw, 'kW', 2)],
        ['Fastest night', formatValue(data.fastest_night_kw, 'kW', 2)],
        ['Slowest night', formatValue(data.slowest_night_kw, 'kW', 2)],
        ['SOC gained per hour', formatValue(data.median_soc_pct_per_hour, '%')],
        ['Energy gained per hour', formatValue(data.median_kwh_per_hour, 'kWh', 2)],
        ['C-rate', data.c_rate == null ? EMPTY : `${formatValue(data.c_rate, '', 2)}C`],
        ['Usually starts', formatText(data.typical_start_time)],
        ['Usually ends', formatText(data.typical_end_time)],
        ['Grid energy into battery per night', formatValue(data.avg_grid_charge_kwh, 'kWh')],
        ['Nights charged from grid', formatCountPct(data.nights_with_grid_charging, data.pct_nights_with_grid_charging)],
      ]}
    />
  </Section>
);

const FullCharge = ({ data }) => (
  <Section
    title="When the battery gets full"
    note={`Full means SOC of ${formatValue(data.full_soc_threshold, '%', 0)} or more. Some inverters are set to stop grid charging lower, which shows up as levelling off.`}
  >
    <Facts
      items={[
        ['Usually full at', formatText(data.typical_full_time)],
        ['Full by, 8 nights in 10', formatText(data.late_full_time_p80)],
        ['Nights full', formatCountPct(data.nights_full, data.pct_nights_full)],
        ['Level-off SOC', formatValue(data.typical_plateau_soc, '%')],
        ['Usual level-off time', formatText(data.typical_plateau_time)],
        ['Levels off by, 8 nights in 10', formatText(data.late_plateau_time_p80)],
        ['Nights levelled off', formatCountPct(data.nights_plateau, data.pct_nights_plateau)],
        ['Nights with neither', formatValue(data.nights_neither)],
        ['Lowest SOC to level-off', formatValue(data.median_hours_lowest_to_plateau, 'hours', 2)],
      ]}
    />
  </Section>
);

const Usage = ({ data }) => (
  <Section title="Night energy use" wide>
    <SourceBar pct={data.by_source_pct} kwh={data.by_source_kwh} large />
    <Facts
      items={[
        ['Average per night', formatValue(data.avg_kwh, 'kWh')],
        ['Lightest night', formatValue(data.min_kwh, 'kWh')],
        ['Heaviest night', formatValue(data.max_kwh, 'kWh')],
        ['Grid import, including charging', formatValue(data.avg_grid_import_kwh, 'kWh')],
        ['Highest load', formatValue(data.peak_load_kw, 'kW', 2)],
        ['Usual nightly peak', formatValue(data.typical_nightly_peak_kw, 'kW', 2)],
        ['Highest load off grid', formatValue(data.peak_off_grid_load_kw, 'kW', 2)],
        ['Off-grid peak against inverter size', formatValue(data.peak_off_grid_pct_of_inverter_kva, '%')],
        ['Busiest hour', formatText(data.busiest_hour)],
        ['Quietest hour', formatText(data.quietest_hour)],
      ]}
    />
    <NightBatteryProfile data={data.hourly_profile} />
  </Section>
);

const Grid = ({ data }) => (
  <Section title="Grid at night">
    <Facts
      items={[
        ['Grid hours per night', formatValue(data.avg_hours_per_night, '', 2)],
        ['Usual outages per night', formatValue(data.median_outages_per_night)],
        ['Usual outage length', formatValue(data.median_outage_minutes, 'minutes', 0)],
        ['Usually drops at', formatText(data.typical_drop_time)],
        ['Usually returns at', formatText(data.typical_return_time)],
        ['Nights without grid', formatValue(data.nights_without_grid)],
        ['Nights grid dropped before full', formatValue(data.nights_grid_dropped_before_full)],
        ['Share of charging nights', formatValue(data.pct_charging_nights_grid_dropped_before_full, '%')],
        ['Grid detected from', presenceLabel(data.presence_from)],
      ]}
    />
  </Section>
);

const worstLowestSoc = (data) => {
  const soc = formatValue(data.worst_lowest_soc, '%');
  return soc !== EMPTY && data.worst_lowest_soc_night
    ? `${soc} on ${formatNight(data.worst_lowest_soc_night, 'D MMM')}`
    : soc;
};

const Battery = ({ data }) => (
  <Section title="Battery health" tall>
    <Facts
      items={[
        ['Installed size', formatValue(data.installed_kwh, 'kWh')],
        ['Measured usable size', formatValue(data.estimated_usable_kwh, 'kWh')],
        ['Measured against installed', formatValue(data.estimated_vs_installed_pct, '%')],
        ['Nights used to measure size', formatValue(data.capacity_estimates)],
        ['SOC at sunset', formatValue(data.avg_soc_at_sunset, '%')],
        ['SOC at sunrise', formatValue(data.avg_soc_at_sunrise, '%')],
        ['Nights ending at 90% SOC or more', formatValue(data.pct_nights_sunrise_soc_90_plus, '%')],
        ['Usual lowest SOC', formatValue(data.typical_lowest_soc, '%')],
        ['Worst lowest SOC', worstLowestSoc(data)],
        ['Nights below 20%', formatValue(data.nights_below_20_pct)],
        ['Nights below 10%', formatValue(data.nights_below_10_pct)],
        ['Usual depth of discharge', formatValue(data.median_night_depth_of_discharge_pct, '%')],
        ['Depth of discharge, 8 nights in 10', formatValue(data.p80_night_depth_of_discharge_pct, '%')],
        ['Highest charging temperature', formatValue(data.max_charge_temperature_c, '°C')],
        ['Average temperature', formatValue(data.avg_temperature_c, '°C')],
      ]}
    />
  </Section>
);

const Generator = ({ data }) => (
  <Section title="Generator at night">
    <Facts
      items={[
        ['Nights used', formatCountPct(data.nights_used, data.pct_nights_used)],
        ['Nights with generator data', formatValue(data.nights_with_data)],
        ['Hours per night', formatValue(data.avg_hours_per_night)],
        ['Energy per night', formatValue(data.avg_kwh_per_night, 'kWh')],
      ]}
    />
  </Section>
);

const Costs = ({ data, wide }) => (
  <Section title="Night energy cost" wide={wide}>
    <Facts
      items={[
        ['Grid, per night', formatNaira(data.avg_grid_cost_per_night)],
        ['Grid charging, per night', formatNaira(data.avg_grid_charging_cost_per_night)],
        ['Generator, per night', formatNaira(data.avg_generator_cost_per_night)],
        ['Grid, estimated per month', formatNaira(data.est_monthly_grid_cost)],
        ['Grid charging, estimated per month', formatNaira(data.est_monthly_grid_charging_cost)],
        ['Generator, estimated per month', formatNaira(data.est_monthly_generator_cost)],
        ['Grid rate per kWh', formatNaira(data.grid_naira_per_kwh, 2)],
        ['Generator rate per kWh', formatNaira(data.generator_naira_per_kwh, 2)],
      ]}
    />
  </Section>
);

const BranchNights = ({ data }) => {
  // With too few good nights the API sends null for every analysis section.
  const hasFigures = data.summary?.status !== 'insufficient_data';

  return (
    <div className="nb-sections">
      <Header data={data} />

      {!hasFigures && (
        <section className="nb-card nb-card--wide">
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Not enough complete nights to work out this branch's figures. Try a longer period, or check the nights below."
          />
        </section>
      )}

      {(hasFigures || data.recommendations?.length > 0) && (
        <Section title="Recommendations" wide>
          <Recommendations items={data.recommendations} />
        </Section>
      )}

      {data.grid_charging && <GridCharging data={data.grid_charging} />}
      {data.full_charge && <FullCharge data={data.full_charge} />}
      {data.usage && <Usage data={data.usage} />}
      {data.grid && <Grid data={data.grid} />}
      {data.battery && <Battery data={data.battery} />}
      {data.generator?.data_available && <Generator data={data.generator} />}
      {/* Sits beside the tall battery card unless the generator card takes that spot. */}
      {data.costs && <Costs data={data.costs} wide={Boolean(data.generator?.data_available)} />}

      <Section
        title="Night by night"
        note="Lagos time. Each night is named after its evening, so 01:40 is early the next morning. Select a night for more."
        wide
      >
        <NightBatteryNights nights={data.nights ?? []} />
      </Section>
    </div>
  );
};

const NightBatteryDetailsPage = () => {
  const { branchId } = useParams();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const days = parseDays(searchParams.get('days'));
  const { list, detail, detailLoading, detailError } = useSelector((state) => state.nightBattery);

  const load = useCallback(
    () => dispatch(fetchNightBatteryDetail(branchId, days)),
    [dispatch, branchId, days]
  );

  useEffect(() => {
    load();
  }, [load]);

  // The app scrolls inside .App, which keeps the list's scroll position on navigation.
  useEffect(() => {
    document.querySelector('.App')?.scrollTo(0, 0);
  }, [branchId]);

  // The store may still hold the last branch that was opened.
  const data = String(detail?.branch?.branch_id) === String(branchId) ? detail : null;
  // Until it arrives, take the name from the list if that's loaded.
  const branchName =
    data?.branch?.branch_name ||
    list?.branches?.find((row) => String(row.branch_id) === String(branchId))?.branch_name ||
    `Branch ${branchId}`;

  return (
    <div className="solar-mgt-page">
      <Link to={`/solar-management/night-battery?days=${days}`} className="nb-back">
        <ArrowLeftOutlined /> All branches
      </Link>
      <div className="nb-detail-head">
        <div className="solar-mgt-header">
          <Title level={2} className="solar-mgt-title">{branchName}</Title>
          <Text className="solar-mgt-subtitle">Night battery</Text>
        </div>
        <DaysPicker
          value={days}
          onChange={(value) => setSearchParams({ days: value }, { replace: true })}
        />
      </div>

      {detailError && !detailLoading ? (
        <LoadError message={detailError} onRetry={load} />
      ) : (
        <Spin spinning={detailLoading}>
          {data ? <BranchNights data={data} /> : <div className="nb-loading" />}
        </Spin>
      )}
    </div>
  );
};

const NightBatteryDetails = () =>
  (isSuperAdminUser() ? <NightBatteryDetailsPage /> : <SuperAdminOnly />);

export default NightBatteryDetails;
