import nightBatteryTypes from './nightBattery.type';

const INITIAL_STATE = {
  list: null,
  listLoading: false,
  listError: null,

  detail: null,
  detailLoading: false,
  detailError: null,
};

const nightBatteryReducer = (state = INITIAL_STATE, action) => {
  switch (action.type) {
    case nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_LOADING:
      return { ...state, listLoading: action.payload };
    case nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_SUCCESS:
      return { ...state, list: action.payload, listError: null };
    // Drop the old figures on failure: they belong to a different period.
    case nightBatteryTypes.FETCH_NIGHT_BATTERY_LIST_FAILURE:
      return { ...state, list: null, listError: action.payload };

    case nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_LOADING:
      return { ...state, detailLoading: action.payload };
    case nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_SUCCESS:
      return { ...state, detail: action.payload, detailError: null };
    case nightBatteryTypes.FETCH_NIGHT_BATTERY_DETAIL_FAILURE:
      return { ...state, detail: null, detailError: action.payload };

    default:
      return state;
  }
};

export default nightBatteryReducer;
