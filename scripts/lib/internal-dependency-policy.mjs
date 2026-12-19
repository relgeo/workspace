export function isCompatibleInternalMinimum(range, compatibilityLine, targetVersion) {
  const minimum = /^\^(\d+)\.(\d+)\.(\d+)$/.exec(range ?? "");
  const target = /^(\d+)\.(\d+)\.(\d+)$/.exec(targetVersion ?? "");
  if (!minimum || !target) return false;
  return `${minimum[1]}.${minimum[2]}` === compatibilityLine
    && `${target[1]}.${target[2]}` === compatibilityLine
    && Number(minimum[3]) <= Number(target[3]);
}
