import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Input, Table, Tooltip, Typography } from 'antd';
import { InfoCircleOutlined, SearchOutlined } from '@ant-design/icons';
import { fetchNightBatteryList } from '../../redux/actions/nightBattery/nightBattery.action';
import { isSuperAdminUser } from '../../helpers/authHelper';
import {
  EMPTY,
  describeCharge,
  formatPeriod,
  formatText,
  formatValue,
  parseDays,
  sourceLabel,
} from '../../helpers/nightBatteryHelpers';
import SolarMgtTabs from './SolarMgtTabs';
import { DaysPicker, LoadError, SeverityTag, SourceBar, SuperAdminOnly } from './NightBatteryParts';
import './SolarMgt.css';
import './NightBattery.css';

const { Title, Text } = Typography;

const FILTERS = [
  { key: 'all', label: 'All branches', match: () => true },
  { key: 'high', label: 'High priority', match: (row) => row.headline?.severity === 'high' },
  { key: 'full', label: 'Reaches full', match: (row) => row.ranking_basis === 'full' },
  { key: 'plateau', label: 'Levels off below full', match: (row) => row.ranking_basis === 'plateau' },
  { key: 'never_charges', label: 'Not charged at night', match: (row) => row.ranking_basis === 'never_charges' },
  { key: 'no_data', label: 'No figures', match: (row) => ['no_data', 'error'].includes(row.ranking_basis) },
];

// antd negates the result for descending order, so flip it back to keep nulls last both ways.
const byNumber = (field) => (a, b, order) => {
  const left = a[field] ?? null;
  const right = b[field] ?? null;
  if (left === null && right === null) return 0;
  if (left === null) return order === 'descend' ? -1 : 1;
  if (right === null) return order === 'descend' ? 1 : -1;
  return left - right;
};

const NightBatteryList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const days = parseDays(searchParams.get('days'));
  const { list, listLoading, listError } = useSelector((state) => state.nightBattery);

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const load = useCallback(() => dispatch(fetchNightBatteryList(days)), [dispatch, days]);

  useEffect(() => {
    load();
  }, [load]);

  const branches = useMemo(() => list?.branches ?? [], [list]);
  const period = list?.period;

  const rows = useMemo(() => {
    const text = search.trim().toLowerCase();
    const { match } = FILTERS.find(({ key }) => key === filter);
    return branches.filter(
      (row) =>
        match(row) &&
        (!text || `${row.branch_name || ''} ${row.client_name || ''}`.toLowerCase().includes(text))
    );
  }, [branches, search, filter]);

  const detailPath = (row) => `/solar-management/night-battery/${row.branch_id}?days=${days}`;

  const columns = [
    {
      title: (
        <Tooltip title={list?.ranking || 'Batteries that fill earliest come first.'}>
          <span className="nb-th-info">Rank <InfoCircleOutlined /></span>
        </Tooltip>
      ),
      dataIndex: 'rank',
      width: 72,
      align: 'center',
    },
    {
      title: 'Branch',
      dataIndex: 'branch_name',
      width: 180,
      render: (name, row) => (
        <>
          <Link to={detailPath(row)} className="nb-branch-link">{formatText(name)}</Link>
          <div className="nb-sub">{formatText(row.client_name)}</div>
        </>
      ),
    },
    {
      title: 'Full or level-off time',
      key: 'charge',
      width: 150,
      render: (_, row) => (
        <>
          <div className={['full', 'plateau'].includes(row.ranking_basis) ? 'nb-strong' : 'nb-muted'}>
            {describeCharge(row)}
          </div>
          {row.nights_full > 0 && (
            <div className="nb-sub">
              Full on {formatValue(row.nights_full)} nights ({formatValue(row.pct_nights_full, '%', 0)})
            </div>
          )}
        </>
      ),
    },
    {
      title: 'Grid charge speed',
      dataIndex: 'grid_charge_kw',
      width: 120,
      align: 'right',
      sorter: byNumber('grid_charge_kw'),
      render: (kw, row) => (
        <>
          <div>{formatValue(kw, 'kW')}</div>
          {row.grid_charge_soc_pct_per_hour != null && (
            <div className="nb-sub">{formatValue(row.grid_charge_soc_pct_per_hour, '%')} per hour</div>
          )}
        </>
      ),
    },
    {
      title: 'Usage per night',
      dataIndex: 'avg_night_usage_kwh',
      width: 110,
      align: 'right',
      sorter: byNumber('avg_night_usage_kwh'),
      render: (kwh) => formatValue(kwh, 'kWh'),
    },
    {
      title: 'SOC sunset → sunrise',
      key: 'soc',
      width: 120,
      align: 'right',
      render: (_, row) => {
        if (row.avg_soc_at_sunset == null && row.avg_soc_at_sunrise == null) return EMPTY;
        return `${formatValue(row.avg_soc_at_sunset, '%', 0)} → ${formatValue(row.avg_soc_at_sunrise, '%', 0)}`;
      },
    },
    {
      title: 'Lowest SOC',
      dataIndex: 'typical_lowest_soc',
      width: 100,
      align: 'right',
      sorter: byNumber('typical_lowest_soc'),
      render: (soc, row) => (
        <>
          <div>{formatValue(soc, '%', 0)}</div>
          {row.worst_lowest_soc != null && (
            <div className="nb-sub">worst {formatValue(row.worst_lowest_soc, '%', 0)}</div>
          )}
        </>
      ),
    },
    {
      title: 'Main night source',
      dataIndex: 'main_night_source',
      width: 130,
      render: (source, row) => (
        <>
          <div>
            {sourceLabel(source)}
            {row.night_source_pct?.[source] != null && (
              <span className="nb-muted"> {formatValue(row.night_source_pct[source], '%', 0)}</span>
            )}
          </div>
          <SourceBar pct={row.night_source_pct} />
        </>
      ),
    },
    {
      title: 'Main issue',
      dataIndex: 'headline',
      width: 210,
      render: (headline, row) => {
        if (!headline) return EMPTY;
        const more = (row.recommendation_count || 0) - 1;
        return (
          <>
            <SeverityTag severity={headline.severity}>
              {headline.severity === 'none' ? 'No issues found' : headline.title}
            </SeverityTag>
            {more > 0 && <div className="nb-sub">+{more} more</div>}
          </>
        );
      },
    },
    {
      title: 'Based on',
      key: 'data',
      width: 130,
      render: (_, row) => {
        if (row.nights_analysed == null) return EMPTY;
        return (
          <>
            <div>{formatValue(row.nights_analysed)} of {formatValue(row.nights_in_period)} nights</div>
            <div className="nb-sub">{formatValue(row.data_coverage_pct, '%', 0)} data</div>
          </>
        );
      },
    },
  ];

  return (
    <div className="solar-mgt-page">
      <div className="solar-mgt-header">
        <Title level={2} className="solar-mgt-title">Solar Management</Title>
        <Text className="solar-mgt-subtitle">How each branch&apos;s battery charges and discharges overnight</Text>
      </div>
      <SolarMgtTabs />

      <div className="solar-watchlist-bar">
        <DaysPicker value={days} onChange={(value) => setSearchParams({ days: value })} />
        {listLoading && (
          <Text type="secondary" className="nb-loading-note">
            The first load of a period can take up to a minute.
          </Text>
        )}
        <Input
          className="solar-watchlist-search"
          placeholder="Search by branch or client"
          aria-label="Search by branch or client"
          suffix={<SearchOutlined style={{ color: '#9ca3af' }} />}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          allowClear
        />
      </div>

      {listError && !listLoading ? (
        <LoadError message={listError} onRetry={load} />
      ) : (
        <div className="solar-filters-card">
          <div className="solar-status-tabs">
            {FILTERS.map(({ key, label, match }) => (
              <button
                key={key}
                type="button"
                className={`solar-status-tab ${filter === key ? 'is-active' : ''}`}
                aria-pressed={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}{' '}
                <span className="solar-status-count">
                  ({listLoading && !list ? '…' : branches.filter(match).length})
                </span>
              </button>
            ))}
          </div>

          <Table
            className="nb-table"
            size="middle"
            rowKey="branch_id"
            columns={columns}
            dataSource={rows}
            loading={listLoading}
            pagination={false}
            scroll={{ x: 1200 }}
            locale={{ emptyText: listLoading ? ' ' : 'No branches match.' }}
            onRow={(row) => ({
              onClick: (event) => {
                // The branch name is a real link and handles its own click.
                if (!event.target.closest('a')) navigate(detailPath(row));
              },
            })}
          />

          {period && (
            <div className="nb-footnote">
              Nights of {formatPeriod(period)}, Lagos time. Full means SOC of{' '}
              {formatValue(period.full_soc_threshold, '%', 0)} or more. Nights with under{' '}
              {formatValue(period.min_coverage_pct_for_summary, '%', 0)} of expected readings are left out of the averages.
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const NightBattery = () => (isSuperAdminUser() ? <NightBatteryList /> : <SuperAdminOnly />);

export default NightBattery;
