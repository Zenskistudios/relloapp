/** Moves to the first field with a problem, in the order the form shows them. */
export function focusFirstError(form: HTMLFormElement, errors: object) {
  const names = new Set(Object.keys(errors))
  for (const element of Array.from(form.elements)) {
    if (element instanceof HTMLElement && names.has(element.getAttribute('name') ?? '')) {
      element.focus()
      return
    }
  }
}
