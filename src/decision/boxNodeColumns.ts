import type { TeamIndexNode } from "./teamIndexPayload";

export const boxNodeColumnCodec = "soda-box-node-columns/v1";

export type BoxNodeColumns = {
  schemas: (number | number[])[];
  types: number[];
  primitives: (string | boolean | number | null)[];
  columns: number[][][];
};

/** Children keep their original ordinals, including object key order and shared references. */
export function decodeBoxNodeColumns(input: unknown): TeamIndexNode[] {
  const { schemas, types, primitives, columns } = input as BoxNodeColumns;
  if (
    ![schemas, types, primitives, columns].every(Array.isArray) ||
    schemas.length !== columns.length
  )
    throw new Error("Invalid BOX node columns");
  const offsets = schemas.map(() => 0);
  let primitive = 0;
  const nodes = types.map((type): TeamIndexNode => {
    if (!Number.isInteger(type) || type < 0 || type > schemas.length)
      throw new Error("Invalid BOX node type");
    if (type === 0) return [0, primitives[primitive++]!];
    const group = type - 1;
    const schema = schemas[group]!;
    const row = offsets[group]!;
    offsets[group] = row + 1;
    const values = columns[group]!.map((column) => column[row]!);
    if (typeof schema === "number") {
      if (values.length !== schema)
        throw new Error("Invalid BOX array columns");
      return [1, values];
    }
    if (!Array.isArray(schema) || values.length !== schema.length)
      throw new Error("Invalid BOX object columns");
    return [2, schema.flatMap((key, index) => [key, values[index]!])];
  });
  if (
    primitive !== primitives.length ||
    columns.some((group, id) =>
      group.some((column) => column.length !== offsets[id]),
    )
  )
    throw new Error("Invalid BOX node coverage");
  return nodes;
}
