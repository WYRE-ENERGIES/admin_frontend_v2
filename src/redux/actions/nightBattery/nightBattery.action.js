import { APIService } from '../../../config/Api/apiServices';
import {
  fetchNightBatteryListLoading,
  fetchNightBatteryListSuccess,
  fetchNightBatteryListFailure,
  fetchNightBatteryDetailLoading,
  fetchNightBatteryDetailSuccess,
  fetchNightBatteryDetailFailure,
} from './nightBattery.creator';

const NIGHT_BATTERY_URL = '/api/v1/solar/night-battery/';

// The API sends `{ error: true, message }` for 401 and `{ error: "<text>" }` for 400/404.
// Anything without one of those (for example an HTML 404 page) gets the fallback.
const extractErrorMessage = (error, fallback) => {
  const data = error?.response?.data;
  if (data?.message) return data.message;
  if (data?.detail) return data.detail;
  if (typeof data?.error === 'string') return data.error;
  return fallback;
};

// Switching the period quickly can leave two requests in flight. Only the most
// recent one may write to the store.
let latestListRequest = 0;
let latestDetailRequest = 0;

export const fetchNightBatteryList = (days) => async (dispatch) => {
  latestListRequest += 1;
  const requestId = latestListRequest;
  const isLatest = () => requestId === latestListRequest;

  dispatch(fetchNightBatteryListLoading(true));
  try {
    const response = await APIService.get(NIGHT_BATTERY_URL, { params: { days } });
    const data = response?.data ?? null;
    if (isLatest()) dispatch(fetchNightBatteryListSuccess(data));
    return { fulfilled: true, data };
  } catch (error) {
    const message = extractErrorMessage(error, 'Could not load night battery figures. Please try again.');
    if (isLatest()) dispatch(fetchNightBatteryListFailure(message));
    return { fulfilled: false, message, error };
  } finally {
    if (isLatest()) dispatch(fetchNightBatteryListLoading(false));
  }
};

export const fetchNightBatteryDetail = (branchId, days) => async (dispatch) => {
  latestDetailRequest += 1;
  const requestId = latestDetailRequest;
  const isLatest = () => requestId === latestDetailRequest;

  dispatch(fetchNightBatteryDetailLoading(true));
  try {
    const response = await APIService.get(
      `${NIGHT_BATTERY_URL}${encodeURIComponent(branchId)}/`,
      { params: { days } }
    );
    const data = response?.data ?? null;
    if (isLatest()) dispatch(fetchNightBatteryDetailSuccess(data));
    return { fulfilled: true, data };
  } catch (error) {
    const message = extractErrorMessage(error, 'Could not load this branch. Please try again.');
    if (isLatest()) dispatch(fetchNightBatteryDetailFailure(message));
    return { fulfilled: false, message, error };
  } finally {
    if (isLatest()) dispatch(fetchNightBatteryDetailLoading(false));
  }
};
