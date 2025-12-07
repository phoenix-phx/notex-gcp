import express from "express";
import { notesCollection } from "../services/firestore.js";
import { buildNote } from "../models/note.model.js";

export const notesRouter = express.Router();

/**
 * GET /notes
 * Lista todas las notas
 */
notesRouter.get("/", async (req, res) => {
  try {
    const snapshot = await notesCollection.orderBy("createdAt", "desc").get();
    const notes = snapshot.docs.map(doc => buildNote(doc.data(), doc.id));
    res.json(notes);
  } catch (error) {
    console.error("Error listando notas:", error);
    res.status(500).json({ error: "Error listando notas" });
  }
});

/**
 * POST /notes
 * Crea una nueva nota
 */
notesRouter.post("/", async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: "title y description son requeridos" });
    }

    const newNote = buildNote({ title, description });
    const docRef = await notesCollection.add(newNote);

    newNote.id = docRef.id;

    res.status(201).json(newNote);
  } catch (error) {
    console.error("Error creando nota:", error);
    res.status(500).json({ error: "Error creando nota" });
  }
});

/**
 * GET /notes/:id
 * Devuelve una nota por id
 */
notesRouter.get("/:id", async (req, res) => {
  try {
    const doc = await notesCollection.doc(req.params.id).get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Nota no encontrada" });
    }

    res.json(buildNote(doc.data(), doc.id));
  } catch (error) {
    console.error("Error obteniendo nota:", error);
    res.status(500).json({ error: "Error obteniendo nota" });
  }
});

/**
 * PUT /notes/:id
 * Actualiza una nota
 */
notesRouter.put("/:id", async (req, res) => {
  try {
    const { title, description } = req.body;

    if (!title || !description) {
      return res.status(400).json({ error: "title y description son requeridos" });
    }

    const docRef = notesCollection.doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Nota no encontrada" });
    }

    await docRef.update({ title, description });

    res.json({ id: req.params.id, ...doc.data(), title, description });
  } catch (error) {
    console.error("Error actualizando nota:", error);
    res.status(500).json({ error: "Error actualizando nota" });
  }
});

/**
 * DELETE /notes/:id
 * Elimina una nota
 */
notesRouter.delete("/:id", async (req, res) => {
  try {
    const docRef = notesCollection.doc(req.params.id);
    const doc = await docRef.get();

    if (!doc.exists) {
      return res.status(404).json({ error: "Nota no encontrada" });
    }

    await docRef.delete();

    res.status(204).send();
  } catch (error) {
    console.error("Error eliminando nota:", error);
    res.status(500).json({ error: "Error eliminando nota" });
  }
});
