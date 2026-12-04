import { GET_SERVICE, CLEAR_SERVICE } from "./types";

export const getService = (crs, id) => {
  return async (dispatch) => {
    try {
      dispatch({ type: CLEAR_SERVICE });
      const res = await fetch(
        `http://localhost:3001/station/${crs}/service/${id}`,
      );

      if (!res.ok) {
        throw new Error(`Request failed with status ${res.status}`);
      }

      const data = await res.json();

      console.log("data", data);

      dispatch({
        type: GET_SERVICE,
        payload: {
          id: id,
          service: data.service,
        },
      });
    } catch (error) {
      console.error("Error fetching service:", error);
      throw error;
    }
  };
};
