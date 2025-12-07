console.log("NoteX frontend ready!");

// Referencias al DOM
const statusBarEl = document.getElementById("status-bar");
const notesListEl = document.getElementById("notes-list");
const reloadNotesButtonEl = document.getElementById("reload-notes-button");

// Estado en memoria
let currentNotes = [];

// Formularios y campos
const noteFormEl = document.getElementById("note-form");
const noteIdEl = document.getElementById("note-id");
const noteTitleEl = document.getElementById("note-title");
const noteDescriptionEl = document.getElementById("note-description");
const formTitleEl = document.getElementById("form-title");
const saveButtonEl = document.getElementById("save-button");
const cancelEditButtonEl = document.getElementById("cancel-edit-button");

// Helpers para la barra de estado
function setStatus(message, type = "info") {
  if (!statusBarEl) return;

  statusBarEl.textContent = message || "";
  statusBarEl.classList.remove("info", "error", "success");

  if (message) {
    statusBarEl.classList.add(type);
  }
}

function clearStatus() {
  setStatus("");
}

// Helper para formatear fecha
function formatDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (isNaN(date.getTime())) {
    // Por si viene en otro formato raro
    return isoString;
  }

  // Ejemplo: 07/12/2025 13:45
  return date.toLocaleString("es-BO", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Modo del formulario
function setFormModeCreate() {
  noteIdEl.value = "";
  formTitleEl.textContent = "Crear nueva nota";
  saveButtonEl.textContent = "Guardar nota";
  cancelEditButtonEl.hidden = true;
  noteFormEl.reset();
}


// Configuración de endpoint
const NOTES_API_URL = `${API_BASE_URL}/notes`;

// Cargar notas desde la API
async function loadNotes() {
  setStatus("Cargando notas...");

  try {
    const response = await fetch(NOTES_API_URL, {
      method: "GET",
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Error al obtener notas. Código: ${response.status}`);
    }

    const data = await response.json();

    // 'data' es un array de notas
    const notes = Array.isArray(data) ? data : data.items || [];
    // save in memory
    currentNotes = notes;

    renderNotes(notes);
    setStatus(`Se cargaron ${notes.length} nota(s).`, "success");
  } catch (error) {
    console.error("Error al cargar notas:", error);
    setStatus(`No se pudieron cargar las notas: ${error.message}`, "error");
  }
}

// Crear una nueva nota
async function createNote(payload) {
  setStatus("Guardando nota...");

  try {
    const response = await fetch(NOTES_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Error al crear la nota. Código: ${response.status}`);
    }

    const createdNote = await response.json();
    console.log("Nota creada:", createdNote);

    setStatus("Nota creada correctamente ✅", "success");
    setFormModeCreate(); 
    loadNotes();          
  } catch (error) {
    console.error("Error al crear nota:", error);
    setStatus(`No se pudo guardar la nota: ${error.message}`, "error");
  }
}

// Actualizar una nota existente
async function updateNote(noteId, payload) {
  setStatus("Actualizando nota...");

  try {
    const url = `${NOTES_API_URL}/${encodeURIComponent(noteId)}`;

    const response = await fetch(url, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`Error al actualizar la nota. Código: ${response.status}`);
    }

    // Puede que el backend devuelva la nota actualizada o no. No la necesitamos estrictamente.
    await response.json().catch(() => null);

    setStatus("Nota actualizada correctamente", "success");
    setFormModeCreate();
    loadNotes();        
  } catch (error) {
    console.error("Error al actualizar nota:", error);
    setStatus(`No se pudo actualizar la nota: ${error.message}`, "error");
  }
}

// Eliminar una nota
async function deleteNote(noteId) {
  setStatus("Eliminando nota...");

  try {
    const url = `${NOTES_API_URL}/${encodeURIComponent(noteId)}`;

    const response = await fetch(url, {
      method: "DELETE",
      headers: {
        "Accept": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Error al eliminar la nota. Código: ${response.status}`);
    }

    // Algunos backends devuelven cuerpo vacío en DELETE, así que ni nos complicamos:
    await response.text().catch(() => null);

    setStatus("Nota eliminada correctamente", "success");
    // Por si justo estabas editando esta nota:
    if (noteIdEl.value && String(noteIdEl.value) === String(noteId)) {
      setFormModeCreate();
    }
    loadNotes(); // Recargamos lista
  } catch (error) {
    console.error("Error al eliminar nota:", error);
    setStatus(`No se pudo eliminar la nota: ${error.message}`, "error");
  }
}

// Manejar envío del formulario
if (noteFormEl) {
  noteFormEl.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = noteTitleEl.value.trim();
    const description = noteDescriptionEl.value.trim();

    if (!title) {
      setStatus("El título es obligatorio.", "error");
      return;
    }

    if (!description) {
      setStatus("La descripción es obligatoria.", "error");
      return;
    }

    const payload = {
      title: title,
      description: description,
    };

    const noteId = noteIdEl.value;

    if (noteId) {
      // Modo edición
      await updateNote(noteId, payload);
    } else {
      // Modo creación
      await createNote(payload);
    }
  });
}

// Renderizar la lista de notas
function renderNotes(notes) {
  // Limpiar lista actual
  notesListEl.innerHTML = "";

  if (!notes || notes.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "note-item";

    emptyItem.innerHTML = `
      <div class="note-main">
        <p class="note-title">No hay notas todavía</p>
        <p class="note-description">
          Crea tu primera nota usando el formulario de arriba.
        </p>
      </div>
    `;

    notesListEl.appendChild(emptyItem);
    return;
  }

  notes.forEach((note) => {
    const li = document.createElement("li");
    li.className = "note-item";

    // Descubrir ID de la nota
    const noteId = note.id || note.noteId || note._id;

    // Guardamos el id en un data-attribute
    if (noteId !== undefined && noteId !== null) {
        li.dataset.noteId = noteId;
    }

    const createdAtText = note.createdAt || note.creationDate || note.created_at;

    li.innerHTML = `
        <div class="note-main">
        <p class="note-title">${note.title || "(Sin título)"}</p>
        <p class="note-meta">
            Creada: ${createdAtText ? formatDate(createdAtText) : "sin fecha"}
        </p>
        <p class="note-description">
            ${note.description || ""}
        </p>
        </div>
        <div class="note-actions">
        <button
            type="button"
            class="secondary-button note-edit-button"
            data-note-id="${noteId ?? ""}"
        >
            Editar
        </button>
        <button
            type="button"
            class="secondary-button note-delete-button"
            data-note-id="${noteId ?? ""}"
        >
            Eliminar
        </button>
        </div>
    `;

    notesListEl.appendChild(li);
  });
}

// Eventos iniciales

// Botón "Recargar"
if (reloadNotesButtonEl) {
  reloadNotesButtonEl.addEventListener("click", () => {
    loadNotes();
  });
}

// Cargar notas automáticamente al abrir la página
window.addEventListener("DOMContentLoaded", () => {
  setFormModeCreate();
  loadNotes();
});

// Clicks en la lista de notas (editar / eliminar)
if (notesListEl) {
  notesListEl.addEventListener("click", (event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    if (target.classList.contains("note-edit-button")) {
      handleEditClick(target);
    } else if (target.classList.contains("note-delete-button")) {
      handleDeleteClick(target);
    }
  });
}

// Manejar click en "Editar"
function handleEditClick(buttonEl) {
  const noteId = buttonEl.dataset.noteId;
  if (!noteId) {
    setStatus("No se encontró el ID de la nota a editar.", "error");
    return;
  }

  // Buscar la nota en memoria
  const note = currentNotes.find((n) => {
    const id = n.id || n.noteId || n._id;
    return String(id) === String(noteId);
  });

  if (!note) {
    setStatus("No se pudo encontrar la nota a editar.", "error");
    return;
  }

  // Llenar el formulario con los datos de la nota
  noteIdEl.value = noteId;
  noteTitleEl.value = note.title || "";
  noteDescriptionEl.value = note.description || "";

  // Cambiar modo del formulario
  formTitleEl.textContent = "Editar nota";
  saveButtonEl.textContent = "Actualizar nota";
  cancelEditButtonEl.hidden = false;

  setStatus("Editando nota. Realiza tus cambios y presiona 'Actualizar nota'.", "info");
}

// Manejar click en "Eliminar"
function handleDeleteClick(buttonEl) {
  const noteId = buttonEl.dataset.noteId;
  if (!noteId) {
    setStatus("No se encontró el ID de la nota a eliminar.", "error");
    return;
  }

  const confirmed = window.confirm("¿Seguro que quieres eliminar esta nota?");
  if (!confirmed) {
    setStatus("Eliminación cancelada.", "info");
    return;
  }

  deleteNote(noteId);
}

// Botón "Cancelar edición"
if (cancelEditButtonEl) {
  cancelEditButtonEl.addEventListener("click", () => {
    setFormModeCreate();
    setStatus("Edición cancelada. Puedes crear una nueva nota.", "info");
  });
}
