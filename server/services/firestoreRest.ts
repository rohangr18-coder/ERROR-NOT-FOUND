import { FIREBASE_CONFIG } from '../config/firebase';

const DATABASE_ID = FIREBASE_CONFIG.firestoreDatabaseId || '(default)';
const BASE_DOC_ROOT = `projects/${FIREBASE_CONFIG.projectId}/databases/${DATABASE_ID}/documents`;
const API_BASE = `https://firestore.googleapis.com/v1/${BASE_DOC_ROOT}`;
const COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_CONFIG.projectId}/databases/${DATABASE_ID}/documents:commit`;
const RUN_QUERY_URL = `https://firestore.googleapis.com/v1/${BASE_DOC_ROOT}:runQuery`;

type FirestoreValue =
  | { nullValue: null }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { timestampValue: string }
  | { stringValue: string }
  | { arrayValue: { values?: FirestoreValue[] } }
  | { mapValue: { fields?: Record<string, FirestoreValue> } };

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
  createTime?: string;
  updateTime?: string;
}

export function toFirestoreValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) {
    return { nullValue: null };
  }
  if (typeof value === 'boolean') {
    return { booleanValue: value };
  }
  if (typeof value === 'number') {
    if (Number.isInteger(value)) {
      return { integerValue: String(value) };
    }
    return { doubleValue: value };
  }
  if (value instanceof Date) {
    return { timestampValue: value.toISOString() };
  }
  if (typeof value === 'string') {
    return { stringValue: value };
  }
  if (Array.isArray(value)) {
    return {
      arrayValue: {
        values: value.map((item) => toFirestoreValue(item)),
      },
    };
  }
  if (typeof value === 'object') {
    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

export function fromFirestoreValue(val: FirestoreValue | undefined): unknown {
  if (!val) return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return val.booleanValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('stringValue' in val) return val.stringValue;
  if ('arrayValue' in val) {
    return (val.arrayValue.values || []).map((v) => fromFirestoreValue(v));
  }
  if ('mapValue' in val) {
    const obj: Record<string, unknown> = {};
    const fields = val.mapValue.fields || {};
    for (const [k, v] of Object.entries(fields)) {
      obj[k] = fromFirestoreValue(v);
    }
    return obj;
  }
  return null;
}

export function fromFirestoreDoc<T>(doc: FirestoreDocument): T & { _id: string } {
  const result: Record<string, unknown> = {};
  const fields = doc.fields || {};
  for (const [k, v] of Object.entries(fields)) {
    result[k] = fromFirestoreValue(v);
  }
  const id = doc.name ? doc.name.split('/').pop() || '' : '';
  return { ...(result as T), _id: id };
}

function buildHeaders(idToken?: string): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (idToken) {
    headers['Authorization'] = `Bearer ${idToken}`;
  }
  return headers;
}

function withApiKey(url: string, idToken?: string): string {
  if (idToken || !FIREBASE_CONFIG.apiKey) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}key=${encodeURIComponent(FIREBASE_CONFIG.apiKey)}`;
}

export class FirestoreRestError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function parseErrorResponse(res: Response): Promise<FirestoreRestError> {
  let msg = `Firestore request failed with status ${res.status}`;
  let code: string | undefined;
  try {
    const body = (await res.json()) as { error?: { message?: string; status?: string } };
    if (body?.error?.message) msg = body.error.message;
    if (body?.error?.status) code = body.error.status;
  } catch {
    // ignore JSON parse errors
  }
  return new FirestoreRestError(msg, res.status, code);
}

export async function getFirestoreDoc<T>(
  docPath: string,
  idToken?: string
): Promise<(T & { _id: string }) | null> {
  const cleanPath = docPath.replace(/^\/+/, '');
  const url = withApiKey(`${API_BASE}/${cleanPath}`, idToken);
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(idToken),
  });
  if (res.status === 404) return null;
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  const doc = (await res.json()) as FirestoreDocument;
  return fromFirestoreDoc<T>(doc);
}

export async function listFirestoreDocs<T>(
  collectionName: string,
  idToken?: string,
  pageSize = 100
): Promise<Array<T & { _id: string }>> {
  const cleanCol = collectionName.replace(/^\/+/, '');
  return runFirestoreQuery<T>(
    {
      collectionId: cleanCol,
      limit: pageSize,
    },
    idToken
  );
}

export interface StructuredQueryOptions {
  collectionId: string;
  whereField?: string;
  whereValue?: unknown;
  orderByField?: string;
  orderDirection?: 'ASCENDING' | 'DESCENDING';
  limit?: number;
}

export async function runFirestoreQuery<T>(
  opts: StructuredQueryOptions,
  idToken?: string
): Promise<Array<T & { _id: string }>> {
  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: opts.collectionId }],
  };

  if (opts.whereField && opts.whereValue !== undefined) {
    structuredQuery.where = {
      fieldFilter: {
        field: { fieldPath: opts.whereField },
        op: 'EQUAL',
        value: toFirestoreValue(opts.whereValue),
      },
    };
  }

  if (opts.orderByField) {
    structuredQuery.orderBy = [
      {
        field: { fieldPath: opts.orderByField },
        direction: opts.orderDirection || 'DESCENDING',
      },
    ];
  }

  if (opts.limit) {
    structuredQuery.limit = opts.limit;
  }

  const url = withApiKey(RUN_QUERY_URL, idToken);
  const res = await fetch(url, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ structuredQuery }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }

  const rows = (await res.json()) as Array<{ document?: FirestoreDocument }>;
  return rows
    .filter((row) => Boolean(row.document))
    .map((row) => fromFirestoreDoc<T>(row.document!));
}

export interface CommitWriteInput {
  path: string;
  data?: Record<string, unknown>;
  exists?: boolean;
  updateMaskFields?: string[];
  serverTimestampFields?: string[];
  delete?: boolean;
}

export async function commitFirestoreWrites(
  writesInput: CommitWriteInput[],
  idToken: string
): Promise<void> {
  const writes = writesInput.map((item) => {
    const docName = `${BASE_DOC_ROOT}/${item.path.replace(/^\/+/, '')}`;
    if (item.delete) {
      return {
        delete: docName,
        ...(item.exists !== undefined ? { currentDocument: { exists: item.exists } } : {}),
      };
    }

    const fields: Record<string, FirestoreValue> = {};
    for (const [k, v] of Object.entries(item.data || {})) {
      if (v !== undefined) {
        fields[k] = toFirestoreValue(v);
      }
    }

    const writeObj: Record<string, unknown> = {
      update: {
        name: docName,
        fields,
      },
    };

    if (item.updateMaskFields && item.updateMaskFields.length > 0) {
      writeObj.updateMask = {
        fieldPaths: item.updateMaskFields,
      };
    }

    if (item.serverTimestampFields && item.serverTimestampFields.length > 0) {
      writeObj.updateTransforms = item.serverTimestampFields.map((fieldPath) => ({
        fieldPath,
        setToServerValue: 'REQUEST_TIME',
      }));
    }

    if (item.exists !== undefined) {
      writeObj.currentDocument = { exists: item.exists };
    }

    return writeObj;
  });

  const res = await fetch(COMMIT_URL, {
    method: 'POST',
    headers: buildHeaders(idToken),
    body: JSON.stringify({ writes }),
  });

  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
}
