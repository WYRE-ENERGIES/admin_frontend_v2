import nightBatteryTypes from '../../reducers/nightBattery/nightBattery.type';

export const fetchNightBatteryListLoading = (payload = true) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_LOADING,
  payload,
});

export const fetchNightBatteryListSuccess = (payload) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_SUCCESS,
  payload,
});

export const fetchNightBatteryListFailure = (payload) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_FAILURE,
  payload,
});

export const fetchNightBatteryDetailLoading = (payload = true) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_LOADING,
  payload,
});

export const fetchNightBatteryDetailSuccess = (payload) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_SUCCESS,
  payload,
});

export const fetchNightBatteryDetailFailure = (payload) => ({
  type: nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_FAILURE,
  payload,
});
