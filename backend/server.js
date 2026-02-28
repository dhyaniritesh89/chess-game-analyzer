const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");
const { Chess } = require("chess.js");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;
const ENGINE_DEPTH = 12;

function analyzeGamePositions(fens) {
    return new Promise((resolve, reject) => {
        const engine = spawn("stockfish");
        const evaluations = [];
        let currentIndex = 0;

        engine.stdin.write("uci\n");
        engine.stdin.write("isready\n");

        engine.stdout.on("data", (data) => {
            const output = data.toString();

            if (output.includes("readyok")) {
                engine.stdin.write(`position fen ${fens[currentIndex]}\n`);
                engine.stdin.write(`go depth ${ENGINE_DEPTH}\n`);
            }

            if (output.includes("score cp")) {
                const match = output.match(/score cp (-?\d+)/);
                if (match) {
                    evaluations[currentIndex] = parseInt(match[1], 10) / 100;
                }
            }

            if (output.includes("bestmove")) {
                currentIndex++;

                if (currentIndex < fens.length) {
                    engine.stdin.write(`position fen ${fens[currentIndex]}\n`);
                    engine.stdin.write(`go depth ${ENGINE_DEPTH}\n`);
                } else {
                    engine.stdin.write("quit\n");
                    resolve(evaluations);
                }
            }
        });

        engine.stderr.on("data", (err) => {
            reject(err.toString());
        });

        engine.on("error", (err) => {
            reject(err);
        });
    });
}

app.post("/analyze", async (req, res) => {
    const { pgn } = req.body;

    if (!pgn || !pgn.trim()) {
        return res.status(400).json({ error: "Valid PGN is required" });
    }

    try {
        const chess = new Chess();

        chess.loadPgn(pgn);

        const moves = chess.history();
        const replayBoard = new Chess();
        const fens = [];

        for (const move of moves) {
            replayBoard.move(move);
            fens.push(replayBoard.fen());
        }

        const evaluations = await analyzeGamePositions(fens);

        const analysis = [];
        let blunders = 0;
        let mistakes = 0;
        let inaccuracies = 0;

        for (let i = 0; i < moves.length; i++) {
            let evalScore = evaluations[i];

            if ((i + 1) % 2 === 1) {
                evalScore = -evalScore;
            }

            let classification = "Good Move";

            if (i > 0) {
                const drop = analysis[i - 1].evaluation - evalScore;

                if (drop > 3) {
                    classification = "Blunder";
                    blunders++;
                } else if (drop > 1.5) {
                    classification = "Mistake";
                    mistakes++;
                } else if (drop > 0.5) {
                    classification = "Inaccuracy";
                    inaccuracies++;
                }
            }

            analysis.push({
                moveNumber: i + 1,
                move: moves[i],
                evaluation: evalScore,
                classification
            });
        }

        let totalDrop = 0;
        for (let i = 1; i < analysis.length; i++) {
            const drop = analysis[i - 1].evaluation - analysis[i].evaluation;
            if (drop > 0) totalDrop += drop;
        }

        const accuracy = Math.max(0, 100 - totalDrop * 10);

        res.json({
            accuracy: accuracy.toFixed(2),
            summary: {
                blunders,
                mistakes,
                inaccuracies
            },
            analysis
        });

    } catch (error) {
        console.error("Analysis error:", error);
        res.status(500).json({ error: "Internal server error" });
    }
});

app.listen(PORT, () => {
    console.log(`Chess Analyzer backend running on port ${PORT}`);
});