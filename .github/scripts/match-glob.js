// Label patterns use * within a segment and **/ for zero or more directories.
export function matchGlob(filePath, pattern) {
  const source = pattern.split(/(\*\*\/|\*\*|\*)/).map(part => {
    if (part === '**/') return '(?:[^/]+/)*';
    if (part === '**') return '.*';
    if (part === '*') return '[^/]*';
    return part.replace(/[.+^${}()|[\]\\?]/g, '\\$&');
  }).join('');
  return new RegExp('^' + source + '$').test(filePath);
}
