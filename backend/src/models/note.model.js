export function buildNote(data, id) {
  return {
    id: id || null,
    title: data.title,
    description: data.description,
    createdAt: data.createdAt || new Date().toISOString()
  };
}
