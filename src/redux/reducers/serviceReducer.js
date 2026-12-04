import { GET_SERVICE, CLEAR_SERVICE } from "../actions/types";

const initialState = {
  serviceId: "",
  service: [],
};

const serviceReducer = (state = initialState, action) => {
  console.log("action", action);
  switch (action.type) {
    case GET_SERVICE: {
      return {
        ...state,
        serviceId: action.payload.id,
        service: action.payload.service,
      };
    }
    case CLEAR_SERVICE: {
      return {
        ...state,
        service: [],
      };
    }
    default:
      return state;
  }
};

export default serviceReducer;
