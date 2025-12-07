import express from "express";
import cors from "cors";
import { notesRouter } from "./routes/notes.routes.js";

const app = express();
const port = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

// Health check
app.get("/health", (req, res) => {
  res.json({ ok: true, service: "notex-api" });
});

// Setup notes routes
app.use("/notes", notesRouter);

app.listen(port, () => {
  console.log(`NoteX backend escuchando en http://localhost:${port}`);
});
