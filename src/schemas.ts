import { z } from "zod";

export const RetrievedSourceSchema = z.object({
  id: z.string(),
  source: z.enum([
    "philpapers",
    "philpapers-api",
    "philarchive",
    "sep",
    "perseus",
    "gutenberg",
    "web",
    "semantic-scholar",
  ]),
  title: z.string(),
  authors: z.array(z.string()).default([]),
  year: z.string().optional(),
  abstract: z.string().optional(),
  url: z.string().url().optional(),
  openAccess: z.boolean().optional(),
  rankScore: z.number().optional(),
});

export type RetrievedSource = z.infer<typeof RetrievedSourceSchema>;

export const SessionDataSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  title: z.string().optional(),
  sources: z.array(RetrievedSourceSchema),
  notes: z.array(z.string()).default([]),
  artifacts: z
    .array(
      z.object({
        path: z.string(),
        kind: z.string(),
      }),
    )
    .default([]),
});

export type SessionData = z.infer<typeof SessionDataSchema>;
