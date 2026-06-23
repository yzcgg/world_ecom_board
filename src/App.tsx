import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Home from "@/pages/Home";
import IndicatorPage from "@/pages/IndicatorPage";
import DataCenterPage from "@/pages/DataCenterPage";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/indicator/:indicatorId" element={<IndicatorPage />} />
        <Route path="/data-center" element={<DataCenterPage />} />
      </Routes>
    </Router>
  );
}
