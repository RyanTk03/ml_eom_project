import z from "zod";

export const createProjectSchema = z.object({
  name: z.string().trim().min(3).max(80),
  repoName: z.string().trim().regex(
    /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/,
    "Enter a valid repository name"
  ),
  org: z.string().trim().max(39).optional(),
  private: z.boolean(),
  description: z.string().trim().max(300).optional(),
});

export type CreateProjectValues = z.infer<typeof createProjectSchema>;
