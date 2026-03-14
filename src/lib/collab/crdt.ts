import * as Y from "yjs";

export interface CollaborationDoc {
  doc: Y.Doc;
  modelText: Y.Text;
  comments: Y.Array<string>;
}

export function createCollaborationDoc(seedModel = "{}"): CollaborationDoc {
  const doc = new Y.Doc();
  const modelText = doc.getText("model_json");
  const comments = doc.getArray<string>("comments");
  modelText.insert(0, seedModel);
  return { doc, modelText, comments };
}

export function applyRemoteUpdate(doc: Y.Doc, update: Uint8Array) {
  Y.applyUpdate(doc, update);
}

export function encodeUpdate(doc: Y.Doc) {
  return Y.encodeStateAsUpdate(doc);
}

export function readModelJson(doc: Y.Doc) {
  const text = doc.getText("model_json").toString();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function writeModelJson(doc: Y.Doc, value: Record<string, unknown>) {
  const text = doc.getText("model_json");
  const next = JSON.stringify(value);
  text.delete(0, text.length);
  text.insert(0, next);
}
