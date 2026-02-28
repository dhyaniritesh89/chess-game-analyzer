# Chess Game Performance Analyzer

A full-stack chess game analysis tool built using:

- React (Frontend)
- Node.js + Express (Backend)
- Stockfish (Chess Engine)
- Chart.js for visualization

## Features

- PGN upload and parsing
- Move-by-move evaluation
- Blunder / Mistake / Inaccuracy detection
- Accuracy scoring
- Evaluation graph visualization

## Architecture

Frontend → Express API → Stockfish Engine → JSON Response → Visualization

## How to Run

### Backend
cd backend
npm install
node server.js

### Frontend
cd frontend
npm install
npm run dev