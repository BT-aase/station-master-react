import "./App.scss";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";

import StationSelect from "./pages/StationSelect/StationSelect";
import stations from "./stations.json";
import StationServices from "./pages/StationServices/StationServices";
import ServiceDetail from "./pages/ServiceDetail/ServiceDetail";

const App = () => {
  return (
    <>
      <div className="navBar">
        <h1>STATION MASTER</h1>
      </div>
      <div className="body">
        <Router>
          <Routes>
            <Route
              path="/"
              element={<StationSelect stations={stations} />}
            />
            <Route
              path="/station/:crs"
              element={<StationServices />}
            />
            <Route
              path="/service/:id"
              element={<ServiceDetail />}
            />
          </Routes>
        </Router>
      </div>
    </>
  );
};

export default App;
