import { useState } from "react";
import axios from "axios";

import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
  Tooltip,
  Legend
);

function App() {
  const [pgnInput, setPgnInput] = useState("");
  const [analysisData, setAnalysisData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!pgnInput.trim()) {
      alert("Please paste a PGN first.");
      return;
    }

    try {
      setIsLoading(true);
      const response = await axios.post(
        "http://localhost:5000/analyze",
        { pgn: pgnInput }
      );
      setAnalysisData(response.data);
    } catch (error) {
      console.error("Analysis failed:", error);
      alert("Something went wrong while analyzing the game.");
    } finally {
      setIsLoading(false);
    }
  };

  const getClassificationColor = (type) => {
    if (type === "Blunder") return "red";
    if (type === "Mistake") return "orange";
    if (type === "Inaccuracy") return "goldenrod";
    return "green";
  };

  const chartData = analysisData
    ? {
      labels: analysisData.analysis.map((m) => m.moveNumber),
      datasets: [
        {
          label: "Evaluation (White Perspective)",
          data: analysisData.analysis.map((m) => m.evaluation),
          borderColor: "#111",
          backgroundColor: "rgba(0,0,0,0.1)",
          tension: 0.3
        }
      ]
    }
    : null;

  const chartOptions = {
    responsive: true,
    scales: {
      y: {
        min: -5,
        max: 5
      }
    }
  };

  return (
    <div style={{ padding: "30px", fontFamily: "Arial, sans-serif" }}>
      <h1>Chess Game Performance Analyzer</h1>

      <p style={{ color: "#555" }}>
        Paste your PGN below to analyze move accuracy and detect blunders.
      </p>

      <textarea
        rows="6"
        cols="80"
        placeholder="Example: 1. e4 e5 2. Nf3 Nc6 3. Bb5 a6"
        value={pgnInput}
        onChange={(e) => setPgnInput(e.target.value)}
        style={{ padding: "10px", width: "100%", maxWidth: "800px" }}
      />

      <br /><br />

      <button
        onClick={handleAnalyze}
        disabled={isLoading}
        style={{
          padding: "10px 20px",
          cursor: "pointer",
          backgroundColor: "#222",
          color: "white",
          border: "none"
        }}
      >
        {isLoading ? "Analyzing..." : "Analyze Game"}
      </button>

      {analysisData && (
        <>
          <hr style={{ margin: "40px 0" }} />

          <h2>Accuracy: {analysisData.accuracy}%</h2>

          <p>
            Blunders: {analysisData.summary.blunders} |{" "}
            Mistakes: {analysisData.summary.mistakes} |{" "}
            Inaccuracies: {analysisData.summary.inaccuracies}
          </p>

          <div style={{ width: "100%", maxWidth: "900px", marginTop: "20px" }}>
            <h3>Evaluation Graph</h3>
            <Line data={chartData} options={chartOptions} />
          </div>

          <div style={{ marginTop: "30px", overflowX: "auto" }}>
            <h3>Move Breakdown</h3>

            <table
              border="1"
              cellPadding="8"
              style={{ borderCollapse: "collapse", width: "100%", maxWidth: "900px" }}
            >
              <thead>
                <tr>
                  <th>#</th>
                  <th>Move</th>
                  <th>Evaluation</th>
                  <th>Classification</th>
                </tr>
              </thead>
              <tbody>
                {analysisData.analysis.map((move, index) => (
                  <tr key={index}>
                    <td>{move.moveNumber}</td>
                    <td>{move.move}</td>
                    <td>{move.evaluation}</td>
                    <td style={{ color: getClassificationColor(move.classification) }}>
                      {move.classification}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default App;