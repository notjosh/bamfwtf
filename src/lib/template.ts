/** replaces `{{key}}` with values[key], throwing on any placeholder without a value */
export function fillPlaceholders(text: string, values: Record<string, string>): string {
  return text.replace(/{{(\w+)}}/g, (placeholder, key: string) => {
    if (!Object.hasOwn(values, key)) {
      throw new Error(`No value for ${placeholder}`);
    }
    return values[key];
  });
}
