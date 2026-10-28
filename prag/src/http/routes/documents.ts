import fastifyMultipart from "@fastify/multipart";
import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { z } from "zod";
import { fromError } from "zod-validation-error";

import { errorBody } from "../errors.js";
import {
  DOC_KINDS,
  ingestDocument,
  parseDocumentRow,
  type DocumentRow,
} from "../../documents/intake.js";
import type { StorageAdapter } from "../../storage/adapter.js";
import { normalizeError } from "../../shared/errors.js";
import { appLogger } from "../../logger.js";

/** Upload cap; oversized uploads are rejected before hitting storage. */
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const UploadFieldsSchema = z.object({
  docKind: z.enum(DOC_KINDS),
  poNumber: z.string().min(1).optional(),
  maNumber: z.string().min(1).optional(),
});

const ID_SCHEMA = z.coerce.number().int().positive();

const DOCUMENT_RESPONSE_SCHEMA = z.object({
  id: z.number(),
  docKind: z.enum(DOC_KINDS),
  poNumber: z.string().nullable(),
  maNumber: z.string().nullable(),
  sha256: z.string(),
  storageKey: z.string(),
  originalFilename: z.string().nullable(),
  mimeType: z.string().nullable(),
  pageCount: z.number().nullable(),
  extractedText: z.string().nullable(),
  needsOcr: z.boolean(),
  source: z.enum(["upload", "email"]),
});

function documentJson(
  row: DocumentRow
): z.infer<typeof DOCUMENT_RESPONSE_SCHEMA> {
  return {
    id: row.id,
    docKind: row.docKind,
    poNumber: row.poNumber,
    maNumber: row.maNumber,
    sha256: row.sha256,
    storageKey: row.storageKey,
    originalFilename: row.originalFilename,
    mimeType: row.mimeType,
    pageCount: row.pageCount,
    extractedText: row.extractedText,
    needsOcr: row.needsOcr,
    source: row.source,
  };
}

export function registerDocumentsRoute(
  app: FastifyInstance,
  pool: Pool,
  storage: StorageAdapter
): void {
  app.register(fastifyMultipart, {
    limits: { fileSize: MAX_UPLOAD_BYTES },
  });

  app.post("/api/documents", async (req, reply) => {
    const part = await req.file();
    if (part === undefined) {
      return reply.status(400).send({
        error: {
          type: "validation",
          message: "multipart body with a file part is required",
        },
      });
    }
    const rawFields: Record<string, string> = {};
    for (const [key, field] of Object.entries(part.fields)) {
      const first = Array.isArray(field) ? field[0] : field;
      if (first !== undefined && "value" in first) {
        rawFields[key] = String(first.value);
      }
    }
    const parsed = UploadFieldsSchema.safeParse(rawFields);
    if (!parsed.success) {
      return reply.status(400).send({
        error: {
          type: "validation",
          message: fromError(parsed.error).toString(),
        },
      });
    }

    let data: Buffer;
    try {
      data = await part.toBuffer();
    } catch (err) {
      appLogger().warn(
        { err: normalizeError(err).message },
        "upload size rejected"
      );
      return reply.status(400).send({
        error: {
          type: "validation",
          message: `file exceeds the ${String(MAX_UPLOAD_BYTES)}-byte upload cap`,
        },
      });
    }

    const result = await ingestDocument(pool, storage, {
      data,
      docKind: parsed.data.docKind,
      poNumber: parsed.data.poNumber,
      maNumber: parsed.data.maNumber,
      originalFilename: part.filename,
      mimeType: part.mimetype,
    });
    if (result.isErr()) {
      const { statusCode, payload } = errorBody({
        type: result.error.type === "validation" ? "validation" : "storage",
        message: result.error.message,
      });
      return reply.status(statusCode).send(payload);
    }
    return reply.status(result.value.duplicate ? 200 : 201).send({
      document: documentJson(result.value.document),
      duplicate: result.value.duplicate,
    });
  });

  app.get<{ Params: { id: string } }>(
    "/api/documents/:id",
    async (req, reply) => {
      const id = ID_SCHEMA.safeParse(req.params.id);
      if (!id.success) {
        return reply.status(400).send({
          error: {
            type: "validation",
            message: "id must be a positive integer",
          },
        });
      }
      const res = await pool.query("SELECT * FROM documents WHERE id = $1", [
        id.data,
      ]);
      const row = parseDocumentRow(res.rows[0]);
      if (row === null) {
        return reply.status(404).send({
          error: {
            type: "not_found",
            message: `document ${id.data} not found`,
          },
        });
      }
      return reply.send({ document: documentJson(row) });
    }
  );

  app.get<{ Params: { id: string } }>(
    "/api/documents/:id/file",
    async (req, reply) => {
      const id = ID_SCHEMA.safeParse(req.params.id);
      if (!id.success) {
        return reply.status(400).send({
          error: {
            type: "validation",
            message: "id must be a positive integer",
          },
        });
      }
      const res = await pool.query(
        "SELECT storage_key, mime_type, original_filename FROM documents WHERE id = $1",
        [id.data]
      );
      const row = res.rows[0] as
        | {
            storage_key: string;
            mime_type: string | null;
            original_filename: string | null;
          }
        | undefined;
      if (row === undefined) {
        return reply.status(404).send({
          error: {
            type: "not_found",
            message: `document ${id.data} not found`,
          },
        });
      }
      try {
        const data = await storage.get(row.storage_key);
        return reply
          .header("content-type", row.mime_type ?? "application/octet-stream")
          .header(
            "content-disposition",
            `attachment; filename="${row.original_filename ?? `document-${id.data}`}"`
          )
          .send(data);
      } catch (err) {
        appLogger().error(
          { err: normalizeError(err), storageKey: row.storage_key },
          "document file read failed"
        );
        return reply.status(500).send({
          error: { type: "storage", message: "stored file unavailable" },
        });
      }
    }
  );
}
