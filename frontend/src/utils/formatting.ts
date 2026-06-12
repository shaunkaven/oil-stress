export function formatInventory(value: number): string {
  return `${value.toFixed(1)} MMbbl`;
}

export function formatValue(value: number, unit: string): string {
  if (unit === "percent") {
    return `${value.toFixed(1)}%`;
  }
  if (unit === "mb/d") {
    return `${value.toFixed(2)} mb/d`;
  }
  if (unit === "USD/bbl" || unit === "USD/gal") {
    return `$${value.toFixed(2)}`;
  }
  return `${value.toFixed(1)} ${unit}`;
}

export function formatSigned(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}`;
}

export function formatSignedValue(value: number, unit: string): string {
  const sign = value > 0 ? "+" : "";
  if (unit === "percent") {
    return `${sign}${value.toFixed(1)} pts`;
  }
  if (unit === "mb/d") {
    return `${sign}${value.toFixed(2)} mb/d`;
  }
  return `${sign}${value.toFixed(1)} ${unit}`;
}
