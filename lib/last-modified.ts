// The machine-readable "last modified" date of a guide page: the day its
// content last changed or the day its facts were last checked, whichever is
// later. Reader-visible "last checked" lines use `checked` alone.
export function lastModified({ checked, updated }: { checked: string; updated?: string }): string {
  return updated && updated > checked ? updated : checked;
}
