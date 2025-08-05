export function parsePath(path: string): string[] {
  if (path === '') {
    return [];
  }
  return path.split('.');
}

export function validatePath(path: string): boolean {
  if (path === '') {
    return false;
  }
  
  if (path.startsWith('.') || path.endsWith('.')) {
    return false;
  }
  
  if (path.includes('..')) {
    return false;
  }
  
  const segments = path.split('.');
  for (const segment of segments) {
    if (segment === '') {
      return false;
    }
    
    if (!/^[A-Z0-9_]+$/i.test(segment)) {
      return false;
    }
  }
  
  return true;
}

export function normalizePath(path: string): string {
  return path
    .split('.')
    .map(segment => {
      if (/^\d+$/.test(segment)) {
        return segment;
      }
      return segment.toUpperCase();
    })
    .join('.');
}