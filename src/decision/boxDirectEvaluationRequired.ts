export class BoxDirectEvaluationRequired extends Error {
  readonly load: () => Promise<void>

  constructor(load: () => Promise<void>) {
    super('Full BOX evaluation is required for this selection')
    this.load = load
    this.name = 'BoxDirectEvaluationRequired'
  }
}

/** Retry only the interrupted local read, after checking it still belongs to this run. */
export async function withBoxDirectEvaluation<T>(
  read: () => T | Promise<T>,
  assertCurrent: () => void,
) {
  try {
    return await read()
  } catch (error) {
    if (!(error instanceof BoxDirectEvaluationRequired)) throw error
    assertCurrent()
    await error.load()
    assertCurrent()
    return read()
  }
}
